"""채팅 HTTP 엔드포인트 참조 구현 (SDD 8.3~8.5).

    app.include_router(build_router(history_store=SqliteHistoryStore("data/chat.sqlite3")), prefix="/api/chat")

에이전트는 `app.state.deu_agent`에서 가져옵니다(lifespan에서 DeuAgent.from_settings()로 넣기).
인증·레이트리밋은 백엔드 담당이라 여기서는 하지 않습니다. 필요하면 dependencies=[Depends(...)]로 붙이세요.
"""

from __future__ import annotations

import asyncio
import logging
import time
from collections.abc import AsyncIterator, Sequence
from typing import Any

from fastapi import APIRouter, Request
from fastapi.params import Depends
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from deu_agent.api.history import HistoryStore
from deu_agent.privacy import mask_text
from deu_agent.schemas import ChatTurn
from deu_agent.service import AgentError, DeuAgent

log = logging.getLogger("deu_agent.api")

SSE_HEADERS = {
    "Cache-Control": "no-cache",
    "Connection": "keep-alive",
    "X-Accel-Buffering": "no",  # Nginx 버퍼링 끔
}
HTTP_STATUS = {"INVALID_INPUT": 400, "SESSION_BUSY": 409, "LLM_TIMEOUT": 504, "LLM_UNAVAILABLE": 503, "INTERNAL": 500}


class ChatRequest(BaseModel):
    session_id: str = Field(min_length=1, max_length=128, description="백엔드가 발급한 대화 ID")
    message: str = Field(description="사용자 질문 (1~1,000자)")


def to_sse(event: BaseModel) -> str:
    data = event.model_dump_json(exclude={"type"})
    return f"event: {event.type}\ndata: {data}\n\n"  # type: ignore[attr-defined]


def _error(code: str, message: str) -> JSONResponse:
    return JSONResponse(status_code=HTTP_STATUS.get(code, 500), content={"code": code, "message": message})


def build_router(
    history_store: HistoryStore,
    *,
    dependencies: Sequence[Depends] | None = None,
    mask_history: bool = True,
) -> APIRouter:
    router = APIRouter(tags=["chat"], dependencies=list(dependencies or []))
    busy: dict[str, float] = {}  # session_id → 시작 시각 (같은 대화 동시 요청 1개)
    background: set[asyncio.Task[Any]] = set()

    def get_agent(request: Request) -> DeuAgent:
        agent = getattr(request.app.state, "deu_agent", None)
        if agent is None:
            raise RuntimeError("app.state.deu_agent가 없습니다. lifespan에서 DeuAgent.from_settings()를 넣으세요.")
        return agent

    def is_busy(session_id: str, agent: DeuAgent) -> bool:
        started = busy.get(session_id)
        return started is not None and time.monotonic() - started < agent.settings.request_timeout_s + 5

    def save_later(session_id: str, question: str, answer: str, meta: dict[str, Any]) -> None:
        q = mask_text(question) if mask_history else question
        turns = [ChatTurn(role="user", content=q), ChatTurn(role="assistant", content=answer)]

        async def _save() -> None:
            try:
                await history_store.append(session_id, turns, meta)
            except Exception:  # noqa: BLE001
                log.exception("history append failed (session hash only in request log)")

        task = asyncio.get_running_loop().create_task(_save())
        background.add(task)
        task.add_done_callback(background.discard)

    @router.post("/stream", summary="질문 1개를 보내고 SSE로 답 받기")
    async def chat_stream(body: ChatRequest, request: Request):  # type: ignore[no-untyped-def]
        agent = get_agent(request)
        try:
            message = agent.validate_message(body.message)
        except AgentError as e:
            return _error(e.code, e.message)
        if is_busy(body.session_id, agent):
            return _error("SESSION_BUSY", "이전 답변이 끝난 뒤 다시 보내 주세요.")
        busy[body.session_id] = time.monotonic()
        try:
            history = await history_store.load(body.session_id, agent.settings.max_history_turns)
        except Exception:
            busy.pop(body.session_id, None)
            raise

        async def events() -> AsyncIterator[str]:
            parts: list[str] = []
            done: Any = None
            failed = False
            request_id = None
            try:
                async for ev in agent.astream(message, history, session_id=body.session_id):
                    if ev.type == "meta":
                        request_id = ev.request_id
                    elif ev.type == "token":
                        parts.append(ev.text)
                    elif ev.type == "done":
                        done = ev
                    elif ev.type == "error":
                        failed = True
                    yield to_sse(ev)
            finally:
                busy.pop(body.session_id, None)
                answer = done.answer if done else "".join(parts).strip()
                if not failed and answer:
                    save_later(
                        body.session_id,
                        message,
                        answer,
                        {
                            "request_id": request_id,
                            "finish_reason": done.finish_reason if done else "cancelled",
                            "usage": done.usage.model_dump() if done else None,
                            "latency_ms": done.latency_ms if done else None,
                        },
                    )

        return StreamingResponse(events(), media_type="text/event-stream", headers=SSE_HEADERS)

    @router.post("", summary="질문 1개를 보내고 JSON으로 답 받기 (테스트·관리용)")
    async def chat(body: ChatRequest, request: Request):  # type: ignore[no-untyped-def]
        agent = get_agent(request)
        try:
            message = agent.validate_message(body.message)
        except AgentError as e:
            return _error(e.code, e.message)
        if is_busy(body.session_id, agent):
            return _error("SESSION_BUSY", "이전 답변이 끝난 뒤 다시 보내 주세요.")
        busy[body.session_id] = time.monotonic()
        try:
            history = await history_store.load(body.session_id, agent.settings.max_history_turns)
            answer = await agent.ainvoke(message, history, session_id=body.session_id)
        except AgentError as e:
            return _error(e.code, e.message)
        finally:
            busy.pop(body.session_id, None)
        save_later(
            body.session_id,
            message,
            answer.answer,
            {
                "request_id": answer.request_id,
                "finish_reason": answer.finish_reason,
                "usage": answer.usage.model_dump(),
                "latency_ms": answer.latency_ms,
            },
        )
        return answer.model_dump(mode="json", exclude={"trace"})

    @router.get("/health", summary="인덱스 버전·모델 확인")
    async def health(request: Request):  # type: ignore[no-untyped-def]
        return get_agent(request).health()

    return router
