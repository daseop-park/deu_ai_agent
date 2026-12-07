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


def create_app(*, answer_provider=demo_answer) -> FastAPI:
    """Mount the packaged agent. Invalid production settings must fail startup."""
    from deu_agent import DeuAgent, Settings, SqliteHistoryStore, build_router

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        settings = Settings(
            _env_file=None,
            index_dir=Path(os.environ.get("DEU_INDEX_DIR", ROOT / "index")),
        )
        if settings.mock_llm:
            raise RuntimeError("DEU_MOCK_LLM cannot be enabled on the campus API.")
        if not settings.openai_api_key or not settings.openai_api_key.get_secret_value().strip():
            raise RuntimeError("Set OPENAI_API_KEY on the API service.")
        app.state.deu_agent = DeuAgent.from_settings(settings)
        yield

    app = FastAPI(title="동의대학교 검색", lifespan=lifespan)
    history_db = os.environ.get("DEU_HISTORY_DB")
    if not history_db:
        mount = os.environ.get("RAILWAY_VOLUME_MOUNT_PATH")
        if not mount:
            raise RuntimeError("Mount a Railway volume or set DEU_HISTORY_DB to a persistent SQLite path.")
        history_db = Path(mount) / "chat.sqlite3"
    app.include_router(build_router(history_store=SqliteHistoryStore(history_db)), prefix="/api/chat")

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
