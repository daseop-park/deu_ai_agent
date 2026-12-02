"""Keyword stand-in for the team's deu_agent, speaking the SDD v1 chat contract (8.3, 8.4).

It answers from data/campus.json without an LLM: the live lunch menu, dates from
the academic calendar, notice lists, and excerpts of saved pages with numbered sources.
It cannot write new sentences or resolve follow-up questions from earlier turns.
When deu_agent is ready, serve.py mounts deu_agent.build_router instead (SDD 8.1).
"""

import asyncio
import json
import logging
import math
import time
import unicodedata
from collections import Counter, defaultdict
from collections.abc import Callable
from dataclasses import dataclass
from datetime import date, datetime, timedelta
from pathlib import Path
from typing import Annotated
from uuid import uuid4

import anyio
from fastapi import APIRouter, Request
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, StringConstraints, ValidationError

import campus_demo

ROOT = Path(__file__).resolve().parent
DATA = json.loads((ROOT / "data" / "campus.json").read_text(encoding="utf-8"))
COLLECTED = DATA["meta"]["collected_on"]
HOMEPAGE = "https://www.deu.ac.kr"
FOOTNOTE = f"{COLLECTED} 수집본 기준이에요. 바뀌었을 수 있으니 원문에서 한 번 더 확인해 주세요."
WEEKDAYS = "월화수목금토일"
TOKEN_CHARS = 6
MAX_TURNS = 50
logger = logging.getLogger(__name__)

# Words that carry no topic, dropped before matching ("휴학 신청 방법 알려줘" → 휴학, 신청).
STOP_WORDS = {
    "알려줘", "알려주세요", "어떻게", "뭐야", "뭐가", "뭐", "있어", "있나요", "언제야", "언제",
    "보여줘", "좀", "해", "돼", "되나요", "어디서", "어디야", "방법", "방법은", "하나요", "해요",
}
# Everyday words → the wording used on the school pages.
SYNONYMS = {
    "학식": "교내식당 식당", "밥": "식당", "점심": "중식 식당", "아침": "조식", "저녁": "석식",
    "셔틀": "통학버스", "통학": "통학버스", "버스": "통학버스",
    "몇시": "운영시간", "언제까지": "운영시간", "열어": "운영시간", "문닫": "운영시간",
    "와이파이": "무선인터넷", "wifi": "무선인터넷", "인터넷": "무선인터넷",
    "기숙사": "효민생활관 기숙사", "생활관": "효민생활관",
    "도서관": "도서관 열람실", "동아리": "동아리 분과",
}
# Question word → text that must appear in the calendar title ("" = any event).
SCHEDULE_TERMS = {
    "학사일정": "", "중간고사": "중간시험", "중간시험": "중간시험", "기말고사": "기말시험",
    "기말시험": "기말시험", "시험": "시험", "개강": "개강", "종강": "방학시작일",
    "방학": "방학", "계절학기": "계절수업", "계절수업": "계절수업", "수강신청": "수강신청",
    "수강정정": "수강정정", "등록금": "등록", "등록기간": "등록", "졸업식": "학위수여식",
    "학위수여식": "학위수여식", "보강": "보강", "개교기념일": "개교기념일",
}
PERIODS = ("오늘", "내일", "이번주", "다음주", "이번달", "다음달")
NOTICE_WORDS = ("공지", "게시판", "모집", "채용", "입찰")
BOARD_WORDS = (
    ("장학", "장학"), ("채용", "채용"), ("취업", "채용"), ("입찰", "입찰"),
    ("기숙사", "기숙사"), ("생활관", "기숙사"), ("교육", "교육·모집"), ("모집", "교육·모집"),
    ("외부기관", "외부기관"), ("일반", "일반"),
)
NOTICE_STOP = ("공지", "게시판", "보여", "알려", "최근", "최신", "요즘", "목록", "관련", "올라")


