"""학사일정 페이지 → ScheduleEvent (SDD 5.2, DQ-02).

parse_pages.py가 만든 본문에는 같은 일정이 두 번 들어 있습니다.

1) 월별 달력 구역 (격자 숫자 + 행사 줄, 1~2월은 "2027년 1월"처럼 연도가 붙음)

    3월
    일 | 월 | 화 | 수 | 목 | 금 | 토
    1 | 2 | 3 | 4 | 5 | 6 | 7          ← 달력 격자 (버림)
    1일 | 학기개시일,삼일절
    5 ~ 9일 | 수강정정

2) "학기별 학사일정" 구역 (월이 줄마다 명시되어 더 정확함)

    2026년 1학기
    3월 5 ~ 9일 | 수강정정
    6월 24일 ~ 7월 14일 | 하계계절수업

2)가 있으면 2)를 쓰고, 없으면 1)을 씁니다. 1)에서 연도가 안 적힌 달은
달력 격자에서 "1일"이 놓인 요일로 맞는 연도를 찾습니다.
"""

from __future__ import annotations

import re
from dataclasses import dataclass
from datetime import date

from deu_agent.schemas import ScheduleEvent

MONTH_RE = re.compile(r"^(?:(?P<y>\d{4})년\s*)?(?P<m>\d{1,2})월$")
WEEK_HEADER_RE = re.compile(r"^일\s*\|\s*월\s*\|\s*화\s*\|\s*수\s*\|\s*목\s*\|\s*금\s*\|\s*토$")
SINGLE_RE = re.compile(r"^(?P<d1>\d{1,2})일\s*\|\s*(?P<title>.+)$")
RANGE_RE = re.compile(
    r"^(?P<d1>\d{1,2})일?\s*~\s*(?:(?P<m2>\d{1,2})월\s*)?(?P<d2>\d{1,2})일\s*\|\s*(?P<title>.+)$"
)

SEMESTER_SECTION_RE = re.compile(r"^학기별\s*학사일정$")
SEMESTER_RE = re.compile(r"^(?P<y>\d{4})년\s*(?P<s>[12])학기$")
SEM_LINE_RE = re.compile(
    r"^(?P<m1>\d{1,2})월\s*(?P<d1>\d{1,2})일?"
    r"(?:\s*~\s*(?:(?P<m2>\d{1,2})월\s*)?(?P<d2>\d{1,2})일)?"
    r"\s*\|\s*(?P<title>.+)$"
)
STOP_RE = re.compile(r"^최종\s*수정")

WEEKDAYS_KO = ["월", "화", "수", "목", "금", "토", "일"]


def weekday_ko(d: date) -> str:
    return WEEKDAYS_KO[d.weekday()]


def _clean_title(t: str) -> str:
    return re.sub(r"\s+", " ", t).strip()


# ── 2) 학기별 구역 ───────────────────────────────────────────


def _parse_semester_section(lines: list[str]) -> tuple[list[tuple[date, date, str]], int | None]:
    out: list[tuple[date, date, str]] = []
    first_year: int | None = None
    year: int | None = None
    for line in lines:
        if STOP_RE.match(line):
            break
        m = SEMESTER_RE.match(line)
        if m:
            year = int(m.group("y"))
            first_year = first_year or year
            continue
        m = SEM_LINE_RE.match(line)
        if not m or year is None:
            continue
        g = m.groupdict()
        m1 = int(g["m1"])
        start_year = year + (1 if m1 < 3 else 0)  # 2학기의 1·2월은 다음 해
        try:
            start = date(start_year, m1, int(g["d1"]))
            if g.get("d2"):
                m2 = int(g["m2"]) if g.get("m2") else m1
                end = date(start_year + (1 if m2 < m1 else 0), m2, int(g["d2"]))
            else:
                end = start
        except ValueError:
            continue
        out.append((start, end, _clean_title(g["title"])))
    return out, first_year


# ── 1) 월별 달력 구역 ────────────────────────────────────────


@dataclass
class _MonthBlock:
    month: int
    explicit_year: int | None
    year_offset: int  # 첫 달 기준 몇 년 뒤인지 (12월 → 1월이면 +1)
    first_col: int | None  # 1일이 놓인 열 (0=일요일), 모르면 None
    lines: list[str]


def _split_months(lines: list[str]) -> list[_MonthBlock]:
    blocks: list[_MonthBlock] = []
    prev_month: int | None = None
    offset = 0
    expecting_first_row = False
    for line in lines:
        m = MONTH_RE.match(line)
        if m:
            month = int(m.group("m"))
            if prev_month is not None and month < prev_month:
                offset += 1
            prev_month = month
            y = int(m.group("y")) if m.group("y") else None
            blocks.append(_MonthBlock(month=month, explicit_year=y, year_offset=offset, first_col=None, lines=[]))
            expecting_first_row = False
            continue
        if not blocks:
            continue
        if WEEK_HEADER_RE.match(line):
            expecting_first_row = True
            continue
        if expecting_first_row:
            cells = [c.strip() for c in line.split("|")]
            if "1" in cells:
                blocks[-1].first_col = cells.index("1")
            expecting_first_row = False
            continue
        blocks[-1].lines.append(line)
    return blocks


