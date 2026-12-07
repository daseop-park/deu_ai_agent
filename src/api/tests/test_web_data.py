import json

from fastapi.testclient import TestClient

from campus_api import ROOT
from serve import app


def test_web_data_only_returns_fields_used_by_the_homepage():
    data = ROOT / "data"
    demo = json.loads((data / "demo_search.json").read_text(encoding="utf-8"))
    campus = json.loads((data / "campus.json").read_text(encoding="utf-8"))
    response = TestClient(app).get("/api/web-data")
    assert response.status_code == 200
    assert response.json() == {
        "demo": {k: demo[k] for k in ("suggestions", "frequentQuestions", "guides", "mealPattern", "otherIntentPattern", "savedMeal")},
        "campus": {k: campus[k] for k in ("meta", "notices", "schedule")},
    }
