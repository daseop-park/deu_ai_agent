"""테스트 공용: 스크립트대로 움직이는 가짜 LLM과 작은 합성 인덱스."""

from __future__ import annotations

import asyncio
import json
from collections.abc import AsyncIterator, Iterator
from datetime import date, datetime
from pathlib import Path
from typing import Any
from zoneinfo import ZoneInfo

import pytest
from langchain_core.documents import Document
from langchain_core.embeddings import DeterministicFakeEmbedding
from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult
from langchain_core.vectorstores import InMemoryVectorStore
from pydantic import PrivateAttr

from deu_agent.config import Settings
from deu_agent.retrieval.index import save_index
from deu_agent.schemas import NoticeItem, ScheduleEvent
from deu_agent.service import DeuAgent

KST = ZoneInfo("Asia/Seoul")
FIXED_NOW = datetime(2026, 12, 2, 10, 0, tzinfo=KST)  # 수요일
EMBED = DeterministicFakeEmbedding(size=64)


class Sleep:
    def __init__(self, seconds: float) -> None:
        self.seconds = seconds


class ScriptedChatModel(BaseChatModel):
    """script의 항목을 호출마다 하나씩 돌려줌: AIMessage(도구 호출/답변), Exception(발생), Sleep(지연)."""

    script: list[Any] = []
    _seen: list[list[BaseMessage]] = PrivateAttr(default_factory=list)
    _bound: list[list[str]] = PrivateAttr(default_factory=list)

    @property
    def _llm_type(self) -> str:
        return "scripted"

    @property
    def seen(self) -> list[list[BaseMessage]]:
        return self._seen

    @property
    def bound(self) -> list[list[str]]:
        return self._bound

    def bind_tools(self, tools: Any, **kwargs: Any) -> ScriptedChatModel:  # type: ignore[override]
        self._bound.append([getattr(t, "name", None) or t["function"]["name"] for t in tools])
        return self

    def _next(self, messages: list[BaseMessage]) -> Any:
        self._seen.append(list(messages))
        if not self.script:
            raise AssertionError("script exhausted")
        return self.script.pop(0)

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):  # type: ignore[no-untyped-def]
        item = self._next(messages)
        if isinstance(item, Exception):
            raise item
        return ChatResult(generations=[ChatGeneration(message=item)])

    def _chunks(self, item: AIMessage) -> Iterator[ChatGenerationChunk]:
        if item.tool_calls:
            yield ChatGenerationChunk(
                message=AIMessageChunk(
                    content="",
                    tool_call_chunks=[
                        {"name": tc["name"], "args": json.dumps(tc["args"], ensure_ascii=False), "id": tc["id"], "index": i}
                        for i, tc in enumerate(item.tool_calls)
                    ],
                )
            )
        else:
            text = str(item.content)
            for i in range(0, len(text), 8):
                yield ChatGenerationChunk(message=AIMessageChunk(content=text[i : i + 8]))
        yield ChatGenerationChunk(
            message=AIMessageChunk(content="", usage_metadata={"input_tokens": 100, "output_tokens": 10, "total_tokens": 110})
        )

    def _stream(self, messages, stop=None, run_manager=None, **kwargs):  # type: ignore[no-untyped-def]
        item = self._next(messages)
        if isinstance(item, Exception):
            raise item
        if isinstance(item, Sleep):
            raise AssertionError("Sleep only works with async")
        yield from self._chunks(item)

    async def _astream(self, messages, stop=None, run_manager=None, **kwargs) -> AsyncIterator[ChatGenerationChunk]:  # type: ignore[no-untyped-def,override]
        item = self._next(messages)
        if isinstance(item, Sleep):
            await asyncio.sleep(item.seconds)
            item = self.script.pop(0) if self.script else AIMessage("늦은 답")
        if isinstance(item, Exception):
            raise item
        for c in self._chunks(item):
            if run_manager:
                await run_manager.on_llm_new_token(str(c.message.content), chunk=c)
            yield c


def tool_call(name: str, args: dict[str, Any], call_id: str = "call_1") -> AIMessage:
    return AIMessage(content="", tool_calls=[{"name": name, "args": args, "id": call_id}])


def _doc(cid: str, crumb: str, url: str, body: str, updated: str | None = "2026-03-04") -> Document:
    page_id = cid.split("#")[0]
    return Document(
        id=cid,
        page_content=f"[{crumb}]" + (f" 최종수정 {updated}" if updated else "") + "\n" + body,
        metadata={
            "chunk_id": cid,
            "page_id": page_id,
            "doc_type": "info",
            "category": crumb.split(" > ")[0],
            "subcategory": crumb.split(" > ")[1],
            "breadcrumb": crumb,
            "title": crumb,
            "url": url,
            "attachment_name": None,
            "updated_at": updated,
            "collected_at": "2026-11-26",
            "content_hash": "x",
        },
    )


