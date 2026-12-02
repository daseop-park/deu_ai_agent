from datetime import date

from deu_agent.ingest.boards import clean_article_url, parse_board_cards, parse_board_table
from deu_agent.ingest.calendar import parse_calendar
from deu_agent.ingest.chunking import split_into_chunks
from deu_agent.ingest.pipeline import find_updated_at, small_name
from deu_agent.privacy import mask_pii

C = date(2026, 11, 26)
URL = "https://www.deu.ac.kr/www/scheduleList.do"

# ── 학사일정 ────────────────────────────────────────────────

CALENDAR_ONLY = """2026년
2025년
2027년
3월
일 | 월 | 화 | 수 | 목 | 금 | 토
1 | 2 | 3 | 4 | 5 | 6 | 7
8 | 9 | 10 | 11 | 12 | 13 | 14
1일 | 학기개시일,삼일절
5 ~ 9일 | 수강정정
6월
일 | 월 | 화 | 수 | 목 | 금 | 토
 | 1 | 2 | 3 | 4 | 5 | 6
24일 ~ 7월 14일 | 하계계절수업
12월
일 | 월 | 화 | 수 | 목 | 금 | 토
 |  | 1 | 2 | 3 | 4 | 5
28일 ~ 1월 18일 | 동계계절수업
2027년 1월
일 | 월 | 화 | 수 | 목 | 금 | 토
 |  |  |  |  | 1 | 2
12월28일 ~ 18일 | 동계계절수업
1일 | 신정
"""

WITH_SEMESTER = CALENDAR_ONLY + """학기별 학사일정
2026년 1학기
3월 1일 | 학기개시일,삼일절
3월 5 ~ 9일 | 수강정정
6월 24일 ~ 7월 14일 | 하계계절수업
2026년 2학기
12월 15 ~ 21일 | 기말시험
12월 28일 ~ 1월 18일 | 동계계절수업
1월 1일 | 신정
2월 12일 | 2026학년도 전기 학위 수여식
최종수정일
2025.02.26
"""


def _by_title(events):
    return {e.title: (e.start, e.end) for e in events}


def test_calendar_month_blocks_infer_year_from_grid():
    events = parse_calendar(CALENDAR_ONLY, source_url=URL, collected_at=C)
    got = _by_title(events)
    assert got["학기개시일,삼일절"] == (date(2026, 3, 1), date(2026, 3, 1))  # 2026-03-01은 일요일
    assert got["수강정정"] == (date(2026, 3, 5), date(2026, 3, 9))
    assert got["하계계절수업"] == (date(2026, 6, 24), date(2026, 7, 14))
    assert got["동계계절수업"] == (date(2026, 12, 28), date(2027, 1, 18))
    assert got["신정"] == (date(2027, 1, 1), date(2027, 1, 1))  # "2027년 1월" 명시 연도
    assert all(e.academic_year == 2026 for e in events)


def test_calendar_prefers_semester_section():
    events = parse_calendar(WITH_SEMESTER, source_url=URL, collected_at=C)
    got = _by_title(events)
    assert got["기말시험"] == (date(2026, 12, 15), date(2026, 12, 21))
    assert got["2026학년도 전기 학위 수여식"] == (date(2027, 2, 12), date(2027, 2, 12))
    assert got["동계계절수업"] == (date(2026, 12, 28), date(2027, 1, 18))
    assert "12월28일 ~ 18일" not in " ".join(got)


def test_calendar_explicit_year_override():
    events = parse_calendar(WITH_SEMESTER, source_url=URL, collected_at=C, year=2027)
    assert _by_title(events)["기말시험"][0] == date(2027, 12, 15)


# ── 게시판 ──────────────────────────────────────────────────

TABLE_HTML = """
<table><thead><tr><th>번호</th><th>제목</th><th>작성자</th><th>작성일</th><th>첨부파일</th><th>조회수</th></tr></thead>
<tbody>
<tr class="b-top-box"><td>공지</td><td><a href="?mode=view&articleNo=10&article.offset=0&articleLimit=10" title="국가장학금 지원 구간 체계 개편 안내(2027년 1학기부터)">국가장학금 지원 구간 체계 개편 안내(2027년 ...</a></td><td>장학지원팀</td><td>2026-08-27</td><td></td><td>70671</td></tr>
<tr><td>1663</td><td><a href="?mode=view&articleNo=11&article.offset=0&articleLimit=10">청년창업농장학금 신청 안내 <span class="blind">자세히 보기</span></a></td><td>장학지원팀</td><td>2026-11-24</td><td></td><td>80</td></tr>
</tbody></table>
"""


def test_board_table_extracts_clean_urls_and_pinned():
    rows = parse_board_table(
        TABLE_HTML, page_url="https://www.deu.ac.kr/www/deu-scholarship.do", board="장학", board_group="공지사항", collected_at=C
    )
    assert len(rows) == 2
    pinned, normal = rows
    assert pinned.pinned and pinned.no is None
    assert pinned.title == "국가장학금 지원 구간 체계 개편 안내(2027년 1학기부터)"  # title 속성의 전체 제목
    assert normal.title == "청년창업농장학금 신청 안내"  # 숨은 "자세히 보기" 제거
    assert normal.no == 1663 and normal.posted_at == date(2026, 11, 24) and normal.author == "장학지원팀"
    assert normal.url == "https://www.deu.ac.kr/www/deu-scholarship.do?mode=view&articleNo=11"