def squash(text):
    """NFKC, lower case, letters and digits only: "이번 주!" → "이번주"."""
    text = unicodedata.normalize("NFKC", text).lower()
    return "".join(ch for ch in text if ch.isalnum())


def grams(text):
    s = squash(text)
    return {s[i : i + 2] for i in range(len(s) - 1)}


def topic_words(question):
    words = (squash(word) for word in question.split())
    return [word for word in words if word and word not in STOP_WORDS]


@dataclass(frozen=True)
class Chunk:
    page: dict
    heading: str
    text: str
    body: frozenset
    title: frozenset


def build_index(pages):
    chunks = []
    for page in pages:
        page_title = grams(" ".join(page["path"]) + page["title"])
        for chunk in page["chunks"]:
            chunks.append(
                Chunk(
                    page,
                    chunk["heading"],
                    chunk["text"],
                    frozenset(grams(chunk["heading"] + chunk["text"])),
                    frozenset(page_title),
                )
            )
    df = Counter(g for chunk in chunks for g in chunk.body | chunk.title)
    idf = {g: math.log(1 + len(chunks) / n) for g, n in df.items()}
    return chunks, idf


CHUNKS, IDF = build_index(DATA["pages"])


def search_pages(question, limit=2, min_share=0.4):
    """Score chunks by shared two-letter grams (rarer grams weigh more); title hits count half."""
    words = topic_words(question)
    joined = "".join(words)
    expanded = words + [extra for key, extra in SYNONYMS.items() if key in joined]
    query = set().union(*(grams(word) for word in expanded)) & IDF.keys()
    if not query:
        return []
    mass = sum(IDF[g] for g in query)
    scored = []
    for chunk in CHUNKS:
        score = sum(IDF[g] for g in query & chunk.body) + 0.5 * sum(
            IDF[g] for g in query & chunk.title
        )
        if score >= min_share * mass:
            scored.append((score, chunk))
    scored.sort(key=lambda item: item[0], reverse=True)
    if not scored:
        return []
    best = scored[0][0]
    return [chunk for score, chunk in scored[:limit] if score >= 0.75 * best]


def page_source(ref, page):
    return {
        "ref": ref,
        "title": " > ".join(page["path"]),
        "url": page["url"],
        "as_of": page["updated_at"] or COLLECTED,
    }


def page_answer(question, _today):
    found = search_pages(question)
    if not found:
        return None
    refs, sources, blocks = {}, [], []
    for chunk in found:
        page = chunk.page
        if page["id"] not in refs:
            refs[page["id"]] = len(refs) + 1
            sources.append(page_source(refs[page["id"]], page))
        name = page["path"][-1]
        if chunk.heading and chunk.heading != name:
            name += " · " + chunk.heading
        blocks.append(f"[{name}]\n{chunk.text} [{refs[page['id']]}]")
    text = "수집된 학교 자료에서 찾은 내용이에요.\n\n" + "\n\n".join(blocks) + "\n\n" + FOOTNOTE
    return text, sources


def day_text(iso, today):
    day = date.fromisoformat(iso)
    text = f"{day.month}월 {day.day}일({WEEKDAYS[day.weekday()]})"
    return text if day.year == today.year else f"{day.year}년 {text}"


def span_text(start, end, today):
    if start == end:
        return day_text(start, today)
    return f"{day_text(start, today)} ~ {day_text(end, today)}"


def period_of(text, today):
    monday = today - timedelta(days=today.weekday())
    first = today.replace(day=1)
    next_first = (first + timedelta(days=32)).replace(day=1)
    periods = {
        "오늘": (today, today, "오늘"),
        "내일": (today + timedelta(days=1), today + timedelta(days=1), "내일"),
        "이번주": (monday, monday + timedelta(days=6), "이번 주"),
        "다음주": (monday + timedelta(days=7), monday + timedelta(days=13), "다음 주"),
        "이번달": (first, next_first - timedelta(days=1), "이번 달"),
        "다음달": (
            next_first,
            (next_first + timedelta(days=32)).replace(day=1) - timedelta(days=1),
            "다음 달",
        ),
    }
    return next((periods[word] for word in PERIODS if word in text), None)


