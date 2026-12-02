"""
동의대 홈페이지 저장 HTML 파서 (방법 1: 수동 저장 + 로컬 파싱)

사용법:
    python parse_pages.py

입력:
    saved_pages/<대분류>/<중분류>/*.html   브라우저로 저장한 페이지 (폴더 = 홈페이지 메뉴 단계)
        예) saved_pages/대학생활/학사정보/학사정보_학사일정.html
            → category "대학생활", subcategory "학사정보"
        폴더는 1단계만 써도 되고, 3단계 이상이면 나머지는 subcategory에 "/"로 이어 붙입니다.
    manifest.csv               (선택) file,url,category,saved_by,note
                               category에 "대학생활/학사정보"처럼 적으면 폴더 대신 그 값을 씁니다.
출력:
    output/pages.jsonl         페이지 1개 = 1줄(JSON)
    output/report.csv          품질 점검용 요약표

이 스크립트는 동의대 서버에 접속하지 않습니다. 이미 저장된 파일만 읽습니다.
"""

import csv
import hashlib
import json
import re
import unicodedata
from datetime import datetime
from pathlib import Path

from bs4 import BeautifulSoup

# ──────────────────────────────────────────────────────────────
# 설정: 4단계(F12)에서 확인한 본문 영역 선택자를 맨 앞에 추가하세요.
#   예) 공지 상세 본문이 <div class="board-view-content"> 라면 ".board-view-content"
# 위에서부터 차례로 시도하고, 하나도 맞지 않으면 "글자가 가장 많은 영역"을 자동으로 고릅니다.
# ──────────────────────────────────────────────────────────────
CONTENT_SELECTORS = [
    # ".여기에_확인한_클래스",
    "article",
    "main",
    "#content",
    "#contents",
    ".content",
    ".contents",
]

# 특정 페이지만 본문 영역을 따로 지정할 때 사용 (page_id = 파일명에서 .html 뺀 것).
# 여기 적은 선택자를 CONTENT_SELECTORS보다 먼저 시도합니다.
PAGE_SELECTORS = {
    "학생지원_중앙도서관": "#main_timeguide",  # 도서관 첫 화면: 운영시간 안내만 사용 (나머지는 도서관 챗봇 담당)
}

BASE_DIR = Path(__file__).resolve().parent
PAGES_DIR = BASE_DIR / "saved_pages"
MANIFEST = BASE_DIR / "manifest.csv"
OUT_DIR = BASE_DIR / "output"

NOISE_TAGS = ["script", "style", "noscript", "iframe", "nav", "header", "footer", "aside"]
SHORT_FORM_CHARS = 200  # 글자가 이보다 적은 <form>만 검색창으로 보고 지움 (페이지 전체를 form으로 감싼 사이트 대비)
NOISE_CLASS_HINTS = ["gnb", "lnb", "snb", "menu", "footer", "header", "skip", "breadcrumb", "quick", "banner", "sns"]
ATTACH_EXT = (".hwp", ".hwpx", ".pdf", ".doc", ".docx", ".xls", ".xlsx", ".ppt", ".pptx", ".zip", ".jpg", ".png")
ATTACH_HINTS = ("download", "filedown", "file_down", "attach", "fileid", "atchfile")

DATE_RE = re.compile(r"(20\d{2})[.\-/년]\s?(\d{1,2})[.\-/월]\s?(\d{1,2})")
PRIVACY_PATTERNS = {
    "phone": re.compile(r"01[016789]-?\d{3,4}-?\d{4}"),
    "email": re.compile(r"[\w.+-]+@[\w-]+\.[\w.]+"),
    "student_id": re.compile(r"(?<!\d)20\d{6}(?!\d)"),  # 학번 형태(8자리) 추정. 학교 형식에 맞게 수정
}


def load_manifest():
    """manifest.csv가 있으면 파일명 → 행(dict)으로 읽어 둡니다."""
    if not MANIFEST.exists():
        return {}
    with MANIFEST.open(encoding="utf-8-sig", newline="") as f:
        return {nfc(row["file"].strip()): row for row in csv.DictReader(f) if row.get("file")}


def nfc(s):
    """맥은 한글 파일명을 자모 분리형(NFD)으로 저장하기도 해서, 비교 전에 완성형(NFC)으로 맞춥니다."""
    return unicodedata.normalize("NFC", s)


def read_html(path):
    raw = path.read_bytes()
    for enc in ("utf-8", "cp949", "euc-kr"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="ignore")


def find_saved_url(html, soup):
    """저장 파일 안에 남아 있는 원래 URL을 찾습니다 (manifest가 없을 때 대비)."""
    m = re.search(r"saved from url=\(\d+\)(\S+?)\s*-->", html)  # Chrome '완전한 웹페이지'
    if m:
        return m.group(1)
    m = re.search(r"url:\s*(https?://\S+)", html[:3000])  # SingleFile 머리말
    if m:
        return m.group(1)
    for sel, attr in (('link[rel="canonical"]', "href"), ('meta[property="og:url"]', "content")):
        tag = soup.select_one(sel)
        if tag and tag.get(attr):
            return tag[attr]
    return ""


