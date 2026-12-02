import json
import re
from unittest import TestCase, skipUnless

import build_campus_data as builder

DATA = json.loads(builder.DEFAULT_OUT.read_text(encoding="utf-8"))
SOURCE = builder.DEFAULT_SOURCE


class GeneratedDataTests(TestCase):
    def test_every_board_lists_dated_notices_with_detail_links(self):
        self.assertEqual([board["board"] for board in DATA["notices"]], builder.NOTICE_ORDER)
        for board in DATA["notices"]:
            with self.subTest(board=board["board"]):
                self.assertGreaterEqual(len(board["items"]), 5)
                for item in board["items"]:
                    self.assertTrue(item["title"])
                    self.assertRegex(item["date"], r"^\d{4}-\d{2}-\d{2}$")
                    self.assertRegex(item["url"], re.escape(board["url"]) + r"\?mode=view&articleNo=\d+$")

    def test_calendar_dates_follow_the_2026_academic_year(self):
        events = DATA["schedule"]["events"]
        self.assertIn({"start": "2026-12-15", "end": "2026-12-21", "title": "기말시험", "term": "2026년 2학기"}, events)
        self.assertIn(
            {"start": "2026-12-28", "end": "2027-01-18", "title": "동계계절수업", "term": "2026년 2학기"}, events
        )
        self.assertIn(
            {"start": "2027-02-12", "end": "2027-02-12", "title": "2026학년도 전기 학위 수여식", "term": "2026년 2학기"},
            events,
        )
        for event in events:
            self.assertLessEqual(event["start"], event["end"])
            self.assertTrue("2026-03-01" <= event["start"] <= "2027-02-28", event)

    def test_pages_have_sources_and_no_personal_contacts(self):
        self.assertEqual(len(DATA["pages"]), 27)
        text = json.dumps(DATA["pages"], ensure_ascii=False)
        self.assertNotRegex(text, r"[\w.+-]+@[\w-]+\.[\w.]+")
        self.assertNotRegex(text, r"01[016789]-?\d{3,4}-?\d{4}")
        self.assertIn("051-890-1043", text)  # department numbers stay
        for page in DATA["pages"]:
            self.assertEqual(len(page["path"]), 3)
            self.assertTrue(page["url"].startswith("https://"))
            self.assertTrue(page["chunks"])


class ParsingTests(TestCase):
    def test_schedule_lines_ranges_and_year_rollover(self):
        body = """1월
6 ~ 9일 | 달력 칸은 무시
학기별 학사일정
2026년 2학기
9월 1일 | 학기개시일,개강일
9월 3 ~ 7일 | 수강정정
10월 27일 ~ 11월 2일 | 중간시험(9주차)
12월 28일 ~ 1월 18일 | 동계계절수업
2월 12일 | 학위 수여식
최종수정일
3월 1일 | 목록 밖"""
        self.assertEqual(
            [(e["start"], e["end"], e["title"]) for e in builder.parse_schedule(body)],
            [
                ("2026-09-01", "2026-09-01", "학기개시일, 개강일"),
                ("2026-09-03", "2026-09-07", "수강정정"),
                ("2026-10-27", "2026-11-02", "중간시험(9주차)"),
                ("2026-12-28", "2027-01-18", "동계계절수업"),
                ("2027-02-12", "2027-02-12", "학위 수여식"),
            ],
        )
        with self.assertRaises(ValueError):
            builder.parse_schedule("학사일정 없음")

    def test_notice_rows_keep_pinned_flag_and_canonical_link(self):
        html = """<table>
          <tr><th>번호</th><th>제목</th></tr>
          <tr><td class="notice"><span>공지</span></td>
              <td class="subject"><a href="https://x.kr/b.do?mode=view&amp;articleNo=7&amp;article.offset=0">
                고정 안내 <img alt="새글"></a></td>
              <td class="name">학생지원팀</td><td class="data">2026-08-27</td></tr>
          <tr><td class="num">12</td>
              <td class="subject"><a href="https://x.kr/b.do?mode=view&amp;articleNo=9">문의 010-1234-5678</a></td>
              <td class="name">장학지원팀</td><td class="data">2026-11-24</td></tr>
        </table>"""
        patterns = {"phone": re.compile(r"01[016789]-?\d{3,4}-?\d{4}")}
        self.assertEqual(
            builder.parse_notices(html, "https://x.kr/b.do", patterns),
            [
                {
                    "title": "고정 안내",
                    "date": "2026-08-27",
                    "dept": "학생지원팀",
                    "url": "https://x.kr/b.do?mode=view&articleNo=7",
                    "pinned": True,
                },
                {
                    "title": "문의 [phone 비공개]",
                    "date": "2026-11-24",
                    "dept": "장학지원팀",
                    "url": "https://x.kr/b.do?mode=view&articleNo=9",
                    "pinned": False,
                },
            ],
        )

    def test_short_cells_are_joined_into_readable_lines(self):
        text = "위치\n: 수덕전(8번건물) 1층\n운영시간\n조식(천원의 아침밥) - 08:30 ~ 10:00\n비고\n주말 휴무"
        self.assertEqual(
            builder.display_lines(text),
            ["위치: 수덕전(8번건물) 1층 · 운영시간", "조식(천원의 아침밥) - 08:30 ~ 10:00", "비고 · 주말 휴무"],
        )

    def test_chunks_start_at_headings_and_stay_small(self):
        body = "학생 식당\n수덕전 식당\n교직원 식당\n" + "\n".join(["가" * 40] * 20)
        chunks = builder.chunk_page(body, ["학생 식당", "교직원 식당"])
        self.assertEqual(chunks[0], {"heading": "학생 식당", "text": "수덕전 식당"})
        self.assertTrue(all(c["heading"] == "교직원 식당" for c in chunks[1:]))
        self.assertTrue(all(len(c["text"]) <= builder.CHUNK_CHARS + 41 for c in chunks))


@skipUnless((SOURCE / "parse_pages.py").exists(), "team saved_pages not present")
class RebuildTests(TestCase):
    def test_committed_json_matches_a_fresh_build(self):
        fresh = builder.build(SOURCE)
        committed = json.loads(json.dumps(DATA))
        fresh["meta"]["built_at"] = committed["meta"]["built_at"] = None
        self.assertEqual(fresh, committed)