def infer_base_year(blocks: list[_MonthBlock], around: int) -> int | None:
    """첫 달의 연도를 찾습니다. 명시된 연도가 있으면 그걸로, 없으면 격자 요일이 맞는 연도."""
    for b in blocks:
        if b.explicit_year is not None:
            return b.explicit_year - b.year_offset
    best: tuple[int, int] | None = None  # (일치 점수, 연도)
    for year in (around - 1, around, around + 1):
        score = 0
        for b in blocks:
            if b.first_col is None:
                continue
            first = date(year + b.year_offset, b.month, 1)
            score += 1 if (first.weekday() + 1) % 7 == b.first_col else -1  # 일요일 시작 열 번호
        if best is None or score > best[0]:
            best = (score, year)
    if best is None or best[0] <= 0:
        return None
    return best[1]


def _parse_month_blocks(blocks: list[_MonthBlock], base: int) -> list[tuple[date, date, str]]:
    out: list[tuple[date, date, str]] = []
    for b in blocks:
        y = b.explicit_year or (base + b.year_offset)
        for line in b.lines:
            m = RANGE_RE.match(line) or SINGLE_RE.match(line)
            if not m:
                continue
            g = m.groupdict()
            try:
                start = date(y, b.month, int(g["d1"]))
                if g.get("d2"):
                    m2 = int(g["m2"]) if g.get("m2") else b.month
                    end = date(y + (1 if m2 < b.month else 0), m2, int(g["d2"]))
                else:
                    end = start
            except ValueError:
                continue
            out.append((start, end, _clean_title(g["title"])))
    return out


# ── 공개 함수 ────────────────────────────────────────────────


def parse_calendar(
    body_text: str,
    *,
    source_url: str,
    collected_at: date,
    year: int | None = None,
) -> list[ScheduleEvent]:
    lines = [ln.strip() for ln in body_text.splitlines() if ln.strip()]
    split = next((i for i, ln in enumerate(lines) if SEMESTER_SECTION_RE.match(ln)), None)
    calendar_lines = lines if split is None else lines[:split]
    semester_lines = [] if split is None else lines[split + 1 :]

    raw, first_sem_year = _parse_semester_section(semester_lines)
    academic_year = first_sem_year
    if not raw:
        blocks = _split_months(calendar_lines)
        if not blocks:
            return []
        base = year or infer_base_year(blocks, collected_at.year) or collected_at.year
        raw = _parse_month_blocks(blocks, base)
        academic_year = base if blocks[0].month >= 3 else base - 1
    if year is not None and academic_year != year:
        # 연도를 직접 지정했으면 그 차이만큼 옮김 (수집본 연도 표기가 틀린 경우 대비)
        shift = year - (academic_year or year)
        raw = [(s.replace(year=s.year + shift), e.replace(year=e.year + shift), t) for s, e, t in raw]
        academic_year = year

    events: list[ScheduleEvent] = []
    seen: set[tuple[date, date, str]] = set()
    for start, end, title in raw:
        key = (start, end, title)
        if key in seen or end < start:
            continue
        seen.add(key)
        events.append(
            ScheduleEvent(
                academic_year=academic_year or start.year,
                start=start,
                end=end,
                title=title,
                source_url=source_url,
                collected_at=collected_at,
            )
        )
    events.sort(key=lambda e: (e.start, e.end))
    return events


def format_event(e: ScheduleEvent) -> str:
    if e.start == e.end:
        when = f"{e.start.isoformat()}({weekday_ko(e.start)})"
    else:
        when = f"{e.start.isoformat()}({weekday_ko(e.start)}) ~ {e.end.isoformat()}({weekday_ko(e.end)})"
    return f"{when}: {e.title}"


def month_summaries(events: list[ScheduleEvent]) -> dict[tuple[int, int], str]:
    """(연, 월) → 그 달 학사일정 요약 텍스트. 일반 검색용 청크로 씁니다."""
    by_month: dict[tuple[int, int], list[ScheduleEvent]] = {}
    for e in events:
        by_month.setdefault((e.start.year, e.start.month), []).append(e)
    out: dict[tuple[int, int], str] = {}
    for (y, mo), evs in sorted(by_month.items()):
        ay = evs[0].academic_year
        lines = [f"{ay}학년도 학사일정 {y}년 {mo}월"]
        lines += [f"- {format_event(e)}" for e in evs]
        out[(y, mo)] = "\n".join(lines)
    return out