def strip_noise(soup):
    for tag in soup(NOISE_TAGS):
        tag.decompose()
    for form in soup.find_all("form"):
        if form.attrs is not None and len(form.get_text(strip=True)) < SHORT_FORM_CHARS:
            form.decompose()
    for tag in soup.find_all(True):
        if tag.attrs is None:  # 이미 제거된 태그의 자식
            continue
        names = " ".join(tag.get("class", [])) + " " + (tag.get("id") or "")
        if any(h in names.lower() for h in NOISE_CLASS_HINTS):
            tag.decompose()


def pick_content(soup, page_id=""):
    """본문 영역을 고릅니다. 반환: (태그, 사용한 방법)"""
    if page_id in PAGE_SELECTORS:
        node = soup.select_one(PAGE_SELECTORS[page_id])
        if node:
            return node, PAGE_SELECTORS[page_id]
    for sel in CONTENT_SELECTORS:
        node = soup.select_one(sel)
        if node and len(node.get_text(strip=True)) > 30:
            return node, sel
    best, best_score = soup.body or soup, 0
    for node in soup.find_all(["div", "section", "article", "td"]):
        text_len = len(node.get_text(strip=True))
        link_len = sum(len(a.get_text(strip=True)) for a in node.find_all("a"))
        score = text_len - 2 * link_len  # 링크만 많은 메뉴 영역은 점수를 깎음
        if score > best_score:
            best, best_score = node, score
    return best, "auto"


def table_to_rows(table):
    return [
        [c.get_text(" ", strip=True) for c in tr.find_all(["th", "td"])]
        for tr in table.find_all("tr")
    ]


def find_date(text):
    m = DATE_RE.search(text)
    if not m:
        return ""
    y, mo, d = (int(x) for x in m.groups())
    try:
        return datetime(y, mo, d).strftime("%Y-%m-%d")
    except ValueError:
        return ""


def find_attachments(node):
    found, by_href = [], {}
    for a in node.find_all("a", href=True):
        href, text = a["href"], a.get_text(" ", strip=True)
        is_file = (
            href.lower().split("?")[0].endswith(ATTACH_EXT)
            or any(h in href.lower() for h in ATTACH_HINTS)
            or text.lower().endswith(ATTACH_EXT)
        )
        if not is_file:
            continue
        # 링크 글자가 "다운로드"·"지침"뿐인 경우가 많아, 같은 표 행/목록 항목의 글자를 함께 남김
        # (가장 가까운 상위 태그 중 링크 글자보다 설명이 더 붙어 있는 곳, 최대 4단계 위까지)
        context, par = "", a.parent
        for _ in range(4):
            if par is None:
                break
            t = par.get_text(" ", strip=True)
            if len(t) > len(text) + 3:
                context = t[:120]
                break
            par = par.parent
        if href in by_href:  # 같은 파일을 여러 곳에서 링크하면 하나로 합치고 설명은 이어 붙임
            item = by_href[href]
            if context and context not in item["context"]:
                item["context"] += " / " + context
            continue
        by_href[href] = {"name": text, "href": href, "context": context}
        found.append(by_href[href])
    return found


def privacy_flags(text):
    return {k: len(p.findall(text)) for k, p in PRIVACY_PATTERNS.items() if p.search(text)}


def category_path_of(path, meta):
    """카테고리 단계 목록. manifest의 category("대분류/중분류")가 있으면 우선, 없으면 폴더 경로."""
    if meta.get("category", "").strip():
        return [nfc(c.strip()) for c in meta["category"].split("/") if c.strip()]
    return [nfc(p) for p in path.relative_to(PAGES_DIR).parts[:-1]]


