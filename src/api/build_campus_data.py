"""Build src/api/data/campus.json from the team's saved DEU homepage pages.

    python3 src/api/build_campus_data.py [--source .] [--out src/api/data/campus.json]

Page text comes from the team's parse_pages.parse_page. Notice links and the
academic calendar, which that parser flattens, are extracted here (SDD DQ-01, DQ-02).
The script only reads saved files; it never contacts the university servers.
"""

import argparse
import importlib.util
import json
import re
import subprocess
from datetime import date, datetime
from pathlib import Path
from urllib.parse import parse_qs, urlsplit
from zoneinfo import ZoneInfo

from bs4 import BeautifulSoup

API = Path(__file__).resolve().parent
REPO = API.parents[1]
DEFAULT_SOURCE = REPO
DEFAULT_OUT = API / "data" / "campus.json"
SEOUL = ZoneInfo("Asia/Seoul")
NOTICE_PREFIX = "공지사항_"
NOTICE_ORDER = ["일반", "장학", "교육·모집", "기숙사", "채용", "입찰", "외부기관"]
SCHEDULE_PAGE = "학사정보_학사일정"
CHUNK_CHARS = 300
SHORT_LINE = 20
JOINED_LINE = 90
UPDATED = re.compile(r"최종수정일\s*(\d{4})\.(\d{1,2})\.(\d{1,2})")
TERM = re.compile(r"^(\d{4})년 (\d)학기$")
EVENT = re.compile(
    r"^(\d{1,2})월 (\d{1,2})일?(?:\s*~\s*(?:(\d{1,2})월\s*)?(\d{1,2})일)?\s*\|\s*(.+)$"
)


def load_parser(source):
    """Import the team's parse_pages.py from the data repository."""
    spec = importlib.util.spec_from_file_location("parse_pages", source / "parse_pages.py")
    module = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(module)
    return module


def git_value(source, *args):
    try:
        out = subprocess.run(
            ["git", "-C", str(source), *args], capture_output=True, text=True, check=True
        )
    except (OSError, subprocess.CalledProcessError):
        return ""
    return out.stdout.strip()


def mask(text, patterns):
    for name, pattern in patterns.items():
        text = pattern.sub(f"[{name} 비공개]", text)
    return text


def display_lines(text):
    """Turn the parser's one-cell-per-line text into readable lines.

    "위치" / ": 8번건물" becomes "위치: 8번건물", and runs of short cells
    (labels, times, stop names) are joined with " · ".
    """
    lines = []
    for raw in text.splitlines():
        line = " ".join(raw.split())
        if not line:
            continue
        if line.startswith(":") and lines:
            lines[-1] = lines[-1] + line
        else:
            lines.append(line)

    out, run = [], []
    for line in lines + [None]:
        short = line is not None and len(line) <= SHORT_LINE
        if short and len(" · ".join(run + [line])) <= JOINED_LINE:
            run.append(line)
            continue
        if run:
            out.append(" · ".join(run))
            run = []
        if short:
            run = [line]
        elif line is not None:
            out.append(line)
    return out


def chunk_page(body, headings):
    """Split a page into sections at its headings, then into ~300-char chunks."""
    marks = set(headings)
    sections, heading, current = [], "", []
    for line in body.splitlines():
        if line.strip() in marks and current:
            sections.append((heading, "\n".join(current)))
            heading, current = line.strip(), []
        elif line.strip() in marks:
            heading = line.strip()
        else:
            current.append(line)
    sections.append((heading, "\n".join(current)))

    chunks = []
    for heading, text in sections:
        size, part = 0, []
        for line in display_lines(text):
            if part and size + len(line) > CHUNK_CHARS:
                chunks.append({"heading": heading, "text": "\n".join(part)})
                size, part = 0, []
            part.append(line)
            size += len(line) + 1
        if part:
            chunks.append({"heading": heading, "text": "\n".join(part)})
    return chunks


def iso_date(year, month, day):
    return date(int(year), int(month), int(day)).isoformat()


def calendar_date(academic_year, month, day):
    """3~12월 belong to the academic year, 1~2월 to the following calendar year."""
    year = academic_year if int(month) >= 3 else academic_year + 1
    return iso_date(year, month, day)


