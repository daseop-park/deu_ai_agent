"""pages.jsonl + attachments.jsonl + 원본 HTML → 인덱스 (SDD 5장)."""

from __future__ import annotations

import csv
import hashlib
import json
import logging
import os
import re
import unicodedata
from collections import Counter
from dataclasses import dataclass, field
from datetime import date, datetime
from pathlib import Path
from typing import Any

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_core.vectorstores import InMemoryVectorStore

from deu_agent.ingest.boards import parse_board_cards, parse_board_table
from deu_agent.ingest.calendar import month_summaries, parse_calendar
from deu_agent.ingest.chunking import split_into_chunks
from deu_agent.privacy import mask_pii
from deu_agent.retrieval.index import save_index
from deu_agent.schemas import NoticeItem, ScheduleEvent

log = logging.getLogger(__name__)

CALENDAR_PAGE_IDS = {"학사정보_학사일정"}
UPDATED_RE = re.compile(r"최종\s*수정일?\s*:?\s*(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})")
MIN_CARD_LINKS = 3


def nfc(s: str) -> str:
    return unicodedata.normalize("NFC", s)


@dataclass
class PageInfo:
    page_id: str
    category: str
    subcategory: str
    name: str  # 소분류 이름 (교내식당)
    breadcrumb: str
    url: str
    collected_at: date
    updated_at: date | None
    html_path: Path | None
    body_text: str


@dataclass
class BuildResult:
    docs: list[Document] = field(default_factory=list)
    schedule: list[ScheduleEvent] = field(default_factory=list)
    notices: list[NoticeItem] = field(default_factory=list)
    masked: dict[str, dict[str, int]] = field(default_factory=dict)
    doc_types: Counter = field(default_factory=Counter)
    page_count: int = 0
    attachment_count: int = 0
    snapshot_date: date | None = None


# ── 입력 읽기 ───────────────────────────────────────────────


def read_jsonl(path: Path) -> list[dict[str, Any]]:
    with path.open(encoding="utf-8") as f:
        return [json.loads(line) for line in f if line.strip()]


def read_saved_at(manifest_csv: Path) -> dict[str, date]:
    """manifest.csv에 saved_at 열(YYYY-MM-DD)이 있으면 파일명 → 저장일."""
    if not manifest_csv.exists():
        return {}
    out: dict[str, date] = {}
    with manifest_csv.open(encoding="utf-8-sig", newline="") as f:
        for row in csv.DictReader(f):
            value = (row.get("saved_at") or "").strip()
            if row.get("file") and value:
                try:
                    out[nfc(row["file"].strip())] = date.fromisoformat(value)
                except ValueError:
                    log.warning("manifest.csv saved_at 형식 오류: %s=%s", row["file"], value)
    return out


def small_name(page_id: str, subcategory: str) -> str:
    sub = subcategory.split("/")[-1] if subcategory else ""
    if sub and page_id.startswith(sub + "_"):
        return page_id[len(sub) + 1 :]
    return page_id.split("_", 1)[-1]


def find_updated_at(text: str) -> date | None:
    m = UPDATED_RE.search(text)
    if not m:
        return None
    try:
        return date(*(int(x) for x in m.groups()))
    except ValueError:
        return None


def page_info(page: dict[str, Any], data_root: Path, saved_at: dict[str, date], today: date) -> PageInfo:
    page_id = nfc(page["page_id"])
    category = page.get("category", "")
    subcategory = page.get("subcategory", "")
    name = small_name(page_id, subcategory)
    crumbs = [c for c in (category, subcategory.replace("/", " > "), name) if c]
    html_path = data_root / nfc(page["file"]) if page.get("file") else None
    if html_path is not None and not html_path.exists():
        html_path = None
    file_name = nfc(Path(page.get("file", "")).name)
    if file_name in saved_at:
        collected = saved_at[file_name]
    elif html_path is not None:
        collected = datetime.fromtimestamp(html_path.stat().st_mtime).date()
    else:
        collected = today
    return PageInfo(
        page_id=page_id,
        category=category,
        subcategory=subcategory,
        name=name,
        breadcrumb=" > ".join(crumbs),
        url=page.get("url", ""),
        collected_at=collected,
        updated_at=find_updated_at(page.get("body_text", "")),
        html_path=html_path,
        body_text=page.get("body_text", ""),
    )


# ── 문서 만들기 ─────────────────────────────────────────────


