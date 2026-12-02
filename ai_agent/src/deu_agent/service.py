"""DeuAgent: 백엔드가 쓰는 진입점 (SDD 8.2).

    agent = DeuAgent.from_settings()               # 서버 시작 시 1번 (인덱스 로드)
    async for event in agent.astream(message, history):
        ...                                         # meta → status* → token* → sources → done | error
"""

from __future__ import annotations

import asyncio
import hashlib
import json
import logging
import re
import time
import uuid
from collections.abc import AsyncIterator, Callable, Sequence
from dataclasses import dataclass, field
from datetime import datetime
from typing import Any
from zoneinfo import ZoneInfo

from langchain_core.embeddings import Embeddings
from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage, HumanMessage, ToolMessage

from deu_agent.agent.context import AgentContext
from deu_agent.agent.graph import build_agent_graph, build_chat_model
from deu_agent.agent.middleware import PREFETCH_CALL_PREFIX
from deu_agent.agent.tools import TOOL_STATUS_LABELS, build_tools, format_search_result
from deu_agent.privacy import mask_text
from deu_agent.config import DEFAULT_INDEX_DIR, MOCK_INDEX_DIR, Settings, get_settings
from deu_agent.retrieval.hybrid import HybridRetriever
from deu_agent.retrieval.index import IndexBundle, load_index
from deu_agent.retrieval.tokenizer import get_tokenizer
from deu_agent.schemas import (
    AgentAnswer,
    AgentEvent,
    AnswerTrace,
    ChatTurn,
    DoneEvent,
    ErrorCode,
    ErrorEvent,
    MetaEvent,
    Source,
    SourcesEvent,
    StatusEvent,
    TokenEvent,
    Usage,
)

log = logging.getLogger("deu_agent")
request_log = logging.getLogger("deu_agent.request")

HOMEPAGE = "https://www.deu.ac.kr"
PHONEBOOK = "https://www.deu.ac.kr/www/phone.do"

ERROR_MESSAGES: dict[str, str] = {
    "LLM_TIMEOUT": "답변이 늦어지고 있어요. 잠시 후 다시 시도해 주세요.",
    "LLM_UNAVAILABLE": f"지금 답변을 만들 수 없어요. 학교 홈페이지({HOMEPAGE})를 확인해 주세요.",
    "INTERNAL": "오류가 발생했어요. 문제가 계속되면 요청 ID를 알려 주세요.",
}
EMPTY_ANSWER = (
    f"죄송해요, 지금은 답변을 만들지 못했어요. 학교 홈페이지({HOMEPAGE})나 "
    f"교내 전화번호 안내({PHONEBOOK})에서 확인해 주세요."
)
CITATION_RE = re.compile(r"\s*\[\d+(?:\s*[,，]\s*\d+)*\]")
PAST_ANSWER_CHARS = 600
# 미리 검색에서는 학사일정 월별 요약을 뺌: 날짜 질문은 get_academic_schedule을 거치게 하려고
PREFETCH_EXCLUDE = frozenset({"calendar_summary"})
# 이보다 짧은 질문은 지시어 후속 질문("그럼 창원은?")일 수 있어 직전 질문을 붙여 미리 검색
SHORT_FOLLOWUP_CHARS = 20


class AgentError(Exception):
    def __init__(self, code: ErrorCode, message: str) -> None:
        super().__init__(message)
        self.code = code
        self.message = message


@dataclass
class _Run:
    request_id: str
    session_id: str | None
    started: float
    parts: list[str] = field(default_factory=list)
    usage: Usage = field(default_factory=Usage)
    first_token_ms: int | None = None
    model_steps: set[Any] = field(default_factory=set)
    sources: list[Source] = field(default_factory=list)
    invalid_refs: list[int] = field(default_factory=list)
    error: ErrorEvent | None = None
    finish_reason: str = "stop"
    answer: str = ""
    latency_ms: int = 0
    ctx: AgentContext | None = None

    def elapsed_ms(self) -> int:
        return int((time.perf_counter() - self.started) * 1000)


