"""게시판 목록 페이지의 원본 HTML → NoticeItem (SDD 5.2, DQ-01).

parse_pages.py는 표를 글자로만 남겨 글별 상세 링크가 사라지므로, 저장된 HTML을 다시 읽습니다.
두 가지 모양을 처리합니다.
- 표형 목록: 공지사항 7개, 소식지, 언론에비친동의, 분실물센터, 자료실
- 카드형 목록: 동의TODAY (articleNo 링크가 든 <li>)
"""

from __future__ import annotations

import re
from datetime import date
from urllib.parse import parse_qs, urlencode, urljoin, urlparse, urlunparse

from bs4 import BeautifulSoup, Tag

from deu_agent.schemas import NoticeItem

DATE_RE = re.compile(r"(20\d{2})[.\-/](\d{1,2})[.\-/](\d{1,2})")
KEEP_QUERY_KEYS = ("mode", "articleNo")
# 링크 안에 숨은 접근성 문구 ("자세히 보기")와 새 글 표시
TITLE_NOISE_RE = re.compile(r"\s*(자세히\s*보기|새\s*글|new)\s*$", re.I)


def clean_title(text: str) -> str:
    title = re.sub(r"\s+", " ", text or "").strip()
    while True:
        cleaned = TITLE_NOISE_RE.sub("", title)
        if cleaned == title:
            return title
        title = cleaned


def parse_date(text: str) -> date | None:
    m = DATE_RE.search(text or "")
    if not m:
        return None
    try:
        return date(*(int(x) for x in m.groups()))
    except ValueError:
        return None


def clean_article_url(href: str, base_url: str) -> str:
    """상세 링크에서 목록 위치 파라미터(article.offset 등)를 지워 고정 주소로 만듭니다."""
    url = urljoin(base_url, href)
    parts = urlparse(url)
    qs = parse_qs(parts.query, keep_blank_values=False)
    kept = [(k, qs[k][0]) for k in KEEP_QUERY_KEYS if k in qs]
    return urlunparse(parts._replace(query=urlencode(kept), fragment=""))


def _header_index(headers: list[str], *names: str) -> int | None:
    for i, h in enumerate(headers):
        if any(n in h for n in names):
            return i
    return None


def _find_board_table(soup: BeautifulSoup) -> Tag | None:
    for t in soup.find_all("table"):
        headers = [th.get_text(" ", strip=True) for th in t.find_all("th")]
        if any("제목" in h for h in headers) and any(("작성일" in h or "등록일" in h) for h in headers):
            return t
    return None


def parse_board_table(
    html: str, *, page_url: str, board: str, board_group: str, collected_at: date
) -> list[NoticeItem]:
    soup = BeautifulSoup(html, "lxml")
    table = _find_board_table(soup)
    if table is None:
        return []
    thead = table.find("thead")
    header_cells = (thead or table).find_all("th")
    headers = [th.get_text(" ", strip=True) for th in header_cells]
    i_no = _header_index(headers, "번호")
    i_title = _header_index(headers, "제목")
    i_author = _header_index(headers, "작성자", "부서")
    i_date = _header_index(headers, "작성일", "등록일")
    i_status = _header_index(headers, "처리상태", "상태")

    body = table.find("tbody") or table
    items: list[NoticeItem] = []
    for tr in body.find_all("tr"):
        tds = tr.find_all("td")
        if not tds or i_title is None or i_title >= len(tds):
            continue

        def cell(i: int | None) -> str:
            return tds[i].get_text(" ", strip=True) if i is not None and i < len(tds) else ""

        a = tds[i_title].find("a", href=True)
        if a is None:
            continue
        title = clean_title(a.get_text(" ", strip=True))
        full = clean_title(a.get("title") or "")
        if len(full) > len(title):
            title = full
        no_text = cell(i_no)
        pinned = "b-top-box" in (tr.get("class") or []) or no_text in ("공지", "")
        items.append(
            NoticeItem(
                board=board,
                board_group=board_group,
                board_url=page_url,
                no=int(no_text) if no_text.isdigit() else None,
                title=title,
                author=cell(i_author),
                posted_at=parse_date(cell(i_date)),
                url=clean_article_url(a["href"], page_url),
                pinned=pinned,
                status=cell(i_status) or None,
                collected_at=collected_at,
            )
        )
    return items


def parse_board_cards(
    html: str, *, page_url: str, board: str, board_group: str, collected_at: date
) -> list[NoticeItem]:
    """카드형 목록: articleNo가 든 링크마다 제목·작성일·작성자를 읽습니다."""
    soup = BeautifulSoup(html, "lxml")
    items: list[NoticeItem] = []
    seen: set[str] = set()
    for a in soup.find_all("a", href=True):
        if "articleNo" not in a["href"]:
            continue
        url = clean_article_url(a["href"], page_url)
        if url in seen:
            continue
        parts = [p for p in a.get_text("\n", strip=True).split("\n") if p.strip()]
        if not parts:
            continue
        seen.add(url)
        text = " ".join(parts)
        author = ""
        m = re.search(r"작성자\s*:?\s*([^\s]+)", text)
        if m:
            author = m.group(1)
        items.append(
            NoticeItem(
                board=board,
                board_group=board_group,
                board_url=page_url,
                title=clean_title(parts[0]),
                author=author,
                posted_at=parse_date(text),
                url=url,
                collected_at=collected_at,
            )
        )
    return items


def has_board_table(html: str) -> bool:
    return _find_board_table(BeautifulSoup(html, "lxml")) is not None
