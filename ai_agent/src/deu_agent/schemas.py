"""공개 데이터 모델: 대화, 이벤트(SDD 8.4), 구조화 레코드(SDD 5.3)."""

from __future__ import annotations

from datetime import date
from typing import Annotated, Any, Literal, Union

from pydantic import BaseModel, Field

# ── 대화 ────────────────────────────────────────────────────


class ChatTurn(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class Source(BaseModel):
    ref: int
    title: str
    url: str
    as_of: str | None = None


class Usage(BaseModel):
    input_tokens: int = 0
    output_tokens: int = 0


# ── 스트리밍 이벤트 (SDD 8.4) ───────────────────────────────

ErrorCode = Literal[
    "INVALID_INPUT",
    "RATE_LIMITED",
    "SESSION_BUSY",
    "LLM_TIMEOUT",
    "LLM_UNAVAILABLE",
    "INTERNAL",
]


class MetaEvent(BaseModel):
    type: Literal["meta"] = "meta"
    request_id: str
    session_id: str | None = None


class StatusEvent(BaseModel):
    type: Literal["status"] = "status"
    stage: Literal["searching", "generating"]
    label: str


class TokenEvent(BaseModel):
    type: Literal["token"] = "token"
    text: str


class SourcesEvent(BaseModel):
    type: Literal["sources"] = "sources"
    items: list[Source]


class DoneEvent(BaseModel):
    type: Literal["done"] = "done"
    answer: str
    # stop: 정상 / empty: 모델이 빈 답을 내서 대체 문구 사용
    finish_reason: str = "stop"
    usage: Usage
    latency_ms: int


class ErrorEvent(BaseModel):
    type: Literal["error"] = "error"
    code: ErrorCode
    message: str


AgentEvent = Annotated[
    Union[MetaEvent, StatusEvent, TokenEvent, SourcesEvent, DoneEvent, ErrorEvent],
    Field(discriminator="type"),
]


class AnswerTrace(BaseModel):
    """평가·로그용 내부 정보. HTTP 응답에는 넣지 않습니다."""

    tool_calls: list[dict[str, Any]] = Field(default_factory=list)
    retrieved: list[Source] = Field(default_factory=list)
    invalid_refs: list[int] = Field(default_factory=list)
    no_result: bool = False
    first_token_ms: int | None = None
    model_calls: int = 0


class AgentAnswer(BaseModel):
    request_id: str
    answer: str
    sources: list[Source]
    usage: Usage
    latency_ms: int
    finish_reason: str = "stop"
    trace: AnswerTrace | None = None


# ── 구조화 레코드 (SDD 5.3) ─────────────────────────────────


class ScheduleEvent(BaseModel):
    academic_year: int
    start: date
    end: date
    title: str
    source_url: str
    collected_at: date


class NoticeItem(BaseModel):
    board: str  # "장학", "일반", "동의TODAY" ...
    board_group: str  # "공지사항", "동의소식", "커뮤니티"
    board_url: str
    no: int | None = None
    title: str
    author: str = ""
    posted_at: date | None = None
    url: str
    pinned: bool = False
    status: str | None = None  # 채용 게시판의 "모집중" 같은 처리상태
    collected_at: date
