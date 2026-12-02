"""에이전트 도구 3개 (SDD 7.2).

- search_campus_info: 일반 안내 하이브리드 검색
- get_academic_schedule: 학사일정 구조화 조회 (상대 날짜는 서버가 계산)
- list_notices: 게시판 최신 목록 (제목·날짜·작성 부서·상세 링크)

도구 결과는 모델이 읽을 텍스트이고, 같은 정보를 요청 문맥의 출처 레지스트리에 등록합니다.
"""

from __future__ import annotations

import calendar as _cal
import logging
import re
from datetime import date, timedelta
from typing import Literal, Optional

from langchain.tools import ToolRuntime
from langchain_core.tools import BaseTool, StructuredTool
from pydantic import BaseModel, Field

from deu_agent.agent.context import AgentContext
from deu_agent.config import Settings
from deu_agent.ingest.calendar import format_event, weekday_ko
from deu_agent.lexicon import BOARD_ALIASES, SCHEDULE_SYNONYMS
from deu_agent.privacy import mask_text
from deu_agent.retrieval.hybrid import HybridRetriever, SearchResult
from deu_agent.retrieval.index import IndexBundle
from deu_agent.retrieval.tokenizer import KoreanTokenizer
from deu_agent.schemas import NoticeItem, ScheduleEvent

log = logging.getLogger(__name__)

Period = Literal["today", "tomorrow", "this_week", "next_week", "this_month", "next_month", "this_semester", "next_semester"]
MAX_SCHEDULE_ITEMS = 25
MAX_NOTICES = 10


# ── 공통 ────────────────────────────────────────────────────


def _record(ctx: AgentContext, name: str, args: dict) -> None:
    ctx.tool_calls.append({"name": name, "args": {k: mask_text(str(v)) for k, v in args.items() if v is not None}})


def _d(d: date) -> str:
    return f"{d.isoformat()}({weekday_ko(d)})"


def _norm(s: str) -> str:
    return re.sub(r"[\s_·>]+", "", s or "").lower()


# ── 1) search_campus_info ──────────────────────────────────


class SearchArgs(BaseModel):
    # 분류(category) 인자는 두지 않음: 모델이 분류 이름을 추측해 틀리면 결과가 통째로 사라졌음 (평가 v1, facility-01~05)
    query: str = Field(
        description="대화 맥락을 반영해 지시어 없이 완결된 검색 문장. 예: '수덕전 학생 식당 운영시간', '효민축구장 대관 신청 기한'"
    )


SEARCH_DESC = (
    "동의대 학교생활 안내 자료를 검색한다: 시설·건물 위치, 운영시간, 교내식당, 시외통학버스, 시설물 사용신청과 사용지침(첨부), "
    "무선인터넷(IT서비스), 복지혜택, 휴학·복학 등 학적변동, 동아리·총학생회·학군단·교환학생, 기숙사·도서관·박물관·예비군·"
    "각 지원센터 안내, 학교 소식 기사. 학사일정 날짜는 get_academic_schedule, 공지 목록은 list_notices를 쓴다."
)


def format_search_result(ctx: AgentContext, query: str, result: SearchResult, *, prefix: str = "검색 결과") -> str:
    """검색 결과를 모델이 읽을 텍스트로 만들고, 출처를 요청 레지스트리에 등록 ([n] 번호 부여)."""
    blocks: list[str] = []
    for hit in result.hits:
        md = hit.doc.metadata
        as_of = md.get("updated_at") or md.get("collected_at")
        ref = ctx.sources.register(
            key=f"{md.get('url')}#{md.get('attachment_name') or ''}",
            title=md.get("title") or md.get("breadcrumb", ""),
            url=md.get("url", ""),
            as_of=as_of,
        )
        label = f"최종수정 {md['updated_at']}" if md.get("updated_at") else f"수집 {md.get('collected_at')}"
        header, _, body = hit.doc.page_content.partition("\n")
        title = md.get("title") or header.strip("[]")
        blocks.append(f"[{ref}] {title} | {label} | {md.get('url', '')}\n{body.strip()}")
    note = "\n(벡터 검색 장애로 단어 일치 검색만 사용함)" if result.vector_failed else ""
    return f"{prefix} (질의: {query}){note}\n\n" + "\n\n".join(blocks)


