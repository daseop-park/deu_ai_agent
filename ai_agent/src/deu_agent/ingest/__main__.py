"""인덱스 빌드 CLI (FR-12, SDD 10.1 3단계).

    python -m deu_agent.ingest                      # 기본 경로로 빌드 후 index/current 교체
    python -m deu_agent.ingest --out index/v20261202 --no-set-current
    python -m deu_agent.ingest --fake-embeddings    # 모의 모드용: OpenAI 호출 없이 index/mock에 빌드
"""

from __future__ import annotations

import argparse
import json
import logging
import sys
from datetime import date
from pathlib import Path

from deu_agent.agent.mock import MOCK_EMBED_DIM, MOCK_EMBED_NAME
from deu_agent.config import MOCK_INDEX_DIR, PACKAGE_ROOT, get_settings
from deu_agent.ingest.pipeline import build_index, set_current


def _default_out(index_root: Path) -> Path:
    base = index_root / f"v{date.today():%Y%m%d}"
    out, n = base, 2
    while out.exists():
        out = base.with_name(f"{base.name}-{n}")
        n += 1
    return out


def main(argv: list[str] | None = None) -> int:
    data_root_default = PACKAGE_ROOT.parent
    p = argparse.ArgumentParser(prog="python -m deu_agent.ingest", description="동의대 에이전트 인덱스 빌드")
    p.add_argument("--data-root", type=Path, default=data_root_default, help="스크래핑 폴더 (saved_pages, manifest.csv 위치)")
    p.add_argument("--pages", type=Path, default=None, help="기본: <data-root>/output/pages.jsonl")
    p.add_argument("--attachments", type=Path, default=None, help="기본: <data-root>/output/attachments.jsonl")
    p.add_argument("--out", type=Path, default=None, help="기본: ai_agent/index/vYYYYMMDD")
    p.add_argument("--calendar-year", type=int, default=None, help="학사일정 연도를 직접 지정 (기본: 달력 요일로 추정)")
    p.add_argument("--no-set-current", action="store_true", help="index/current 링크를 바꾸지 않음")
    p.add_argument("--fake-embeddings", action="store_true", help="모의 모드용 가짜 임베딩 (기본 출력 index/mock)")
    p.add_argument(
        "--embed-tpm", type=int, default=40000,
        help="임베딩 분당 토큰 한도. 이 안에서 나눠 보내고 묶음 사이에 기다림 (0이면 한 번에). 기본 40000 = OpenAI 신규 등급 한도",
    )
    args = p.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    settings = get_settings()
    data_root = args.data_root.resolve()
    pages = (args.pages or data_root / "output" / "pages.jsonl").resolve()
    attachments = (args.attachments or data_root / "output" / "attachments.jsonl").resolve()
    if args.fake_embeddings and args.out is None:
        out = MOCK_INDEX_DIR
        args.no_set_current = True  # 모의 인덱스는 운영용 current를 건드리지 않음
    else:
        out = (args.out or _default_out(PACKAGE_ROOT / "index")).resolve()

    if not pages.exists():
        print(f"pages.jsonl이 없습니다: {pages}\n먼저 스크래핑 폴더에서 `python parse_pages.py`를 실행하세요.", file=sys.stderr)
        return 1
    if not attachments.exists():
        print(f"[알림] attachments.jsonl 없음, 첨부 없이 빌드합니다: {attachments}", file=sys.stderr)

    if args.fake_embeddings:
        from langchain_core.embeddings import DeterministicFakeEmbedding

        embeddings = DeterministicFakeEmbedding(size=MOCK_EMBED_DIM)
        embed_name = MOCK_EMBED_NAME
    else:
        from langchain_openai import OpenAIEmbeddings

        kwargs = {"model": settings.embed_model}
        if settings.openai_api_key:
            kwargs["api_key"] = settings.openai_api_key
        embeddings = OpenAIEmbeddings(**kwargs)
        embed_name = settings.embed_model

    manifest = build_index(
        data_root=data_root,
        pages_path=pages,
        attachments_path=attachments,
        out_dir=out,
        embeddings=embeddings,
        embed_model_name=embed_name,
        calendar_year=args.calendar_year,
        embed_tokens_per_minute=None if args.fake_embeddings else (args.embed_tpm or None),
    )
    summary = {k: manifest[k] for k in ("version", "chunk_count", "doc_types", "schedule_count", "schedule_range",
                                         "notice_count", "snapshot_date", "masked", "embed_model")}
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    print(f"→ {out}")
    if not args.no_set_current:
        link = set_current(out)
        print(f"→ {link} 가 새 인덱스를 가리킵니다")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
