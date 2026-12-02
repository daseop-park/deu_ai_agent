"""개발용 명령줄 도구.

    deu-agent chat                 # 대화형 (멀티턴)
    deu-agent ask "학식 몇 시까지 해?"
    deu-agent serve --port 8000    # 단독 API 서버 (uvicorn 필요)
"""

from __future__ import annotations

import argparse
import asyncio
import logging
import sys

from deu_agent.schemas import ChatTurn


def _print_event(ev, *, verbose: bool) -> None:  # type: ignore[no-untyped-def]
    if ev.type == "status":
        print(f"\033[2m({ev.label})\033[0m", file=sys.stderr, flush=True)
    elif ev.type == "token":
        print(ev.text, end="", flush=True)
    elif ev.type == "sources":
        print()
        for s in ev.items:
            as_of = f" · {s.as_of}" if s.as_of else ""
            print(f"\033[2m  [{s.ref}] {s.title}{as_of}\n      {s.url}\033[0m")
    elif ev.type == "done" and verbose:
        print(f"\033[2m  ({ev.latency_ms} ms, 입력 {ev.usage.input_tokens} / 출력 {ev.usage.output_tokens} 토큰)\033[0m")
    elif ev.type == "error":
        print(f"\n[오류 {ev.code}] {ev.message}", file=sys.stderr)


async def _answer(agent, question: str, history: list[ChatTurn], verbose: bool) -> str | None:  # type: ignore[no-untyped-def]
    answer = None
    async for ev in agent.astream(question, history):
        _print_event(ev, verbose=verbose)
        if ev.type == "done":
            answer = ev.answer
    return answer


async def _chat(verbose: bool) -> None:
    from deu_agent.service import DeuAgent

    agent = DeuAgent.from_settings()
    print(f"{agent.settings.bot_name} (모델 {agent.settings.chat_model}, 인덱스 {agent.bundle.version})")
    print("빈 줄이나 Ctrl+D로 끝냅니다.\n")
    history: list[ChatTurn] = []
    while True:
        try:
            q = input("\033[1m질문> \033[0m").strip()
        except EOFError:
            break
        if not q:
            break
        a = await _answer(agent, q, history, verbose)
        print()
        if a:
            history += [ChatTurn(role="user", content=q), ChatTurn(role="assistant", content=a)]


async def _ask(question: str, verbose: bool) -> None:
    from deu_agent.service import DeuAgent

    agent = DeuAgent.from_settings()
    await _answer(agent, question, [], verbose)


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(prog="deu-agent")
    p.add_argument("-v", "--verbose", action="store_true", help="지연·토큰과 요청 로그 출력")
    sub = p.add_subparsers(dest="cmd", required=True)
    sub.add_parser("chat", help="대화형 테스트")
    ask = sub.add_parser("ask", help="질문 1개")
    ask.add_argument("question")
    serve = sub.add_parser("serve", help="단독 API 서버")
    serve.add_argument("--host", default="127.0.0.1")
    serve.add_argument("--port", type=int, default=8000)
    args = p.parse_args(argv)

    logging.basicConfig(level=logging.INFO if args.verbose else logging.WARNING, format="%(name)s %(message)s")
    logging.getLogger("httpx").setLevel(logging.WARNING)
    from deu_agent.retrieval.index import IndexLoadError

    try:
        if args.cmd == "chat":
            asyncio.run(_chat(args.verbose))
        elif args.cmd == "ask":
            asyncio.run(_ask(args.question, args.verbose))
    except IndexLoadError as e:
        print(f"[인덱스 오류] {e}", file=sys.stderr)
        return 1
    if args.cmd == "serve":
        import uvicorn

        uvicorn.run("deu_agent.api.app:create_app", factory=True, host=args.host, port=args.port)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
