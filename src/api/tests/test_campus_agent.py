import json
from datetime import date
from unittest import IsolatedAsyncioTestCase, TestCase
from unittest.mock import patch

from fastapi import FastAPI
from fastapi.testclient import TestClient

import campus_agent
import serve
from campus_agent import InMemoryHistoryStore, answer, build_router, route
from campus_demo import DEMO

TODAY = date(2026, 12, 2)
SCHEDULE_URL = "https://www.deu.ac.kr/www/scheduleList.do"

# Every suggested question on the home screen must find a source in the collected data.
# Keyed by question; the value is (expected source URL prefix, text the answer must contain).
SUGGESTED = {
    "오늘 학식 뭐야?": ("https://dorm.deu.ac.kr/", "효민생활관 점심"),
    "기말시험 언제야?": (SCHEDULE_URL, "12월 15일(화) ~ 12월 21일(월) 기말시험"),
    "울산 통학버스 몇 시에 출발해?": ("https://www.deu.ac.kr/www/deu-sbus.do", "울산방면 · 등교시 · 07:00"),
    "장학금 공지 보여줘": ("https://www.deu.ac.kr/www/deu-scholarship.do?mode=view", "장학 게시판의 최근 공지"),
    "휴학 신청 방법 알려줘": ("https://www.deu.ac.kr/www/leave-of-absence.do", "휴학신청"),
    "오늘 학식 메뉴가 뭐야?": ("https://dorm.deu.ac.kr/", "효민생활관 점심"),
    "이번 주 학사일정 알려줘": (SCHEDULE_URL, "12월 8일(화) 지정보강일"),
    "수덕전 식당 몇 시까지 해?": ("https://www.deu.ac.kr/www/deu-dining-hall.do", "08:30 ~ 10:00"),
    "도서관 몇 시까지 해?": ("https://lib.deu.ac.kr/", "09:00 ~ 20:00"),
    "동아리 종류가 뭐가 있어?": ("https://www.deu.ac.kr/www/deu-club.do", "42개의 동아리"),
}


def ask(question, today=TODAY):
    with patch("campus_demo.today_lunch", side_effect=OSError):
        return answer(question, today)


class AnswerTests(TestCase):
    def test_suggested_questions_find_their_sources(self):
        shown = [s.get("question", s["label"]) for s in DEMO["suggestions"]] + DEMO["frequentQuestions"]
        self.assertEqual(sorted(shown), sorted(SUGGESTED))
        for question, (url, phrase) in SUGGESTED.items():
            with self.subTest(question=question):
                text, sources = ask(question)
                self.assertIn(phrase, text)
                self.assertTrue(sources[0]["url"].startswith(url), sources[0])
                self.assertIn("[1]", text)

    def test_sources_are_numbered_in_order_with_a_date(self):
        _, sources = ask("장학금 공지 보여줘")
        self.assertEqual([s["ref"] for s in sources], [1, 2, 3, 4, 5])
        self.assertTrue(all(s["as_of"] and s["title"].startswith("장학 공지") for s in sources))

    def test_unknown_topics_are_not_guessed(self):
        for question in ("화성 날씨 어때?", "비트코인 시세 알려줘"):
            with self.subTest(question=question):
                text, sources = ask(question)
                self.assertIn("찾지 못했어요", text)
                self.assertEqual(sources, [{"ref": 1, "title": "동의대학교 홈페이지", "url": "https://www.deu.ac.kr", "as_of": None}])

    def test_calendar_periods_and_past_events(self):
        text, _ = ask("다음 주 학사일정")
        self.assertIn("다음 주(12월 7일(월) ~ 12월 13일(일)) 학사일정이에요.", text)
        self.assertIn("12월 12일(토) 지정보강일", text)
        text, _ = ask("이번 주 학사일정 알려줘")
        self.assertIn("등록된 학사일정이 없어요", text)
        text, _ = ask("졸업식 언제야?")
        self.assertIn("2027년 2월 12일(금) 2026학년도 전기 학위 수여식", text)
        text, _ = ask("계절학기 언제야?", today=date(2027, 1, 5))
        self.assertIn("2026년 12월 28일(월) ~ 1월 18일(월) 동계계절수업 (진행 중)", text)
        text, _ = ask("수강정정 언제야?", today=date(2027, 3, 1))
        self.assertIn("이미 지난 일정", text)

    def test_notice_questions_filter_titles_by_keyword(self):
        text, sources = ask("국가근로장학금 공지")
        self.assertIn("‘국가근로장학금’ 관련 공지예요.", text)
        self.assertIn("국가근로장학금", sources[0]["title"])
        text, _ = ask("기숙사 신청 언제야?")
        self.assertIn("관생 통합모집", text)

    def test_routing(self):
        self.assertIs(route("오늘 점심 뭐야?"), campus_agent.LUNCH)
        self.assertIs(route("채용 공지 있어?"), campus_agent.NOTICES)
        self.assertIs(route("중간고사 언제야?"), campus_agent.SCHEDULE)
        self.assertIs(route("이번 달 일정"), campus_agent.SCHEDULE)
        self.assertIs(route("도서관 일정"), campus_agent.PAGES)
        self.assertIs(route("와이파이 어떻게 써?"), campus_agent.PAGES)