def _make_docs(
    info: PageInfo,
    body: str,
    *,
    doc_type: str,
    id_prefix: str,
    header_extra: str = "",
    attachment_name: str | None = None,
    title: str | None = None,
    result: BuildResult,
) -> None:
    masked_body, counts = mask_pii(body)
    if counts:
        agg = result.masked.setdefault(info.page_id, {})
        for k, v in counts.items():
            agg[k] = agg.get(k, 0) + v
    header = f"[{info.breadcrumb}{header_extra}]"
    if info.updated_at:
        header += f" 최종수정 {info.updated_at.isoformat()}"
    for seq, chunk in enumerate(split_into_chunks(masked_body)):
        chunk_id = f"{id_prefix}#{seq}"
        result.docs.append(
            Document(
                id=chunk_id,
                page_content=f"{header}\n{chunk}",
                metadata={
                    "chunk_id": chunk_id,
                    "page_id": info.page_id,
                    "doc_type": doc_type,
                    "category": info.category,
                    "subcategory": info.subcategory,
                    "breadcrumb": info.breadcrumb,
                    "title": title or info.breadcrumb,
                    "url": info.url,
                    "attachment_name": attachment_name,
                    "updated_at": info.updated_at.isoformat() if info.updated_at else None,
                    "collected_at": info.collected_at.isoformat(),
                    "content_hash": hashlib.sha256(chunk.encode("utf-8")).hexdigest()[:16],
                },
            )
        )
        result.doc_types[doc_type] += 1


def build_documents(
    pages: list[dict[str, Any]],
    attachments: list[dict[str, Any]],
    *,
    data_root: Path,
    calendar_year: int | None = None,
    today: date | None = None,
) -> BuildResult:
    today = today or date.today()
    saved_at = read_saved_at(data_root / "manifest.csv")
    result = BuildResult(page_count=len(pages), attachment_count=len(attachments))
    infos: dict[str, PageInfo] = {}

    for page in pages:
        info = page_info(page, data_root, saved_at, today)
        infos[info.page_id] = info
        html = info.html_path.read_text(encoding="utf-8", errors="ignore") if info.html_path else ""

        # 1) 학사일정
        if info.page_id in CALENDAR_PAGE_IDS:
            events = parse_calendar(
                info.body_text, source_url=info.url, collected_at=info.collected_at, year=calendar_year
            )
            result.schedule.extend(events)
            for (y, mo), text in month_summaries(events).items():
                _make_docs(
                    info, text, doc_type="calendar_summary", id_prefix=f"{info.page_id}@{y}{mo:02d}", result=result
                )
            continue

        board_kwargs = dict(
            page_url=info.url, board=info.name, board_group=info.subcategory, collected_at=info.collected_at
        )
        # 2) 표형 게시판 목록 → 공지 레코드만
        if html:
            rows = parse_board_table(html, **board_kwargs)
            if rows:
                result.notices.extend(rows)
                continue
            # 3) 카드형 목록(동의TODAY, 기관 홈페이지 첫 화면의 공지 목록) → 공지 레코드 + 본문 청크
            cards = parse_board_cards(html, **board_kwargs)
            if len(cards) >= MIN_CARD_LINKS:
                result.notices.extend(cards)
                doc_type = "news" if info.subcategory == "동의소식" else "info"
                _make_docs(info, info.body_text, doc_type=doc_type, id_prefix=info.page_id, result=result)
                continue

        # 4) 일반 안내 페이지
        _make_docs(info, info.body_text, doc_type="info", id_prefix=info.page_id, result=result)

    # 5) 첨부
    for att in attachments:
        info = infos.get(nfc(att.get("page_id", "")))
        if info is None:
            log.warning("첨부의 원 페이지를 찾지 못함: %s", att.get("file"))
            continue
        name = nfc(att["name"])
        same = [nfc(x) for x in att.get("same_as", [])]
        extra = f" > 첨부 {name}"
        if same:
            extra += f" (같은 지침: {', '.join(same)})"
        _make_docs(
            info,
            att.get("text", ""),
            doc_type="attachment",
            id_prefix=f"{info.page_id}@{name}",
            header_extra=extra,
            attachment_name=name,
            title=f"{info.breadcrumb} (첨부: {name})",
            result=result,
        )

    dates = [i.collected_at for i in infos.values()]
    result.snapshot_date = max(dates) if dates else None
    result.notices.sort(key=lambda n: (n.posted_at or date.min), reverse=True)
    return result


# ── 인덱스 빌드 ─────────────────────────────────────────────


def _file_hash(path: Path) -> str | None:
    if not path.exists():
        return None
    return hashlib.sha256(path.read_bytes()).hexdigest()[:16]