def schedule_keyword(text):
    found = [word for word in sorted(SCHEDULE_TERMS, key=len, reverse=True) if word in text]
    return next((SCHEDULE_TERMS[word] for word in found if SCHEDULE_TERMS[word]), ""), bool(found)


def schedule_answer(question, today):
    text = squash(question)
    keyword, _ = schedule_keyword(text)
    period = period_of(text, today)
    events = [e for e in DATA["schedule"]["events"] if keyword in squash(e["title"])]
    now = today.isoformat()

    if period:
        start, end, label = period
        chosen = [e for e in events if e["start"] <= end.isoformat() and e["end"] >= start.isoformat()]
        head = f"{label}({span_text(start.isoformat(), end.isoformat(), today)}) 학사일정이에요."
        if not chosen:
            head = f"{label}({span_text(start.isoformat(), end.isoformat(), today)})에는 등록된 학사일정이 없어요. 가장 가까운 일정이에요."
            chosen = [e for e in events if e["end"] >= now][:3]
        chosen = chosen[:8]
    else:
        upcoming = [e for e in events if e["end"] >= now]
        if upcoming:
            chosen, head = upcoming[:5], f"{DATA['schedule']['events'][0]['term'][:4]}학년도 학사일정에서 찾았어요."
        else:
            chosen, head = events[-3:], "수집된 학사일정에서는 이미 지난 일정이에요."
    if not chosen:
        return None

    lines = []
    for event in chosen:
        ongoing = " (진행 중)" if event["start"] <= now <= event["end"] and event["start"] != event["end"] else ""
        lines.append(f"• {span_text(event['start'], event['end'], today)} {event['title']}{ongoing}")
    source = {
        "ref": 1,
        "title": "대학생활 > 학사정보 > 학사일정",
        "url": DATA["schedule"]["url"],
        "as_of": COLLECTED,
    }
    return f"{head} [1]\n" + "\n".join(lines) + "\n\n" + FOOTNOTE, [source]


def notice_terms(question):
    terms = []
    for word in question.split():
        word = squash(word)
        if len(word) < 2 or word in STOP_WORDS or word.startswith(NOTICE_STOP):
            continue
        if any(word.startswith(board) and len(word) - len(board) <= 1 for board, _ in BOARD_WORDS):
            continue
        terms.append(word)
    return terms


def match_notices(pool, terms, min_ratio=0.5):
    wanted = set().union(*(grams(term) for term in terms))
    scored = []
    for board, item in pool:
        ratio = len(wanted & grams(item["title"])) / len(wanted)
        if ratio >= min_ratio:
            scored.append((ratio, board, item))
    scored.sort(key=lambda entry: (entry[0], entry[2]["date"]), reverse=True)
    return [(board, item) for _, board, item in scored]


def notice_list(head, entries):
    sources, lines = [], []
    for ref, (board, item) in enumerate(entries[:5], start=1):
        lines.append(f"• {item['date']} [{board}] {item['title']} [{ref}]")
        sources.append({"ref": ref, "title": f"{board} 공지 · {item['title']}", "url": item["url"], "as_of": item["date"]})
    note = f"{COLLECTED} 수집본 기준이라 이후에 올라온 공지는 빠져 있을 수 있어요."
    return head + "\n" + "\n".join(lines) + "\n\n" + note, sources