def events_of(response):
    events = []
    for block in response.text.strip().split("\n\n"):
        name, data = block.split("\n")
        events.append((name.removeprefix("event: "), json.loads(data.removeprefix("data: "))))
    return events


class ChatApiTests(TestCase):
    def setUp(self):
        self.store = InMemoryHistoryStore()
        app = FastAPI()
        app.include_router(build_router(self.store, today=lambda: TODAY, token_delay=0), prefix="/api/chat")
        self.client = TestClient(app)
        self.addCleanup(self.client.close)

    def test_stream_follows_the_sdd_event_order(self):
        response = self.client.post("/api/chat/stream", json={"session_id": "s1", "message": "  기말시험 언제야? "})
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.headers["content-type"].startswith("text/event-stream"))
        events = events_of(response)
        names = [name for name, _ in events]
        self.assertEqual(names[:3], ["meta", "status", "status"])
        self.assertEqual(names[-2:], ["sources", "done"])
        self.assertEqual(set(names[3:-2]), {"token"})
        meta, done = events[0][1], events[-1][1]
        self.assertEqual(meta["session_id"], "s1")
        self.assertTrue(meta["request_id"].startswith("req_"))
        self.assertEqual(events[1][1], {"stage": "searching", "label": "학사일정 확인 중"})
        self.assertEqual("".join(data["text"] for name, data in events if name == "token"), done["answer"])
        self.assertEqual(done["finish_reason"], "stop")
        self.assertEqual(events[-2][1]["items"][0]["url"], SCHEDULE_URL)

    def test_history_keeps_both_turns(self):
        self.client.post("/api/chat/stream", json={"session_id": "s2", "message": "기말시험 언제야?"})
        self.client.post("/api/chat", json={"session_id": "s2", "message": "채용 공지"})
        turns = self.store.sessions["s2"]
        self.assertEqual([t.role for t in turns], ["user", "assistant", "user", "assistant"])
        self.assertEqual(turns[0].content, "기말시험 언제야?")
        self.assertIn("기말시험", turns[1].content)

    def test_invalid_input_is_rejected_before_streaming(self):
        for body in (
            {"session_id": "s", "message": "   "},
            {"session_id": "s", "message": "가" * 1001},
            {"message": "질문"},
            {"session_id": "s"},
        ):
            with self.subTest(body=body):
                for path in ("/api/chat/stream", "/api/chat"):
                    response = self.client.post(path, json=body)
                    self.assertEqual(response.status_code, 400)
                    self.assertEqual(response.json()["code"], "INVALID_INPUT")
        response = self.client.post("/api/chat/stream", content="not json", headers={"Content-Type": "application/json"})
        self.assertEqual(response.status_code, 400)
        response = self.client.post("/api/chat", json={"session_id": "s", "message": "가" * 1000})
        self.assertEqual(response.status_code, 200)

    def test_single_response_and_health(self):
        result = self.client.post("/api/chat", json={"session_id": "s3", "message": "도서관 몇 시까지 해?"}).json()
        self.assertEqual(set(result), {"request_id", "answer", "sources", "usage", "latency_ms"})
        self.assertIn("09:00 ~ 20:00", result["answer"])
        self.assertEqual(result["sources"][0]["ref"], 1)
        health = self.client.get("/api/chat/health").json()
        self.assertEqual(health["index_version"], campus_agent.DATA["meta"]["source_commit"])

    def test_agent_failure_becomes_an_error_event(self):
        broken = campus_agent.Tool("검색 중", (lambda question, today: 1 / 0,))
        with patch("campus_agent.route", return_value=broken), self.assertLogs("campus_agent", "ERROR"):
            events = events_of(self.client.post("/api/chat/stream", json={"session_id": "s4", "message": "질문"}))
            failed = self.client.post("/api/chat", json={"session_id": "s4", "message": "질문"})
        self.assertEqual(events[-1], ("error", {"code": "INTERNAL", "message": campus_agent.ERROR_MESSAGE}))
        self.assertNotIn("done", [name for name, _ in events])
        self.assertEqual(failed.status_code, 500)
        self.assertEqual(self.store.sessions["s4"][1].content, "")

    def test_serve_mounts_the_chat_router(self):
        with TestClient(serve.app) as client:
            self.assertEqual(client.get("/api/chat/health").status_code, 200)


class CancelTests(IsolatedAsyncioTestCase):
    async def test_stopped_stream_saves_the_partial_answer_as_cancelled(self):
        store = InMemoryHistoryStore()
        saved = []
        original = store.append

        async def append(session_id, turns, meta):
            saved.append(meta)
            await original(session_id, turns, meta)

        store.append = append
        router = build_router(store, today=lambda: TODAY, token_delay=0)
        endpoint = next(r.endpoint for r in router.routes if r.path == "/stream")

        class FakeRequest:
            async def body(self):
                return json.dumps({"session_id": "s5", "message": "장학금 공지 보여줘"}).encode()

        response = await endpoint(FakeRequest())
        chunks = response.body_iterator
        received = [await anext(chunks) for _ in range(6)]  # meta, 2 status, 3 tokens
        await chunks.aclose()

        self.assertTrue(received[-1].startswith("event: token"))
        self.assertEqual(saved[0]["finish_reason"], "cancelled")
        partial = store.sessions["s5"][1].content
        self.assertEqual(len(partial), 3 * campus_agent.TOKEN_CHARS)
