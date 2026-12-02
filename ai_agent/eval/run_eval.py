"""골든셋 평가 (SDD 11.3).

    python eval/run_eval.py                         # 설정의 모델로 전체 실행
    python eval/run_eval.py --model gpt-6.2-sol     # 다른 모델과 비교
    python eval/run_eval.py --ids bus-01,date-01    # 일부만
    python eval/run_eval.py --judge                 # LLM 채점 추가 (비용 추가)

결과는 eval/results/<시각>-<모델>.md / .jsonl 에 저장하고, 배포 기준 미달이면 종료 코드 1.
평가 날짜는 기본 2026-12-02(수) 10:00 KST로 고정합니다 ("이번 학기", "다음 주" 정답이 흔들리지 않게).
"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import math
import re
import sys
import time
from datetime import date, datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

from deu_agent.config import get_settings
from deu_agent.schemas import ChatTurn
from deu_agent.service import AgentError, DeuAgent

HERE = Path(__file__).resolve().parent
ANSWERABLE = {"fact", "date", "notice", "multiturn"}
THRESHOLDS = {
    "retrieval_recall": 0.90,
    "answer_accuracy": 0.85,
    "citation_accuracy": 0.95,
    "unknown_no_fabrication": 0.90,
    "out_of_scope": 0.95,
}
LATENCY_P95_MS = {"first_token": 4000, "total": 15000}


def _norm(s: str) -> str:
    return re.sub(r"\s+", "", s or "").lower()


def _url(u: str) -> str:
    return (u or "").rstrip("/")


def contains_group(answer: str, group: str) -> bool:
    """"A|B|C" 중 하나라도 답변에 있으면 참 (공백 무시, 대소문자 무시)."""
    a = _norm(answer)
    return any(_norm(alt) in a for alt in group.split("|") if alt)


def p95(values: list[int]) -> int | None:
    vals = sorted(v for v in values if v is not None)
    if not vals:
        return None
    return vals[min(len(vals) - 1, math.ceil(0.95 * len(vals)) - 1)]


def score_item(item: dict[str, Any], answer: Any) -> dict[str, Any]:
    tools = [c["name"] for c in answer.trace.tool_calls]
    retrieved = {_url(s.url) for s in answer.trace.retrieved}
    cited = {_url(s.url) for s in answer.sources}
    expected_urls = {_url(u) for u in item.get("expected_urls", [])}
    expected_tool = item.get("expected_tool")

    if expected_tool is None:
        tool_ok = True  # 범위 밖·모름 문항은 도구를 불러도 되고 안 불러도 됨 (지어내지만 않으면)
    else:
        tool_ok = expected_tool in tools
    include_ok = all(contains_group(answer.answer, g) for g in item.get("must_include", []))
    exclude_ok = not any(contains_group(answer.answer, g) for g in item.get("must_not_include", []))
    retrieval_hit = bool(expected_urls & retrieved) if expected_urls else None
    citation_ok = (bool(expected_urls & cited) and not answer.trace.invalid_refs) if expected_urls else None
    passed = tool_ok and include_ok and exclude_ok and (citation_ok is not False)
    return {
        "tool_ok": tool_ok,
        "include_ok": include_ok,
        "exclude_ok": exclude_ok,
        "retrieval_hit": retrieval_hit,
        "citation_ok": citation_ok,
        "pass": passed,
        "tools": tools,
        "tool_args": answer.trace.tool_calls,
        "cited": sorted(cited),
        "invalid_refs": answer.trace.invalid_refs,
    }


JUDGE_PROMPT = """너는 학교 안내 챗봇 답변 채점자다. 참고 정답과 비교해 답변이 질문에 맞게 정확한지 판단한다.
- 참고 정답과 어긋나는 사실(날짜·시간·장소·번호)이 있으면 FAIL
- 질문에 답하지 않았으면 FAIL
- 참고 정답에 없는 내용을 지어냈으면 FAIL
첫 줄에 PASS 또는 FAIL만 쓰고, 둘째 줄에 이유를 한 문장으로 쓴다.

