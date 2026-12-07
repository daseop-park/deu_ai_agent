"""Standalone FastAPI entry point: uvicorn campus_api:create_app --factory."""

import inspect
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

from fastapi import FastAPI, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, HttpUrl, StringConstraints

from campus_demo import available_lunch, demo_answer

ROOT = Path(__file__).resolve().parent
logger = logging.getLogger("serve")
NonEmptyText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class SearchQuestion(BaseModel):
    question: NonEmptyText


class SearchAnswer(BaseModel):
    answer: NonEmptyText
    source_url: HttpUrl | None = None


def create_app(*, web_root: Path | None = None, answer_provider=demo_answer) -> FastAPI:
    """A supplied web root enables the combined local demo and its optional stand-in."""
    try:
        from deu_agent import DeuAgent, Settings, SqliteHistoryStore, build_router
    except ModuleNotFoundError as exc:
        if web_root is None or exc.name != "deu_agent":
            raise
        from campus_agent import build_router

        DeuAgent = None

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        if DeuAgent is not None:
            if web_root is None:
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
        if not history_db and web_root is None:
            raise RuntimeError(
                "Set DEU_HISTORY_DB to a SQLite file on persistent storage."
            )
        history = SqliteHistoryStore(
            history_db or ROOT.parents[1] / "ai_agent" / "data" / "chat_history.sqlite3"
        )
        router = build_router(history_store=history)
    app.include_router(router, prefix="/api/chat")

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

    if web_root is not None:

        @app.get("/", include_in_schema=False)
        @app.get("/index.html", include_in_schema=False)
        def index():
            return FileResponse(web_root / "index.html")

        @app.get("/styles.css", include_in_schema=False)
        def stylesheet():
            return FileResponse(web_root / "styles.css")

        app.mount("/assets", StaticFiles(directory=web_root / "assets"), name="assets")
    return app