def parse_schedule(body):
    """Read the "학기별 학사일정" list under its "2026년 N학기" headers."""
    start = body.find("학기별 학사일정")
    if start == -1:
        raise ValueError("학사일정 페이지에 '학기별 학사일정' 목록이 없습니다")
    events, term, year = [], "", None
    for line in body[start:].splitlines():
        line = line.strip()
        if line.startswith("최종수정일"):
            break
        if found := TERM.match(line):
            term, year = line, int(found.group(1))
            continue
        found = EVENT.match(line)
        if not found or year is None:
            continue
        month, day, end_month, end_day, title = found.groups()
        events.append(
            {
                "start": calendar_date(year, month, day),
                "end": calendar_date(year, end_month or month, end_day or day),
                "title": re.sub(r",(?=\S)", ", ", title.strip()),
                "term": term,
            }
        )
    if not events:
        raise ValueError("학사일정 행을 하나도 읽지 못했습니다")
    return events


def parse_notices(html, board_url, patterns):
    soup = BeautifulSoup(html, "lxml")
    items = []
    for row in soup.select("table tr"):
        link = row.select_one('td.subject a[href*="articleNo"]')
        if link is None:
            continue
        article = parse_qs(urlsplit(link["href"]).query).get("articleNo", [""])[0]
        day = row.select_one("td.data")
        dept = row.select_one("td.name")
        items.append(
            {
                "title": mask(" ".join(link.get_text(" ", strip=True).split()), patterns),
                "date": day.get_text(strip=True) if day else "",
                "dept": dept.get_text(" ", strip=True) if dept else "",
                "url": f"{board_url}?mode=view&articleNo={article}",
                "pinned": row.select_one("td.notice") is not None,
            }
        )
    return items


def build(source):
    parser = load_parser(source)
    manifest = parser.load_manifest()
    files = sorted(
        p
        for p in parser.PAGES_DIR.rglob("*.html")
        if not any(part.endswith("_files") for part in p.relative_to(parser.PAGES_DIR).parts[:-1])
    )
    collected_on = git_value(source, "log", "-1", "--format=%cs", "--", "saved_pages")
    # Last commit that changed the inputs, not HEAD: the data lives in this repo,
    # so HEAD moves with every commit and would never match the committed JSON.
    inputs = ("saved_pages", "manifest.csv", "parse_pages.py")
    data = {
        "meta": {
            "source_commit": git_value(source, "log", "-1", "--format=%h", "--", *inputs),
            "collected_on": collected_on,
            "built_at": datetime.now(SEOUL).isoformat(timespec="seconds"),
        },
        "notices": [],
        "schedule": {},
        "pages": [],
    }
    seen = set()
    for path in files:
        page = parser.parse_page(path, manifest)
        if page["content_hash"] in seen:
            continue
        seen.add(page["content_hash"])
        page_id, url = page["page_id"], page["url"]

        if page_id.startswith(NOTICE_PREFIX):
            board = page_id.removeprefix(NOTICE_PREFIX)
            items = parse_notices(parser.read_html(path), url, parser.PRIVACY_PATTERNS)
            data["notices"].append({"board": board, "url": url, "items": items})
            continue
        if page_id == SCHEDULE_PAGE:
            data["schedule"] = {"url": url, "events": parse_schedule(page["body_text"])}
            continue

        body = mask(page["body_text"], parser.PRIVACY_PATTERNS)
        updated = UPDATED.search(body)
        body = UPDATED.sub("", body)
        subcategory = page["subcategory"]
        name = page_id.removeprefix(subcategory + "_") if subcategory else page_id
        data["pages"].append(
            {
                "id": page_id,
                "path": [*page["category_path"][:1], subcategory.replace("_", "·"), name],
                "title": page["title"],
                "url": url,
                "updated_at": iso_date(*updated.groups()) if updated else None,
                "chunks": chunk_page(body, page["headings"]),
            }
        )
    rank = {board: i for i, board in enumerate(NOTICE_ORDER)}
    data["notices"].sort(key=lambda board: rank.get(board["board"], len(rank)))
    return data


def main():
    args = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    args.add_argument("--source", type=Path, default=DEFAULT_SOURCE)
    args.add_argument("--out", type=Path, default=DEFAULT_OUT)
    options = args.parse_args()

    data = build(options.source.resolve())
    options.out.parent.mkdir(parents=True, exist_ok=True)
    options.out.write_text(json.dumps(data, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    notices = sum(len(board["items"]) for board in data["notices"])
    print(
        f"{options.out}: 공지 {len(data['notices'])}개 게시판 {notices}건, "
        f"학사일정 {len(data['schedule']['events'])}건, 페이지 {len(data['pages'])}개"
    )


if __name__ == "__main__":
    main()
