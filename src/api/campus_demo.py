"""Default campus answers until the team connects its LangChain callable."""

import json
import re
import unicodedata
from datetime import datetime
from pathlib import Path
from urllib.parse import urlencode
from urllib.request import Request, urlopen
from zoneinfo import ZoneInfo

ROOT = Path(__file__).resolve().parent
SEOUL = ZoneInfo("Asia/Seoul")
SOURCE = "https://dorm.deu.ac.kr/food/getWeeklyMenu.do"


def lunch_for(weekly_menu, date):
    """Match the date used by the university's seven weekday columns."""
    for row in weekly_menu:
        for day in range(1, 8):
            if row.get(f"fo_date{day}") != date:
                continue
            value = row.get(f"fo_menu_lun{day}") or ""
            dishes = value.replace("<특식>", "").replace("/", " ").split()
            if dishes:
                return {"date": date, "menu": " · ".join(dishes)}
    return None


def today_lunch():
    today = datetime.now(SEOUL).date().isoformat()
    params = urlencode({"locgbn": "DE", "sch_date": "", "fo_gbn": "hyomin"})
    request = Request(SOURCE, data=params.encode())
    with urlopen(request, timeout=4) as response:
        data = json.load(response)
    return lunch_for(data["root"][0]["WEEKLYMENU"], today)


DEMO = json.loads((ROOT / "data" / "demo_search.json").read_text(encoding="utf-8"))


def available_lunch():
    try:
        return today_lunch()
    except (OSError, ValueError, TypeError, KeyError, IndexError):
        return None


def compact(question):
    return re.sub(r"\s+", "", unicodedata.normalize("NFKC", question))


def is_lunch_question(question):
    text = compact(question)
    return bool(
        re.search(DEMO["mealPattern"], text)
        and not re.search(DEMO["otherIntentPattern"], text)
    )


def lunch_answer():
    """Today's Hyomin lunch, or the dated saved menu when the school is unreachable."""
    meal = available_lunch()
    source = DEMO["officialMenu"] if meal else DEMO["savedMeal"]["source"]
    meal = meal or DEMO["savedMeal"]
    today = datetime.now(SEOUL).date().isoformat()
    label = "오늘의 학식" if meal["date"] == today else "시연용 식단"
    return {**meal, "label": label, "source_url": source}


def demo_answer(question: str) -> dict:
    text = compact(question)
    if is_lunch_question(question):
        meal = lunch_answer()
        return {
            "answer": f"{meal['label']} · {meal['date']} · 효민생활관 점심\n{meal['menu']}",
            "source_url": meal["source_url"],
        }

    intro = "이번 시연에서는 오늘의 학식을 물어볼 수 있어요."
    for guide in DEMO["guides"]:
        if re.search(guide["pattern"], text):
            return {
                "answer": f"{intro}\n질문하신 내용은 동의대학교 {guide['name']}에서 확인할 수 있어요.",
                "source_url": guide["url"],
            }
    return {"answer": f"{intro}\n검색창에 “오늘 학식 뭐야?”라고 입력해 보세요."}