# ── 타임아웃 (같은 태스크 안에서 기다림: wait_for처럼 새 태스크를 만들면 LangGraph 문맥 변수가 끊김) ──


async def _next_with_timeout(agen: AsyncIterator[Any], seconds: float) -> Any:
    async with asyncio.timeout(seconds):
        return await agen.__anext__()


def classify_error(exc: BaseException) -> ErrorCode:
    if isinstance(exc, (TimeoutError, asyncio.TimeoutError)):
        return "LLM_TIMEOUT"
    try:
        import openai
    except ImportError:  # pragma: no cover
        return "INTERNAL"
    if isinstance(exc, openai.APITimeoutError):
        return "LLM_TIMEOUT"
    if isinstance(exc, openai.BadRequestError):
        return "INTERNAL"
    if isinstance(exc, (openai.APIConnectionError, openai.APIStatusError)):
        return "LLM_UNAVAILABLE"
    return "INTERNAL"


def _text_of(chunk: Any) -> str:
    # langchain-core v1: .text는 속성(문자열). 내용 블록 목록(Responses API)도 글자만 모아 줌
    return str(getattr(chunk, "text", "") or "")


class DeuAgent:
    def __init__(
        self,
        *,
        settings: Settings,
        bundle: IndexBundle,
        graph: Any,
        retriever: HybridRetriever | None = None,
        clock: Callable[[], datetime] | None = None,
    ) -> None:
        self.settings = settings
        self.bundle = bundle
        self.graph = graph
        self.retriever = retriever
        tz = ZoneInfo(settings.timezone)
        self._clock = clock or (lambda: datetime.now(tz))

    # ── 생성 ────────────────────────────────────────────────

    @classmethod
    def from_settings(
        cls,
        settings: Settings | None = None,
        *,
        chat_model: BaseChatModel | None = None,
        embeddings: Embeddings | None = None,
        clock: Callable[[], datetime] | None = None,
    ) -> DeuAgent:
        """인덱스를 메모리에 올리고 그래프를 만듭니다. 인덱스가 없거나 설정과 다르면 IndexLoadError."""
        settings = settings or get_settings()
        tokenizer = get_tokenizer()
        expected_model: str | None = None
        if settings.mock_llm:
            from langchain_core.embeddings import DeterministicFakeEmbedding

            from deu_agent.agent.mock import MOCK_EMBED_DIM, MOCK_EMBED_NAME, MockChatModel

            log.warning("DEU_MOCK_LLM=true: 모의 모드로 동작합니다 (OpenAI 호출 없음, 답변 품질 의미 없음)")
            chat_model = chat_model or MockChatModel()
            if embeddings is None:
                embeddings = DeterministicFakeEmbedding(size=MOCK_EMBED_DIM)
                expected_model = MOCK_EMBED_NAME
        if embeddings is None:
            from langchain_openai import OpenAIEmbeddings

            kwargs: dict[str, Any] = {"model": settings.embed_model}
            if settings.openai_api_key is not None:
                kwargs["api_key"] = settings.openai_api_key
            embeddings = OpenAIEmbeddings(**kwargs)
            expected_model = settings.embed_model
        index_dir = settings.index_dir
        if settings.mock_llm and index_dir == DEFAULT_INDEX_DIR:
            index_dir = MOCK_INDEX_DIR
        bundle = load_index(index_dir, embeddings, tokenizer=tokenizer, expected_embed_model=expected_model)
        retriever = HybridRetriever(
            bundle,
            tokenizer,
            top_k=settings.top_k,
            candidate_k=settings.candidate_k,
            min_vector_score=settings.min_vector_score,
            min_bm25_score=settings.min_bm25_score,
            use_vector=not settings.mock_llm,
        )
        tools = build_tools(bundle=bundle, retriever=retriever, tokenizer=tokenizer, settings=settings)
        model = chat_model or build_chat_model(settings)
        graph = build_agent_graph(model=model, tools=tools, settings=settings)
        log.info(
            "deu_agent ready: index=%s chunks=%d schedule=%d notices=%d model=%s",
            bundle.version, len(bundle.docs), len(bundle.schedule), len(bundle.notices), settings.chat_model,
        )
        return cls(settings=settings, bundle=bundle, graph=graph, retriever=retriever, clock=clock)

    # ── 공개 API ────────────────────────────────────────────

    def validate_message(self, message: str) -> str:
        text = (message or "").strip()
        limit = self.settings.max_message_chars
        if not text or len(text) > limit:
            raise AgentError("INVALID_INPUT", f"질문을 1~{limit:,}자로 입력해 주세요.")
        return text

    def health(self) -> dict[str, Any]:
        m = self.bundle.manifest
        return {
            "status": "ok",
            "index_version": self.bundle.version,
            "built_at": m.get("built_at"),
            "snapshot_date": m.get("snapshot_date"),
            "chunk_count": len(self.bundle.docs),
            "schedule_count": len(self.bundle.schedule),
            "notice_count": len(self.bundle.notices),
            "chat_model": "mock" if self.settings.mock_llm else self.settings.chat_model,
            "embed_model": m.get("embed_model"),
        }

    async def astream(
        self,
        message: str,
        history: Sequence[ChatTurn | dict[str, Any]] | None = None,
        *,
        request_id: str | None = None,
        session_id: str | None = None,
    ) -> AsyncIterator[AgentEvent]:
        run = _Run(request_id=request_id or _new_request_id(), session_id=session_id, started=time.perf_counter())
        async for event in self._run(message, history or [], run):
            yield event

    async def ainvoke(
        self,
        message: str,
        history: Sequence[ChatTurn | dict[str, Any]] | None = None,
        *,
        request_id: str | None = None,
        session_id: str | None = None,
    ) -> AgentAnswer:
        """스트리밍 없이 끝까지 받아 한 번에 돌려줍니다. 실패하면 AgentError."""
        run = _Run(request_id=request_id or _new_request_id(), session_id=session_id, started=time.perf_counter())
        async for _ in self._run(message, history or [], run):
            pass
        if run.error is not None:
            raise AgentError(run.error.code, run.error.message)
        ctx = run.ctx
        return AgentAnswer(
            request_id=run.request_id,
            answer=run.answer,
            sources=run.sources,
            usage=run.usage,
            latency_ms=run.latency_ms,
            finish_reason=run.finish_reason,
            trace=AnswerTrace(
                tool_calls=ctx.tool_calls if ctx else [],
                retrieved=ctx.sources.all() if ctx else [],
                invalid_refs=run.invalid_refs,
                no_result=ctx.no_result if ctx else False,
                first_token_ms=run.first_token_ms,
                model_calls=len(run.model_steps),
            ),
        )

    # ── 내부 ────────────────────────────────────────────────

    def _history_messages(self, history: Sequence[ChatTurn | dict[str, Any]]) -> list[BaseMessage]:
        turns = [t if isinstance(t, ChatTurn) else ChatTurn.model_validate(t) for t in history]
        turns = turns[-self.settings.max_history_turns * 2 :]
        msgs: list[BaseMessage] = []
        for t in turns:
            # 지난 답변의 [n]은 그때의 출처 번호라 이번 요청과 섞이지 않게 지움
            content = CITATION_RE.sub("", t.content).strip()
            if not content:
                continue
            if t.role == "assistant":
                msgs.append(AIMessage(content[:PAST_ANSWER_CHARS]))
            else:
                msgs.append(HumanMessage(content[: self.settings.max_message_chars]))
        total = sum(len(str(m.content)) for m in msgs)
        while msgs and total > self.settings.max_history_chars:
            total -= len(str(msgs.pop(0).content))
        while msgs and not isinstance(msgs[0], HumanMessage):
            msgs.pop(0)
        return msgs

    def _prefetch_query(self, text: str, history_msgs: list[BaseMessage]) -> str:
        """짧은 후속 질문("그럼 창원은?")은 직전 질문을 붙여 검색. 긴 질문은 그대로."""
        if len(text) <= SHORT_FOLLOWUP_CHARS:
            prev = next((str(m.content) for m in reversed(history_msgs) if isinstance(m, HumanMessage)), "")
            if prev:
                return f"{prev} {text}"
        return text

    async def _prefetch(self, text: str, history_msgs: list[BaseMessage], ctx: AgentContext) -> list[BaseMessage]:
        """미리 검색. 실패·지연·근거 없음이면 빈 목록(모델이 평소대로 도구를 고름)."""
        assert self.retriever is not None
        query = self._prefetch_query(text, history_msgs)
        try:
            async with asyncio.timeout(self.settings.prefetch_timeout_s):
                result = await self.retriever.search(query, exclude_doc_types=PREFETCH_EXCLUDE)
        except TimeoutError:
            log.warning("prefetch search timed out (request %s)", ctx.request_id)
            return []
        except Exception:  # noqa: BLE001
            log.warning("prefetch search failed (request %s)", ctx.request_id, exc_info=True)
            return []
        if result.no_result or not result.hits:
            return []
        ctx.tool_calls.append({"name": "search_campus_info", "args": {"query": mask_text(query), "prefetch": True}})
        call_id = f"{PREFETCH_CALL_PREFIX}1"
        content = format_search_result(ctx, query, result, prefix="미리 검색 결과")
        return [
            AIMessage(content="", tool_calls=[{"name": "search_campus_info", "args": {"query": query}, "id": call_id}]),
            ToolMessage(content=content, tool_call_id=call_id, name="search_campus_info"),
        ]

    async def _run(self, message: str, history: Sequence[Any], run: _Run) -> AsyncIterator[AgentEvent]:
        yield MetaEvent(request_id=run.request_id, session_id=run.session_id)
        try:
            text = self.validate_message(message)
        except AgentError as e:
            run.error = ErrorEvent(code=e.code, message=e.message)
            self._log(run)
            yield run.error
            return

        ctx = AgentContext(request_id=run.request_id, now=self._clock(), snapshot_date=self.bundle.snapshot_date)
        run.ctx = ctx
        history_msgs = self._history_messages(history)
        stream: Any = None
        announced: set[str] = set()
        generating_announced = False
        logged = False
        try:
            # 검색 선실행: 결과를 "모델이 검색 도구를 이미 한 번 부른 것"처럼 넣어 첫 호출에서 바로 답하게 함
            prefetch_msgs: list[BaseMessage] = []
            if self.settings.prefetch_search and self.retriever is not None:
                yield StatusEvent(stage="searching", label=TOOL_STATUS_LABELS["search_campus_info"])
                prefetch_msgs = await self._prefetch(text, history_msgs, ctx)
                if prefetch_msgs:
                    generating_announced = True
                    yield StatusEvent(stage="generating", label="답변 작성 중")
            inputs = {"messages": [*history_msgs, HumanMessage(text), *prefetch_msgs]}
            stream = self.graph.astream(inputs, context=ctx, stream_mode="messages").__aiter__()
            while True:
                remaining = self.settings.request_timeout_s - (time.perf_counter() - run.started)
                if remaining <= 0:
                    raise asyncio.TimeoutError
                try:
                    item = await _next_with_timeout(stream, min(self.settings.llm_timeout_s, remaining))
                except StopAsyncIteration:
                    break
                chunk, meta = item
                if isinstance(chunk, ToolMessage):
                    if not generating_announced:
                        generating_announced = True
                        yield StatusEvent(stage="generating", label="답변 작성 중")
                    continue
                if not isinstance(chunk, (AIMessageChunk, AIMessage)) or meta.get("langgraph_node") != "model":
                    continue
                run.model_steps.add(meta.get("langgraph_step"))

                calls = list(getattr(chunk, "tool_call_chunks", None) or []) or list(getattr(chunk, "tool_calls", None) or [])
                for tc in calls:
                    name = tc.get("name")
                    if not name:
                        continue
                    key = tc.get("id") or f"{meta.get('langgraph_step')}:{tc.get('index')}:{name}"
                    if key in announced:
                        continue
                    announced.add(key)
                    generating_announced = False
                    yield StatusEvent(stage="searching", label=TOOL_STATUS_LABELS.get(name, "자료 확인 중"))

                piece = _text_of(chunk)
                if piece:
                    if run.first_token_ms is None:
                        run.first_token_ms = run.elapsed_ms()
                    run.parts.append(piece)
                    yield TokenEvent(text=piece)

                um = getattr(chunk, "usage_metadata", None)
                if um:
                    run.usage.input_tokens += int(um.get("input_tokens", 0) or 0)
                    run.usage.output_tokens += int(um.get("output_tokens", 0) or 0)

            answer = "".join(run.parts).strip()
            if not answer:
                answer = EMPTY_ANSWER
                run.finish_reason = "empty"
                yield TokenEvent(text=EMPTY_ANSWER)
            run.answer = answer
            cited, invalid = ctx.sources.cited(answer)
            run.invalid_refs = invalid
            if not cited and not ctx.no_result:
                cited = ctx.sources.all()[:2]  # 인용 없이 답했으면 상위 자료를 참고로
            run.sources = cited
            yield SourcesEvent(items=cited)
            run.latency_ms = run.elapsed_ms()
            done = DoneEvent(answer=answer, finish_reason=run.finish_reason, usage=run.usage, latency_ms=run.latency_ms)
            self._log(run)
            logged = True
            yield done
        except (asyncio.CancelledError, GeneratorExit):
            run.finish_reason = "cancelled"
            raise
        except Exception as exc:  # noqa: BLE001
            code = classify_error(exc)
            log.warning("request %s failed: %s", run.request_id, code, exc_info=code == "INTERNAL")
            run.error = ErrorEvent(code=code, message=ERROR_MESSAGES[code])
            run.latency_ms = run.elapsed_ms()
            self._log(run)
            logged = True
            yield run.error
        finally:
            if stream is not None:
                try:
                    await stream.aclose()
                except BaseException:  # noqa: BLE001 - 이미 끝났거나 취소된 스트림
                    pass
            if not logged:
                run.latency_ms = run.elapsed_ms()
                self._log(run)

    def _log(self, run: _Run) -> None:
        """요청당 구조화 로그 1줄 (SDD 10.2). 질문·답변 원문은 남기지 않습니다."""
        ctx = run.ctx
        record = {
            "request_id": run.request_id,
            "session_hash": hashlib.sha256(run.session_id.encode()).hexdigest()[:12] if run.session_id else None,
            "latency_first_token_ms": run.first_token_ms,
            "latency_total_ms": run.latency_ms or run.elapsed_ms(),
            "tool_calls": ctx.tool_calls if ctx else [],
            "retrieved_refs": [s.url for s in ctx.sources.all()] if ctx else [],
            "cited_refs": [s.ref for s in run.sources],
            "invalid_refs": run.invalid_refs,
            "no_result": ctx.no_result if ctx else False,
            "model_calls": len(run.model_steps),
            "input_tokens": run.usage.input_tokens,
            "output_tokens": run.usage.output_tokens,
            "model": self.settings.chat_model,
            "index_version": self.bundle.version,
            "finish_reason": run.finish_reason,
            "error_code": run.error.code if run.error else None,
        }
        request_log.info(json.dumps(record, ensure_ascii=False))


def _new_request_id() -> str:
    return f"req_{uuid.uuid4().hex[:20]}"