def test_board_cards():
    html = """<ul>
    <li><a href="https://www.deu.ac.kr/www/deu-today.do?mode=view&articleNo=5&article.offset=0">
      <strong>회계학과, 경진대회 최우수상 수상</strong><span>작성일자:</span><span>2026-11-20</span>
      <span>작성자:</span><span>대외협력팀</span></a></li>
    <li><a href="https://www.deu.ac.kr/www/deu-today.do?mode=view&articleNo=5">중복 링크</a></li>
    </ul>"""
    items = parse_board_cards(html, page_url="https://www.deu.ac.kr/www/deu-today.do", board="동의TODAY", board_group="동의소식", collected_at=C)
    assert len(items) == 1
    assert items[0].title == "회계학과, 경진대회 최우수상 수상"
    assert items[0].posted_at == date(2026, 11, 20) and items[0].author == "대외협력팀"


def test_clean_article_url_keeps_only_identity_params():
    url = clean_article_url("/www/deu-notice.do?articleLimit=10&mode=view&articleNo=7&article.offset=20", "https://www.deu.ac.kr/x")
    assert url == "https://www.deu.ac.kr/www/deu-notice.do?mode=view&articleNo=7"


# ── 청킹 ────────────────────────────────────────────────────


def test_chunking_repeats_table_header_and_respects_size():
    rows = "\n".join(f"시설{i} | {i * 10} | 안전관리팀 | 지침" for i in range(40))
    text = "시설물 현황\n시설물 | 수용인원 | 관리부서 | 사용지침\n" + rows + "\n끝"
    chunks = split_into_chunks(text, size=300, overlap=60)
    assert len(chunks) > 2
    for c in chunks[1:]:
        if "시설3" in c or "시설2" in c:
            # 끊긴 표의 다음 청크는 표 제목 + 머리 행으로 시작
            assert c.splitlines()[:2] == ["시설물 현황", "시설물 | 수용인원 | 관리부서 | 사용지침"]
    assert all(len(c) <= 300 + 100 for c in chunks)


def test_chunking_keeps_section_title_for_split_table():
    rows = "\n".join(f"절차{i} | 설명 {'가' * 40}" for i in range(12))
    text = "일반시설물 안내 문단입니다.\n효민축구장\n구분 | 비고\n" + rows
    chunks = split_into_chunks(text, size=250, overlap=0)
    later = [c for c in chunks[1:] if "절차11" in c][0]
    assert later.splitlines()[:2] == ["효민축구장", "구분 | 비고"]


def test_chunking_joins_colon_lines_and_splits_long_paragraph():
    chunks = split_into_chunks("위치\n: 수덕전 1층\n" + "가나다라마바사. " * 200, size=200, overlap=0)
    assert chunks[0].startswith("위치 : 수덕전 1층")
    assert all(len(c) <= 220 for c in chunks)


# ── 기타 ────────────────────────────────────────────────────


def test_privacy_masks_personal_but_keeps_official():
    text = "담당 010-1234-5678, 문의 15621@deu.ac.kr, 개인 someone@gmail.com, 학번 20231234, 예시 20260000_김동의.hwp, 대표 051-890-1043"
    masked, counts = mask_pii(text)
    assert "010-1234-5678" not in masked and "someone@" not in masked and "20231234" not in masked
    assert "15621@deu.ac.kr" in masked and "20260000" in masked and "051-890-1043" in masked
    assert counts == {"phone": 1, "email": 1, "student_id": 1}


def test_embedding_batches_respect_token_limit():
    from langchain_core.documents import Document
    from langchain_core.embeddings import DeterministicFakeEmbedding
    from langchain_core.vectorstores import InMemoryVectorStore

    from deu_agent.ingest.pipeline import embed_documents_throttled, token_batches

    docs = [Document(id=str(i), page_content="가" * 300) for i in range(10)]
    batches = token_batches(docs, 1000)  # 글자 수 기준: 300×3 = 900 ≤ 1000
    assert [len(b) for b in batches] == [3, 3, 3, 1]

    waits: list[float] = []
    store = InMemoryVectorStore(DeterministicFakeEmbedding(size=8))
    embed_documents_throttled(store, docs, tokens_per_minute=1000, sleep=waits.append)
    assert len(store.store) == 10
    assert waits and all(50 < w <= 61 for w in waits)  # 묶음 사이마다 약 1분 대기


def test_small_name_and_updated_at():
    assert small_name("편의_복지_교내식당", "편의_복지") == "교내식당"
    assert small_name("학사정보_학적변동", "학사정보") == "학적변동"
    assert find_updated_at("...\n최종수정일\n2026.03.04") == date(2026, 3, 4)
