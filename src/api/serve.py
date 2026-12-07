"""Start the local FastAPI server: python3 src/api/serve.py (from the repo root)."""

import inspect
import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path
from typing import Annotated

import uvicorn
from fastapi import FastAPI, HTTPException, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.responses import FileResponse
from fastapi.staticfiles import StaticFiles
from pydantic import BaseModel, HttpUrl, StringConstraints

# The chat screen talks to /api/chat (SDD v1 8.3·8.4) over SSE.
# Team agent (deu_agent) if installed (`pip install -e ai_agent`), else the keyword stand-in.
try:
    from deu_agent import DeuAgent, SqliteHistoryStore, build_router
except ImportError:
    DeuAgent = None
    from campus_agent import build_router
from campus_demo import available_lunch

# Legacy POST /api/search, kept until the team confirms the SDD contract.
from campus_demo import demo_answer as answer

WEB = Path(__file__).resolve().parents[1] / "web"  # React page built in src/web
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    if DeuAgent is not None:
        app.state.deu_agent = DeuAgent.from_settings()  # loads the index once at startup
    yield


app = FastAPI(title="동의대학교 검색", lifespan=lifespan)
if DeuAgent is not None:
    default_db = WEB.parent.parent / "ai_agent" / "data" / "chat_history.sqlite3"  # gitignored
    history = SqliteHistoryStore(os.environ.get("DEU_HISTORY_DB", default_db))
    app.include_router(build_router(history_store=history), prefix="/api/chat")
else:
    app.include_router(build_router(), prefix="/api/chat")
NonEmptyText = Annotated[str, StringConstraints(strip_whitespace=True, min_length=1)]


class SearchQuestion(BaseModel):
    question: NonEmptyText


class SearchAnswer(BaseModel):
    answer: NonEmptyText
    source_url: HttpUrl | None = None


@app.post("/api/search", response_model=SearchAnswer, response_model_exclude_none=True)
async def search(payload: SearchQuestion):
    try:
        # Sync inference can block; async providers return an awaitable.
        result = await run_in_threadpool(answer, payload.question)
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


@app.get("/", include_in_schema=False)
@app.get("/index.html", include_in_schema=False)
def index():
    return FileResponse(WEB / "index.html")


@app.get("/styles.css", include_in_schema=False)
def stylesheet():
    return FileResponse(WEB / "styles.css")


app.mount("/assets", StaticFiles(directory=WEB / "assets"), name="assets")


if __name__ == "__main__":
    uvicorn.run(app, host="127.0.0.1", port=48732)