def set_current(out_dir: Path) -> Path:
    """index/current → 새 버전 (심볼릭 링크를 원자적으로 교체)."""
    link = out_dir.parent / "current"
    tmp = out_dir.parent / f".current-{os.getpid()}"
    if tmp.exists() or tmp.is_symlink():
        tmp.unlink()
    tmp.symlink_to(out_dir.name, target_is_directory=True)
    os.replace(tmp, link)
    return link


def _token_counter() -> Any:
    """임베딩 토큰 수 추정 (text-embedding-3는 cl100k_base). tiktoken이 없으면 글자 수로 넉넉히 셈."""
    try:
        import tiktoken

        enc = tiktoken.get_encoding("cl100k_base")
        return lambda text: len(enc.encode(text))
    except Exception:  # noqa: BLE001
        return len


def token_batches(docs: list[Document], max_tokens: int, count: Any = len) -> list[list[Document]]:
    """한 묶음의 토큰 합이 max_tokens를 넘지 않게 나눔 (청크 하나가 넘으면 그 청크만 한 묶음)."""
    batches: list[list[Document]] = []
    cur: list[Document] = []
    cur_tokens = 0
    for d in docs:
        n = count(d.page_content)
        if cur and cur_tokens + n > max_tokens:
            batches.append(cur)
            cur, cur_tokens = [], 0
        cur.append(d)
        cur_tokens += n
    if cur:
        batches.append(cur)
    return batches


def embed_documents_throttled(
    store: InMemoryVectorStore, docs: list[Document], *, tokens_per_minute: int | None, sleep: Any = None
) -> None:
    """분당 토큰 한도(TPM)를 넘지 않게 나눠서 임베딩. 한도가 없으면 한 번에."""
    import time

    sleep = sleep or time.sleep
    if not tokens_per_minute:
        store.add_documents(docs, ids=[d.id for d in docs])
        return
    batches = token_batches(docs, int(tokens_per_minute * 0.9), _token_counter())
    started: float | None = None
    for i, batch in enumerate(batches):
        if started is not None:
            wait = 61 - (time.monotonic() - started)
            if wait > 0:
                log.info("분당 토큰 한도 대기 %.0f초 (%d/%d 묶음)", wait, i + 1, len(batches))
                sleep(wait)
        started = time.monotonic()
        store.add_documents(batch, ids=[d.id for d in batch])


def build_index(
    *,
    data_root: Path,
    pages_path: Path,
    attachments_path: Path | None,
    out_dir: Path,
    embeddings: Embeddings,
    embed_model_name: str,
    calendar_year: int | None = None,
    today: date | None = None,
    embed_tokens_per_minute: int | None = None,
) -> dict[str, Any]:
    pages = read_jsonl(pages_path)
    attachments = read_jsonl(attachments_path) if attachments_path and attachments_path.exists() else []
    result = build_documents(pages, attachments, data_root=data_root, calendar_year=calendar_year, today=today)
    if not result.docs:
        raise RuntimeError("색인할 청크가 없습니다. pages.jsonl을 확인하세요.")

    store = InMemoryVectorStore(embeddings)
    embed_documents_throttled(store, result.docs, tokens_per_minute=embed_tokens_per_minute)
    first = next(iter(store.store.values()))
    sched_dates = [e.start for e in result.schedule] + [e.end for e in result.schedule]

    manifest: dict[str, Any] = {
        "version": out_dir.name,
        "built_at": datetime.now().astimezone().isoformat(timespec="seconds"),
        "embed_model": embed_model_name,
        "embed_dim": len(first["vector"]),
        "page_count": result.page_count,
        "attachment_count": result.attachment_count,
        "chunk_count": len(result.docs),
        "doc_types": dict(result.doc_types),
        "schedule_count": len(result.schedule),
        "schedule_range": [min(sched_dates).isoformat(), max(sched_dates).isoformat()] if sched_dates else None,
        "academic_year": result.schedule[0].academic_year if result.schedule else None,
        "notice_count": len(result.notices),
        "boards": sorted({f"{n.board_group}/{n.board}" for n in result.notices}),
        "snapshot_date": result.snapshot_date.isoformat() if result.snapshot_date else None,
        "masked": result.masked,
        "sources": {
            "pages.jsonl": _file_hash(pages_path),
            "attachments.jsonl": _file_hash(attachments_path) if attachments_path else None,
        },
    }
    save_index(
        out_dir,
        manifest=manifest,
        docs=result.docs,
        vector_store=store,
        schedule=result.schedule,
        notices=result.notices,
    )
    return manifest