DINING_URL = "https://www.deu.ac.kr/www/deu-dining-hall.do"
BUS_URL = "https://www.deu.ac.kr/www/deu-sbus.do"
SCHEDULE_URL = "https://www.deu.ac.kr/www/scheduleList.do"


@pytest.fixture
def index_dir(tmp_path: Path) -> Path:
    docs = [
        _doc("편의_복지_교내식당#0", "대학생활 > 편의_복지 > 교내식당", DINING_URL,
             "수덕전 학생 식당 위치 : 수덕전(8번건물) 1층\n조식(천원의 아침밥) - 08:30 ~ 10:00\n중식 – 11:00 ~ 15:00"),
        _doc("편의_복지_시외통학버스#0", "대학생활 > 편의_복지 > 시외통학버스", BUS_URL,
             "울산방면 등교시 07:00 학성공원 07:10 태화로터리 08:35 동의대학교\n창원지역 하교시 18:10 동의대학교"),
        _doc("학생지원_기숙사#0", "대학생활 > 학생지원 > 기숙사", "https://dorm.deu.ac.kr/00/0000.do",
             "동의대학교 효민생활관 온라인 입사신청 합격자조회", updated=None),
    ]
    store = InMemoryVectorStore(EMBED)
    store.add_documents(docs, ids=[d.id for d in docs])
    c = date(2026, 11, 26)
    schedule = [
        ScheduleEvent(academic_year=2026, start=date(2026, 10, 27), end=date(2026, 11, 2), title="중간시험(9주차)", source_url=SCHEDULE_URL, collected_at=c),
        ScheduleEvent(academic_year=2026, start=date(2026, 12, 8), end=date(2026, 12, 8), title="지정보강일(10월 9일(금) 한글날)", source_url=SCHEDULE_URL, collected_at=c),
        ScheduleEvent(academic_year=2026, start=date(2026, 12, 15), end=date(2026, 12, 21), title="기말시험", source_url=SCHEDULE_URL, collected_at=c),
        ScheduleEvent(academic_year=2026, start=date(2026, 12, 22), end=date(2026, 12, 22), title="동계방학 시작일", source_url=SCHEDULE_URL, collected_at=c),
        ScheduleEvent(academic_year=2026, start=date(2027, 2, 12), end=date(2027, 2, 12), title="2026학년도 전기 학위 수여식", source_url=SCHEDULE_URL, collected_at=c),
    ]
    board = "https://www.deu.ac.kr/www/deu-scholarship.do"
    notices = [
        NoticeItem(board="장학", board_group="공지사항", board_url=board, no=1663, title="2027년 1학기 농림축산식품부 청년창업농장학금 신청 안내",
                   author="장학지원팀", posted_at=date(2026, 11, 24), url=board + "?mode=view&articleNo=1", collected_at=c),
        NoticeItem(board="장학", board_group="공지사항", board_url=board, title="2026-2학기 주거안정장학금 시행안내",
                   author="장학지원팀", posted_at=date(2026, 8, 18), url=board + "?mode=view&articleNo=2", pinned=True, collected_at=c),
        NoticeItem(board="일반", board_group="공지사항", board_url="https://www.deu.ac.kr/www/deu-notice.do", no=1275,
                   title="2027학년도 1학기 재입학 안내", author="학사지원팀", posted_at=date(2026, 11, 25),
                   url="https://www.deu.ac.kr/www/deu-notice.do?mode=view&articleNo=513968", collected_at=c),
    ]
    out = tmp_path / "index" / "vtest"
    save_index(
        out,
        manifest={"version": "vtest", "embed_model": "fake", "snapshot_date": "2026-11-26", "built_at": "2026-12-02T00:00:00+09:00"},
        docs=docs,
        vector_store=store,
        schedule=schedule,
        notices=notices,
    )
    return out


@pytest.fixture
def make_agent(index_dir: Path):
    def _make(script: list[Any], **overrides: Any) -> tuple[DeuAgent, ScriptedChatModel]:
        # 기존 테스트는 도구 호출 순서를 직접 검증하므로 검색 선실행은 기본으로 끔 (전용 테스트에서 켬)
        params: dict[str, Any] = {"min_bm25_score": 0.1, "llm_timeout_s": 5.0, "prefetch_search": False, **overrides}
        settings = Settings(_env_file=None, index_dir=index_dir, **params)
        model = ScriptedChatModel(script=list(script))
        agent = DeuAgent.from_settings(settings, chat_model=model, embeddings=EMBED, clock=lambda: FIXED_NOW)
        return agent, model

    return _make