def parse_page(path, manifest):
    html = read_html(path)
    soup = BeautifulSoup(html, "lxml")
    meta = manifest.get(nfc(path.name), {})

    title = soup.title.get_text(strip=True) if soup.title else ""
    url = meta.get("url") or find_saved_url(html, soup)

    strip_noise(soup)
    content, method = pick_content(soup, nfc(path.stem))

    # 제목·날짜·첨부는 본문 영역 밖(위쪽 정보줄, 아래쪽 첨부칸)에 있는 경우가 많아 페이지 전체에서 찾음
    page_text = soup.get_text("\n", strip=True)
    attachments = find_attachments(soup)
    headings = [h.get_text(" ", strip=True) for h in soup.find_all(["h1", "h2", "h3", "h4"])]
    published_at = find_date(content.get_text(" ", strip=True)[:500]) or find_date(page_text[:2000])
    tables = []
    for t in content.find_all("table"):
        rows = table_to_rows(t)
        tables.append(rows)
        # 본문 텍스트에서는 표를 "칸 | 칸" 줄로 바꿔서, 셀이 한 줄씩 흩어지지 않게 함
        t.replace_with("\n" + "\n".join(" | ".join(r) for r in rows if r) + "\n")
    body_text = re.sub(r"\n{3,}", "\n\n", content.get_text("\n", strip=True))

    category_path = category_path_of(path, meta)

    return {
        "page_id": nfc(path.stem),
        "file": nfc(str(path.relative_to(BASE_DIR))),
        "url": url,
        "category": category_path[0] if category_path else "",
        "subcategory": "/".join(category_path[1:]),
        "category_path": category_path,
        # 동의대 <title>은 "학사일정 | 학사정보 | 대학생활 | 동의대학교 대표" 형식이라 첫 칸이 페이지 제목.
        # 본문 첫 h 태그는 대분류명("대학생활")이나 슬로건·"검색창"인 경우가 많아 <title>을 우선합니다.
        "title": title.split("|")[0].strip() if "|" in title else (title or (headings[0] if headings else "")),
        "html_title": title,
        "published_at": published_at,
        "headings": headings,
        "body_text": body_text,
        "tables": tables,
        "attachments": attachments,
        "privacy_flags": privacy_flags(body_text),
        "content_method": method,
        "content_hash": hashlib.sha256(body_text.encode("utf-8")).hexdigest()[:16],
        "saved_by": meta.get("saved_by", ""),
        "note": meta.get("note", ""),
        "parsed_at": datetime.now().isoformat(timespec="seconds"),
    }


def main():
    OUT_DIR.mkdir(exist_ok=True)
    manifest = load_manifest()
    files = sorted(
        p for p in PAGES_DIR.rglob("*")
        if p.suffix.lower() in (".html", ".htm")
        and not any(part.endswith("_files") for part in p.relative_to(PAGES_DIR).parts[:-1])  # Chrome '완전한 웹페이지'의 부속 폴더 제외
    )
    if not files:
        print(f"저장된 HTML이 없습니다: {PAGES_DIR}")
        return

    # page_id(파일명)가 겹치면 첨부 폴더 연결이 꼬이므로 미리 알려 줌
    stems = {}
    for p in files:
        stems.setdefault(nfc(p.stem), []).append(str(p.relative_to(PAGES_DIR)))
    dup_stems = {k: v for k, v in stems.items() if len(v) > 1}

    seen_hash, report = {}, []
    with (OUT_DIR / "pages.jsonl").open("w", encoding="utf-8") as out:
        for path in files:
            try:
                page = parse_page(path, manifest)
            except Exception as e:  # 한 파일이 깨져도 나머지는 계속
                report.append({"file": nfc(path.name), "warning": f"파싱 실패: {e}"})
                continue

            warnings = []
            if page["page_id"] in dup_stems:
                warnings.append("파일명 겹침(다른 폴더에 같은 이름: 이름 바꾸기)")
            if len(page["body_text"]) < 100:
                warnings.append("본문이 너무 짧음(선택자 확인)")
            if not page["url"]:
                warnings.append("URL 없음(manifest에 추가)")
            if page["content_method"] == "auto":
                warnings.append("본문 자동 추정")
            if page["privacy_flags"]:
                warnings.append("개인정보 의심: " + ", ".join(f"{k} {v}건" for k, v in page["privacy_flags"].items()))
            if page["content_hash"] in seen_hash:
                warnings.append(f"중복({seen_hash[page['content_hash']]}와 같은 내용)")
                report.append({"file": nfc(path.name), "title": page["title"], "warning": " / ".join(warnings)})
                continue
            seen_hash[page["content_hash"]] = nfc(path.name)

            out.write(json.dumps(page, ensure_ascii=False) + "\n")
            report.append({
                "file": nfc(path.name),
                "title": page["title"],
                "category": page["category"],
                "subcategory": page["subcategory"],
                "published_at": page["published_at"],
                "body_chars": len(page["body_text"]),
                "tables": len(page["tables"]),
                "attachments": len(page["attachments"]),
                "warning": " / ".join(warnings),
            })

    fields = ["file", "title", "category", "subcategory", "published_at", "body_chars", "tables", "attachments", "warning"]
    with (OUT_DIR / "report.csv").open("w", encoding="utf-8-sig", newline="") as f:
        w = csv.DictWriter(f, fieldnames=fields)
        w.writeheader()
        w.writerows(report)

    ok = sum(1 for r in report if "중복" not in r.get("warning", "") and "파싱 실패" not in r.get("warning", ""))
    flagged = sum(1 for r in report if r.get("warning"))
    print(f"완료: {len(files)}개 파일 중 {ok}개 저장 → output/pages.jsonl")
    print(f"경고가 있는 파일 {flagged}개 → output/report.csv 에서 확인하세요")


if __name__ == "__main__":
    main()