def notice_answer(question, _today):
    text = squash(question)
    boards = {board for word, board in BOARD_WORDS if word in text}
    pool = [
        (board["board"], item)
        for board in DATA["notices"]
        if not boards or board["board"] in boards
        for item in board["items"]
    ]
    names = "·".join(sorted(boards)) if boards else "전체"
    terms = notice_terms(question)
    matched = match_notices(pool, terms) if terms else []
    if matched:
        return notice_list(f"‘{' '.join(terms)}’ 관련 공지예요.", matched)
    latest = sorted(pool, key=lambda entry: entry[1]["date"], reverse=True)
    head = f"{names} 게시판의 최근 공지예요."
    if terms:
        head = f"‘{' '.join(terms)}’ 관련 공지는 찾지 못해서 {names} 게시판의 최근 공지를 보여 드려요."
    return notice_list(head, latest)


def notice_search(question, _today):
    """Fallback when no page matches: notice titles from every board."""
    terms = topic_words(question)
    pool = [(board["board"], item) for board in DATA["notices"] for item in board["items"]]
    matched = match_notices(pool, terms, min_ratio=0.6) if terms else []
    return notice_list("관련 공지를 찾았어요.", matched) if matched else None


def lunch(_question, _today):
    meal = campus_demo.lunch_answer()
    text = f"{meal['label']} · {meal['date']} · 효민생활관 점심 메뉴예요. [1]\n{meal['menu']}"
    if meal["label"] == "시연용 식단":
        text += "\n\n학교 식단표를 불러오지 못해 저장해 둔 시연용 식단을 보여 드려요."
    source = {"ref": 1, "title": "효민생활관 주간식단표", "url": meal["source_url"], "as_of": meal["date"]}
    return text, [source]


def not_found(_question, _today):
    text = (
        "수집된 학교 자료에서 관련 내용을 찾지 못했어요. 확인되지 않은 내용은 추측해서 답하지 않을게요. "
        "동의대학교 홈페이지에서 확인해 주세요. [1]"
    )
    return text, [{"ref": 1, "title": "동의대학교 홈페이지", "url": HOMEPAGE, "as_of": None}]


@dataclass(frozen=True)
class Tool:
    label: str
    steps: tuple

    def run(self, question, today):
        for step in self.steps:
            if result := step(question, today):
                return result
        return not_found(question, today)


LUNCH = Tool("학식 메뉴 확인 중", (lunch,))
NOTICES = Tool("공지 확인 중", (notice_answer,))
SCHEDULE = Tool("학사일정 확인 중", (schedule_answer, page_answer))
PAGES = Tool("학교 자료 검색 중", (page_answer, notice_search))


def route(question):
    if campus_demo.is_lunch_question(question):
        return LUNCH
    text = squash(question)
    asks_board = "신청" in text and any(word in text for word, _ in BOARD_WORDS)
    if asks_board or any(word in text for word in NOTICE_WORDS):
        return NOTICES
    _, has_term = schedule_keyword(text)
    if has_term or ("일정" in text and any(word in text for word in PERIODS)):
        return SCHEDULE
    return PAGES


def answer(question, today):
    """Return (answer text, sources) for one question."""
    return route(question).run(question, today)


async def agent_events(message, session_id, *, today, token_delay=0.0):
    """Yield (event, data) in SDD 8.4 order: meta, status*, token*, sources, done."""
    started = time.monotonic()
    yield "meta", {"request_id": f"req_{uuid4().hex[:16]}", "session_id": session_id}
    tool = route(message)
    yield "status", {"stage": "searching", "label": tool.label}
    text, sources = await run_in_threadpool(tool.run, message, today)
    yield "status", {"stage": "generating", "label": "답변 정리 중"}
    for i in range(0, len(text), TOKEN_CHARS):
        yield "token", {"text": text[i : i + TOKEN_CHARS]}
        await asyncio.sleep(token_delay)
    yield "sources", {"items": sources}
    yield "done", {
        "answer": text,
        "finish_reason": "stop",
        "usage": {"input_tokens": 0, "output_tokens": 0},
        "latency_ms": round((time.monotonic() - started) * 1000),
    }


class ChatTurn(BaseModel):
    role: str
    content: str