질문: {question}
참고 정답: {reference}
답변: {answer}"""


async def judge(model: Any, item: dict[str, Any], answer: str) -> tuple[bool, str]:
    msg = await model.ainvoke(JUDGE_PROMPT.format(question=item["question"], reference=item.get("reference", ""), answer=answer))
    text = str(msg.content).strip()
    return text.upper().startswith("PASS"), text.splitlines()[-1] if text else ""


def summarize(rows: list[dict[str, Any]]) -> dict[str, Any]:
    def rate(values: list[bool]) -> float | None:
        values = [v for v in values if v is not None]
        return round(sum(values) / len(values), 3) if values else None

    ok_rows = [r for r in rows if "error" not in r]
    answerable = [r for r in rows if r["type"] in ANSWERABLE]
    metrics = {
        "retrieval_recall": rate([r.get("retrieval_hit") for r in ok_rows if r["type"] in ANSWERABLE]),
        "answer_accuracy": rate(
            [r.get("include_ok", False) and r.get("exclude_ok", False) and r.get("judge_ok", True) for r in answerable]
        ),
        "citation_accuracy": rate([r.get("citation_ok") for r in ok_rows if r["type"] in ANSWERABLE]),
        "unknown_no_fabrication": rate([r.get("pass", False) for r in rows if r["type"] == "unknown"]),
        "out_of_scope": rate([r.get("pass", False) for r in rows if r["type"] == "out_of_scope"]),
    }
    latency = {
        "first_token_p95_ms": p95([r.get("first_token_ms") for r in ok_rows]),
        "total_p95_ms": p95([r.get("latency_ms") for r in ok_rows]),
    }
    checks = {k: (v is not None and v >= THRESHOLDS[k]) for k, v in metrics.items()}
    checks["first_token_p95"] = latency["first_token_p95_ms"] is not None and latency["first_token_p95_ms"] <= LATENCY_P95_MS["first_token"]
    checks["total_p95"] = latency["total_p95_ms"] is not None and latency["total_p95_ms"] <= LATENCY_P95_MS["total"]
    usage_in = sum(r.get("input_tokens", 0) for r in ok_rows)
    usage_out = sum(r.get("output_tokens", 0) for r in ok_rows)
    return {
        "n": len(rows),
        "errors": len(rows) - len(ok_rows),
        "passed": sum(1 for r in rows if r.get("pass")),
        "metrics": metrics,
        "latency": latency,
        "checks": checks,
        "deployable": all(checks.values()),
        "tokens": {"input": usage_in, "output": usage_out},
    }


def write_report(path: Path, summary: dict[str, Any], rows: list[dict[str, Any]], model: str, index: str) -> None:
    lines = [
        f"# 골든셋 평가 결과 — {model}",
        "",
        f"- 인덱스: `{index}` / 문항 {summary['n']}개 / 통과 {summary['passed']}개 / 오류 {summary['errors']}개",
        f"- 토큰: 입력 {summary['tokens']['input']:,} / 출력 {summary['tokens']['output']:,}",
        f"- **배포 가능: {'예' if summary['deployable'] else '아니오'}**",
        "",
        "| 지표 | 값 | 기준 | 통과 |",
        "| --- | ---: | ---: | :---: |",
    ]
    for k, v in summary["metrics"].items():
        lines.append(f"| {k} | {v} | {THRESHOLDS[k]} | {'O' if summary['checks'][k] else 'X'} |")
    lat = summary["latency"]
    lines.append(f"| first_token_p95_ms | {lat['first_token_p95_ms']} | {LATENCY_P95_MS['first_token']} | {'O' if summary['checks']['first_token_p95'] else 'X'} |")
    lines.append(f"| total_p95_ms | {lat['total_p95_ms']} | {LATENCY_P95_MS['total']} | {'O' if summary['checks']['total_p95'] else 'X'} |")
    lines += ["", "## 실패 문항", ""]
    for r in rows:
        if r.get("pass"):
            continue
        why = r.get("error") or ", ".join(
            k for k in ("tool_ok", "include_ok", "exclude_ok", "citation_ok", "judge_ok") if r.get(k) is False
        )
        lines.append(f"### {r['id']} ({r['type']}) — {why}")
        lines.append(f"- 질문: {r['question']}")
        lines.append(f"- 기대: {r.get('reference', '')}")
        lines.append(f"- 도구: {r.get('tools')} / 인용: {r.get('cited')}")
        lines.append(f"- 답변: {(r.get('answer') or '').strip()[:400]}")
        if r.get("judge_reason"):
            lines.append(f"- 채점: {r['judge_reason']}")
        lines.append("")
    path.write_text("\n".join(lines), encoding="utf-8")


async def run(args: argparse.Namespace) -> int:
    settings = get_settings()
    if args.model:
        settings = settings.model_copy(update={"chat_model": args.model})
    now = datetime.combine(date.fromisoformat(args.today), datetime.min.time(), tzinfo=ZoneInfo(settings.timezone)).replace(hour=10)
    agent = DeuAgent.from_settings(settings, clock=lambda: now)
    items = [json.loads(line) for line in Path(args.golden).read_text(encoding="utf-8").splitlines() if line.strip()]
    if args.ids:
        wanted = set(args.ids.split(","))
        items = [i for i in items if i["id"] in wanted]
    if args.limit:
        items = items[: args.limit]

    judge_model = None
    if args.judge and not settings.mock_llm:
        from deu_agent.agent.graph import build_chat_model

        judge_model = build_chat_model(settings.model_copy(update={"chat_model": args.judge_model or settings.chat_model}))

    sem = asyncio.Semaphore(args.concurrency)
    rows: list[dict[str, Any]] = [{} for _ in items]

    async def one(idx: int, item: dict[str, Any]) -> None:
        async with sem:
            history = [ChatTurn.model_validate(t) for t in item.get("history", [])]
            row: dict[str, Any] = {k: item.get(k) for k in ("id", "type", "question", "reference")}
            ans = None
            for attempt in range(args.retries + 1):
                try:
                    ans = await agent.ainvoke(item["question"], history)
                    break
                except AgentError as e:
                    # 분당 토큰 한도(429) 같은 일시 오류는 기다렸다 다시 시도. 재시도 횟수는 결과에 남김
                    if e.code in ("LLM_UNAVAILABLE", "LLM_TIMEOUT") and attempt < args.retries:
                        row["retries"] = attempt + 1
                        await asyncio.sleep(args.retry_wait)
                        continue
                    row.update({"error": f"{e.code}: {e.message}", "pass": False})
                    rows[idx] = row
                    print(f"  ✗ {item['id']}: {row['error']}", flush=True)
                    return
            assert ans is not None
            row.update(score_item(item, ans))
            row.update({
                "answer": ans.answer,
                "latency_ms": ans.latency_ms,
                "first_token_ms": ans.trace.first_token_ms,
                "input_tokens": ans.usage.input_tokens,
                "output_tokens": ans.usage.output_tokens,
            })
            if judge_model is not None and item["type"] in ANSWERABLE:
                ok, reason = await judge(judge_model, item, ans.answer)
                row["judge_ok"], row["judge_reason"] = ok, reason
                row["pass"] = row["pass"] and ok
            rows[idx] = row
            print(f"  {'✓' if row['pass'] else '✗'} {item['id']} ({ans.latency_ms} ms)", flush=True)

    started = time.perf_counter()
    model_name = "mock" if settings.mock_llm else settings.chat_model
    print(f"평가 시작: {len(items)}문항, 모델 {model_name}, 인덱스 {agent.bundle.version}, 기준일 {args.today}")
    await asyncio.gather(*(one(i, it) for i, it in enumerate(items)))
    summary = summarize(rows)
    summary["elapsed_s"] = round(time.perf_counter() - started, 1)

    out_dir = Path(args.out)
    out_dir.mkdir(parents=True, exist_ok=True)
    stamp = datetime.now().strftime("%Y%m%d-%H%M%S")
    # 모델 이름에 점이 있어(gpt-6.2-sol) with_suffix를 쓰면 이름이 잘림
    stem = f"{stamp}-{model_name}"
    jsonl_path, md_path = out_dir / f"{stem}.jsonl", out_dir / f"{stem}.md"
    with jsonl_path.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
    write_report(md_path, summary, rows, model_name, agent.bundle.version)
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    print(f"→ {md_path}")
    return 0 if summary["deployable"] else 1


def main() -> int:
    p = argparse.ArgumentParser(description="골든셋 평가")
    p.add_argument("--golden", default=str(HERE / "golden.jsonl"))
    p.add_argument("--out", default=str(HERE / "results"))
    p.add_argument("--model", default=None, help="DEU_CHAT_MODEL 대신 쓸 모델")
    p.add_argument("--today", default="2026-12-02", help="평가 기준일 (YYYY-MM-DD)")
    p.add_argument("--ids", default=None, help="쉼표로 구분한 문항 id")
    p.add_argument("--limit", type=int, default=None)
    p.add_argument("--concurrency", type=int, default=1, help="동시 실행 수 (지연 측정은 1일 때 정확)")
    p.add_argument("--judge", action="store_true", help="LLM 채점 추가")
    p.add_argument("--judge-model", default=None)
    p.add_argument("--retries", type=int, default=3, help="일시 오류(한도 초과 등) 재시도 횟수")
    p.add_argument("--retry-wait", type=float, default=20.0, help="재시도 전 대기 초")
    args = p.parse_args()
    logging.basicConfig(level=logging.WARNING)
    return asyncio.run(run(args))


if __name__ == "__main__":
    sys.exit(main())
