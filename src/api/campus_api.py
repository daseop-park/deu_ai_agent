"""Standalone FastAPI entry point: uvicorn campus_api:create_app --factory."""

import inspect
import json
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from pydantic import BaseModel, HttpUrl, StringConstraints

from campus_demo import DEMO, available_lunch, demo_answer

ROOT = Path(__file__).resolve().parent
logger = logging.getLogger("serve")
NonEmptyText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class SearchQuestion(BaseModel):
    question: NonEmptyText


class SearchAnswer(BaseModel):
    answer: NonEmptyText
    source_url: HttpUrl | None = None


def create_app(*, allow_demo: bool = False, answer_provider=demo_answer) -> FastAPI:
    """The source entry point supports the local demo; packaged deployments require the agent."""
    try:
        from deu_agent import DeuAgent, Settings, SqliteHistoryStore, build_router
    except ModuleNotFoundError as exc:
        if not allow_demo or exc.name != "deu_agent":
            raise
        from campus_agent import build_router

        DeuAgent = None

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if DeuAgent is not None:
            if not allow_demo:
                settings = Settings(
                    _env_file=None,
                    index_dir=Path(os.environ.get("DEU_INDEX_DIR", ROOT / "index")),
                )
                app.state.deu_agent = DeuAgent.from_settings(settings)
            else:
                app.state.deu_agent = DeuAgent.from_settings()
        yield

    app = FastAPI(title="동의대학교 검색", lifespan=lifespan)
    if DeuAgent is None:
        router = build_router()
    else:
        history_db = os.environ.get("DEU_HISTORY_DB")
        if not history_db and not allow_demo:
            raise RuntimeError(
                "Set DEU_HISTORY_DB to a SQLite file on persistent storage."
            )
        history = SqliteHistoryStore(
            history_db or ROOT.parents[1] / "ai_agent" / "data" / "chat_history.sqlite3"
        )
        router = build_router(history_store=history)
    app.include_router(router, prefix="/api/chat")

    campus = json.loads((ROOT / "data/campus.json").read_text(encoding="utf-8"))
    demo_fields = ("suggestions", "frequentQuestions", "guides", "mealPattern", "otherIntentPattern", "savedMeal")
    web_data = {
        "demo": {key: DEMO[key] for key in demo_fields},
        "campus": {key: campus[key] for key in ("meta", "notices", "schedule")},
    }

    @app.get("/api/web-data")
    def get_web_data():
        return web_data

    @app.post(
        "/api/search", response_model=SearchAnswer, response_model_exclude_none=True
    )
    async def search(payload: SearchQuestion):
        try:
            # Sync inference can block; async providers return an awaitable.
            result = await run_in_threadpool(answer_provider, payload.question)
            if inspect.isawaitable(result):
                result = await result
            if isinstance(result, str):
                return SearchAnswer(answer=result)
            return SearchAnswer.model_validate(result)
        except Exception as exc:
            logger.exception("Search answer provider failed")
            raise HTTPException(
                502, "답변을 가져오지 못했어요. 잠시 후 다시 시도해 주세요."
            ) from exc

    @app.get("/api/today-menu")
    def today_menu(response: Response):
        response.headers["Cache-Control"] = "no-store"
        meal = available_lunch()
        if meal is None:
            raise HTTPException(503, "오늘의 식단을 확인할 수 없어요.")
        return meal

    return app