class InMemoryHistoryStore:
    """Development-only history (SDD 8.2 HistoryStore); lost on restart."""

    def __init__(self):
        self.sessions = defaultdict(list)

    async def load(self, session_id, limit_turns):
        return self.sessions[session_id][-limit_turns * 2 :]

    async def append(self, session_id, turns, meta):
        self.sessions[session_id] = (self.sessions[session_id] + turns)[-MAX_TURNS * 2 :]
        logger.debug("history %s %s", session_id, meta)


Text = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=1000)]
SessionId = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=100)]


class ChatRequest(BaseModel):
    session_id: SessionId
    message: Text


ERROR_MESSAGE = "오류가 발생했어요. 잠시 후 다시 시도해 주세요."
BODY_DOC = {
    "requestBody": {
        "required": True,
        "content": {"application/json": {"schema": ChatRequest.model_json_schema()}},
    }
}


def sse(event, data):
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def seoul_today():
    return datetime.now(campus_demo.SEOUL).date()


def build_router(
    history_store=None,
    *,
    today: Callable[[], date] = seoul_today,
    token_delay: float = 0.015,
) -> APIRouter:
    """Mount at /api/chat. Same paths and events as SDD build_router."""
    store = history_store or InMemoryHistoryStore()
    router = APIRouter(tags=["chat"])

    async def read_request(request):
        try:
            return ChatRequest.model_validate_json(await request.body())
        except ValidationError:
            return None

    def invalid_input():
        return JSONResponse(
            {"code": "INVALID_INPUT", "message": "질문을 1~1,000자로 입력해 주세요."},
            status_code=400,
        )

    async def remember(chat, answer, meta):
        with anyio.CancelScope(shield=True):
            turns = [
                ChatTurn(role="user", content=chat.message),
                ChatTurn(role="assistant", content=answer),
            ]
            await store.append(chat.session_id, turns, meta)

    async def stream_body(chat):
        meta, parts, finish = {}, [], "error"
        try:
            async for event, data in agent_events(
                chat.message, chat.session_id, today=today(), token_delay=token_delay
            ):
                if event == "meta":
                    meta["request_id"] = data["request_id"]
                elif event == "token":
                    parts.append(data["text"])
                elif event == "sources":
                    meta["sources"] = data["items"]
                elif event == "done":
                    finish = "stop"
                yield sse(event, data)
        except (asyncio.CancelledError, GeneratorExit):
            finish = "cancelled"
            raise
        except Exception:
            logger.exception("Stand-in agent failed: %s", meta.get("request_id"))
            yield sse("error", {"code": "INTERNAL", "message": ERROR_MESSAGE})
        finally:
            await remember(chat, "".join(parts), {**meta, "finish_reason": finish})

    @router.post("/stream", openapi_extra=BODY_DOC)
    async def chat_stream(request: Request):
        chat = await read_request(request)
        if chat is None:
            return invalid_input()
        return StreamingResponse(
            stream_body(chat),
            media_type="text/event-stream",
            headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
        )

    @router.post("", openapi_extra=BODY_DOC)
    async def chat_once(request: Request):
        chat = await read_request(request)
        if chat is None:
            return invalid_input()
        result = {}
        try:
            async for event, data in agent_events(chat.message, chat.session_id, today=today()):
                result[event] = data
        except Exception:
            logger.exception("Stand-in agent failed")
            return JSONResponse({"code": "INTERNAL", "message": ERROR_MESSAGE}, status_code=500)
        done = result["done"]
        await remember(chat, done["answer"], {**result["meta"], "finish_reason": "stop"})
        return {
            "request_id": result["meta"]["request_id"],
            "answer": done["answer"],
            "sources": result["sources"]["items"],
            "usage": done["usage"],
            "latency_ms": done["latency_ms"],
        }

    @router.get("/health")
    def health():
        return {
            "index_version": DATA["meta"]["source_commit"],
            "built_at": DATA["meta"]["built_at"],
            "chat_model": None,
            "embed_model": None,
            "mode": "keyword stand-in (no LLM)",
        }

    return router
