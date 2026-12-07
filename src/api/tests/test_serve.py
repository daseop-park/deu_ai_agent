import os
import runpy
import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from unittest import TestCase
from unittest.mock import patch

from fastapi.testclient import TestClient

from campus_api import create_app
from campus_demo import demo_answer, lunch_for


class StandaloneTests(TestCase):
    def test_missing_wheel_cannot_start_the_production_api_as_a_demo(self):
        with patch.dict(sys.modules, {"deu_agent": None}), self.assertRaises(ModuleNotFoundError):
            runpy.run_module("serve")


class LunchLookupTests(TestCase):
    def test_reads_requested_day_and_lunch_column(self):
        week = [
            {
                "fo_date2": "2026-11-24",
                "fo_menu_lun2": "화요일메뉴",
                "fo_date3": "2026-11-25",
                "fo_menu_lun3": "점심메뉴/반찬",
                "fo_menu_eve3": "저녁메뉴",
            }
        ]
        self.assertEqual(
            lunch_for(week, "2026-11-25"),
            {"date": "2026-11-25", "menu": "점심메뉴 · 반찬"},
        )
        self.assertIsNone(lunch_for(week, "2026-11-26"))

    def test_missing_menu_stays_unavailable(self):
        for week in ([], [{"fo_date3": "2026-11-25", "fo_menu_lun3": "  "}]):
            with self.subTest(week=week):
                self.assertIsNone(lunch_for(week, "2026-11-25"))


class SearchTests(TestCase):
    def setUp(self):
        work = self.enterContext(TemporaryDirectory())
        self.enterContext(patch.dict(os.environ, {"DEU_HISTORY_DB": str(Path(work) / "chat.sqlite3")}))
        self.answer = demo_answer
        self.client = TestClient(create_app(answer_provider=lambda question: self.answer(question)))
        self.addCleanup(self.client.close)

    def ask(self, text):
        return self.client.post("/api/search", json={"question": text})

    def test_sync_text_provider_receives_the_full_question(self):
        with patch.object(self, "answer", return_value="답변 첫 줄\n두 번째 줄") as provider:
            response = self.ask("  도서관 좌석을 예약하려면?  ")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.json(), {"answer": "답변 첫 줄\n두 번째 줄"})
        provider.assert_called_once_with("도서관 좌석을 예약하려면?")

    def test_async_provider_with_source(self):
        async def answer(_question):
            return {
                "answer": "도서관 이용 안내",
                "source_url": "https://lib.deu.ac.kr/",
            }

        with patch.object(self, "answer", new=answer):
            response = self.ask("중앙도서관 이용 방법은?")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(
            response.json(),
            {"answer": "도서관 이용 안내", "source_url": "https://lib.deu.ac.kr/"},
        )

    def test_blank_question_rejected_before_call(self):
        with patch.object(self, "answer") as provider:
            self.assertEqual(self.ask("   ").status_code, 422)
        provider.assert_not_called()

    def test_invalid_or_failed_provider_is_reported(self):
        for result in [
            " ",
            {"answer": "안내", "source_url": "javascript:void(0)"},
            RuntimeError("provider error"),
        ]:
            with (
                self.subTest(result=result),
                patch.object(self, "answer", side_effect=[result]),
                self.assertLogs("serve", "ERROR"),
            ):
                response = self.ask("질문")
                self.assertEqual(response.status_code, 502)
                self.assertNotIn("provider error", response.text)

    def test_default_demo_and_existing_lunch_endpoint(self):
        meal = {"date": "2026-11-25", "menu": "테스트 메뉴"}
        with patch("campus_demo.today_lunch", return_value=meal):
            self.assertEqual(self.client.get("/api/today-menu").json(), meal)
            response = self.ask("오늘 학식 뭐야?")
        self.assertIn("테스트 메뉴", response.json()["answer"])
        self.assertEqual(
            response.json()["source_url"], "https://dorm.deu.ac.kr/60/6050.do"
        )

    def test_demo_keeps_dated_menu_if_school_is_unreachable(self):
        with patch("campus_demo.today_lunch", side_effect=OSError):
            response = self.ask("오늘 점심 뭐야?")
        self.assertIn("2026-11-25", response.json()["answer"])
        self.assertIn("sch_date=2026-11-23", response.json()["source_url"])