def _make_search(retriever: HybridRetriever) -> BaseTool:
    async def search_campus_info(query: str, runtime: ToolRuntime) -> str:
        ctx: AgentContext = runtime.context
        _record(ctx, "search_campus_info", {"query": query})
        result = await retriever.search(query)
        if result.no_result or not result.hits:
            ctx.no_result = True
            return (
                f"검색 결과 없음 (질의: {query}). 관련 자료를 찾지 못했다. 추측하지 말고 "
                "'제가 가진 자료에서는 확인되지 않아요'라고 답한 뒤 바로가기(교내 전화번호, 대표 홈페이지 등)를 안내할 것."
            )
        return format_search_result(ctx, query, result)

    return StructuredTool.from_function(
        coroutine=search_campus_info, name="search_campus_info", description=SEARCH_DESC, args_schema=SearchArgs
    )


# ── 2) get_academic_schedule ───────────────────────────────


class ScheduleArgs(BaseModel):
    period: Optional[Period] = Field(
        default=None,
        description="상대 기간. today/tomorrow/this_week/next_week(월~일)/this_month/next_month/this_semester/next_semester. "
        "오늘 기준 계산은 도구가 한다",
    )
    start_date: Optional[str] = Field(default=None, description="절대 기간 시작 YYYY-MM-DD (period 대신)")
    end_date: Optional[str] = Field(default=None, description="절대 기간 끝 YYYY-MM-DD")
    keyword: Optional[str] = Field(default=None, description="행사 이름 키워드. 예: '기말', '수강신청', '방학', '계절수업'")


SCHEDULE_DESC = (
    "동의대 학사일정(개강, 수강신청·정정, 중간·기말시험, 방학, 계절수업, 공휴일·보강일, 학위수여식 등)을 날짜로 조회한다. "
    "기간과 키워드를 함께 쓸 수 있다. 기간 없이 키워드만 주면 수집된 전체 일정에서 찾는다."
)


def semester_range(d: date) -> tuple[date, date]:
    """1학기 3/1~8/31, 2학기 9/1~다음 해 2월 말."""
    if 3 <= d.month <= 8:
        return date(d.year, 3, 1), date(d.year, 8, 31)
    y = d.year if d.month >= 9 else d.year - 1
    return date(y, 9, 1), date(y + 1, 2, _cal.monthrange(y + 1, 2)[1])


def period_range(period: str, today: date) -> tuple[date, date]:
    if period == "today":
        return today, today
    if period == "tomorrow":
        t = today + timedelta(days=1)
        return t, t
    if period in ("this_week", "next_week"):
        monday = today - timedelta(days=today.weekday())
        if period == "next_week":
            monday += timedelta(days=7)
        return monday, monday + timedelta(days=6)
    if period in ("this_month", "next_month"):
        y, m = today.year, today.month
        if period == "next_month":
            y, m = (y + 1, 1) if m == 12 else (y, m + 1)
        return date(y, m, 1), date(y, m, _cal.monthrange(y, m)[1])
    if period == "this_semester":
        return semester_range(today)
    if period == "next_semester":
        _, end = semester_range(today)
        return semester_range(end + timedelta(days=1))
    raise ValueError(period)


def _keyword_terms(keyword: str) -> list[str]:
    terms: list[str] = []
    for word in keyword.split():
        terms.append(word)
        for key, syns in SCHEDULE_SYNONYMS.items():
            if key in word:
                terms.extend(syns)
    return [_norm(t) for t in dict.fromkeys(terms) if t]


def _match(e: ScheduleEvent, terms: list[str]) -> bool:
    title = _norm(e.title)
    return any(t in title for t in terms)


def _make_schedule(bundle: IndexBundle) -> BaseTool:
    events = sorted(bundle.schedule, key=lambda e: (e.start, e.end))

    async def get_academic_schedule(
        runtime: ToolRuntime,
        period: Optional[str] = None,
        start_date: Optional[str] = None,
        end_date: Optional[str] = None,
        keyword: Optional[str] = None,
    ) -> str:
        ctx: AgentContext = runtime.context
        today = ctx.today
        _record(ctx, "get_academic_schedule",
                {"period": period, "start_date": start_date, "end_date": end_date, "keyword": keyword})
        if not events:
            ctx.no_result = True
            return "학사일정 자료가 없다. 학사일정 페이지나 학사지원팀 안내로 답할 것."

        first = events[0]
        cover_start = min(e.start for e in events)
        cover_end = max(e.end for e in events)
        ref = ctx.sources.register(
            key=f"{first.source_url}#schedule",
            title="대학생활 > 학사정보 > 학사일정",
            url=first.source_url,
            as_of=first.collected_at.isoformat(),
        )
        header = (
            f"[{ref}] 대학생활 > 학사정보 > 학사일정 ({first.academic_year}학년도) | 수집 {first.collected_at} | "
            f"{first.source_url}\n수집된 일정 범위: {_d(cover_start)} ~ {_d(cover_end)}. 오늘: {_d(today)}"
        )

        # 기간 결정
        try:
            if period:
                start, end = period_range(period, today)
            elif start_date or end_date:
                start = date.fromisoformat(start_date) if start_date else today
                end = date.fromisoformat(end_date) if end_date else start
            elif keyword:
                start, end = cover_start, cover_end
            else:
                start, end = today, today + timedelta(days=30)
        except ValueError:
            return header + "\n날짜 형식이 잘못됐다. period 또는 YYYY-MM-DD로 다시 조회할 것."
        if end < start:
            start, end = end, start

        terms = _keyword_terms(keyword) if keyword else []
        in_range = [e for e in events if e.start <= end and e.end >= start]
        picked = [e for e in in_range if _match(e, terms)] if terms else in_range
        out_of_cover = end < cover_start or start > cover_end
        lines = [header, f"조회 기간: {_d(start)} ~ {_d(end)}" + (f", 키워드: {keyword}" if keyword else "")]

        # 기간 안에 없으면 키워드로 전체 일정에서 찾음. 예: "다음 학기 수강신청"은 다음 학기 시작 전(2월)에 있음
        if not picked and terms:
            anywhere = [e for e in events if _match(e, terms)]
            if anywhere:
                why = "수집 범위 밖" if out_of_cover else "해당 일정 없음"
                lines.append(f"요청 기간은 {why}이다. 수집된 전체 일정에서 키워드로 찾은 결과(오늘 기준 지난 일정은 표시함):")
                picked = anywhere
        if not picked:
            if out_of_cover:
                ctx.no_result = True
                lines.append("요청 기간은 수집된 학사일정 범위 밖이다. 자료가 없다고 답하고 학사일정 페이지 링크를 안내할 것.")
            elif terms:
                lines.append(f"'{keyword}'에 맞는 일정이 없다.")
            else:
                lines.append("해당 기간에 등록된 학사일정이 없다.")
            return "\n".join(lines)
        for e in picked[:MAX_SCHEDULE_ITEMS]:
            past = " (지난 일정)" if e.end < today else ""
            lines.append(f"- {format_event(e)}{past}")
        if len(picked) > MAX_SCHEDULE_ITEMS:
            lines.append(f"(외 {len(picked) - MAX_SCHEDULE_ITEMS}건 생략)")
        return "\n".join(lines)

    return StructuredTool.from_function(
        coroutine=get_academic_schedule, name="get_academic_schedule", description=SCHEDULE_DESC, args_schema=ScheduleArgs
    )


# ── 3) list_notices ────────────────────────────────────────


class NoticeArgs(BaseModel):
    board: Optional[str] = Field(default=None, description="게시판 이름 (설명의 목록 중 하나). 모르면 비움")
    keyword: Optional[str] = Field(default=None, description="제목 키워드. 예: '재입학', '국가장학금'")
    limit: int = Field(default=5, ge=1, le=MAX_NOTICES, description="가져올 개수 (1~10)")


def _board_names(notices: list[NoticeItem]) -> list[str]:
    seen: dict[str, None] = {}
    for n in notices:
        seen.setdefault(f"{n.board_group}/{n.board}", None)
    return list(seen)


def _resolve_board(board: str, notices: list[NoticeItem]) -> tuple[list[NoticeItem], bool]:
    """게시판 이름으로 거르기. (결과, 알아들었는지)"""
    raw = board.replace("공지사항", "").replace("게시판", "").replace("공지", "").strip() or board
    key = _norm(BOARD_ALIASES.get(raw, raw))
    by_board = [n for n in notices if _norm(n.board) == key]
    if by_board:
        return by_board, True
    by_group = [n for n in notices if _norm(n.board_group) == _norm(board)]
    if by_group:
        return by_group, True
    partial = [n for n in notices if key and (key in _norm(n.board) or _norm(n.board) in key)]
    return partial, bool(partial)


def _make_notices(bundle: IndexBundle, tokenizer: KoreanTokenizer, settings: Settings) -> BaseTool:
    notices = list(bundle.notices)
    title_tokens = {id(n): set(tokenizer.tokenize(n.title)) for n in notices}
    boards = _board_names(notices)
    desc = (
        "동의대 게시판의 최근 글 목록을 찾는다(제목·작성일·작성 부서·상세 링크만 있고 본문은 없음). "
        "최근 공지, 장학·채용·기숙사 공지, 특정 키워드 공지가 있는지 물을 때 쓴다. "
        f"게시판(분류/이름): {', '.join(boards)}"
    )

    async def list_notices(
        runtime: ToolRuntime,
        board: Optional[str] = None,
        keyword: Optional[str] = None,
        limit: int = 5,
    ) -> str:
        ctx: AgentContext = runtime.context
        _record(ctx, "list_notices", {"board": board, "keyword": keyword, "limit": limit})
        limit = max(1, min(int(limit or 5), MAX_NOTICES))
        pool = notices
        if board:
            pool, ok = _resolve_board(board, notices)
            if not ok:
                return f"'{board}' 게시판을 찾지 못했다. 가능한 게시판: {', '.join(boards)}"

        if keyword:
            q = set(tokenizer.tokenize(keyword))
            raw = _norm(keyword)
            scored = []
            for n in pool:
                score = len(q & title_tokens[id(n)]) + (2 if raw and raw in _norm(n.title) else 0)
                if score > 0:
                    scored.append((score, n))
            scored.sort(key=lambda x: (x[0], x[1].posted_at or date.min), reverse=True)
            picked = [n for _, n in scored[:limit]]
        else:
            picked = sorted(pool, key=lambda n: n.posted_at or date.min, reverse=True)[:limit]

        if not picked:
            ctx.no_result = True
            return f"조건에 맞는 글이 없다 (게시판: {board or '전체'}, 키워드: {keyword or '없음'}). 게시판 링크를 안내할 것."

        lines = ["게시판 목록 조회 결과. ※ 목록 정보(제목·날짜·작성 부서)만 있고 본문은 없다. 내용은 상세 링크로 안내할 것."]
        collected = max(n.collected_at for n in picked)
        if (ctx.today - collected).days >= settings.notice_stale_days:
            boards_used = {(n.board, n.board_url) for n in picked}
            links = ", ".join(f"{b} {u}" for b, u in sorted(boards_used))
            lines.append(f"※ 목록 수집일 {collected} 이후 새 글이 있을 수 있다고 함께 알릴 것. 게시판: {links}")
        for n in picked:
            ref = ctx.sources.register(
                key=n.url,
                title=f"[{n.board}] {n.title}",
                url=n.url,
                as_of=n.posted_at.isoformat() if n.posted_at else None,
            )
            parts = [n.posted_at.isoformat() if n.posted_at else "날짜 없음", f"[{n.board_group}/{n.board}] {n.title}"]
            if n.author:
                parts.append(n.author)
            if n.status:
                parts.append(n.status)
            if n.pinned:
                parts.append("상단 고정")
            lines.append(f"[{ref}] " + " | ".join(parts) + f" | 상세 {n.url}")
        return "\n".join(lines)

    return StructuredTool.from_function(coroutine=list_notices, name="list_notices", description=desc, args_schema=NoticeArgs)


def build_tools(
    *, bundle: IndexBundle, retriever: HybridRetriever, tokenizer: KoreanTokenizer, settings: Settings
) -> list[BaseTool]:
    return [_make_search(retriever), _make_schedule(bundle), _make_notices(bundle, tokenizer, settings)]


TOOL_STATUS_LABELS = {
    "search_campus_info": "학교 자료 찾는 중",
    "get_academic_schedule": "학사일정 확인 중",
    "list_notices": "공지 목록 확인 중",
}
