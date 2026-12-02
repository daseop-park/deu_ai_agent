"""단독 실행용 FastAPI 앱 (개발·데모·연동 확인용).

    uvicorn --factory deu_agent.api.app:create_app --port 8000

팀 백엔드에 붙일 때는 이 파일 대신 README의 연동 예시처럼 lifespan + build_router를 쓰세요.
"""

from __future__ import annotations

import logging
import os
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI

from deu_agent.api.history import SqliteHistoryStore
from deu_agent.api.router import build_router
from deu_agent.config import PACKAGE_ROOT, get_settings
from deu_agent.service import DeuAgent


def create_app() -> FastAPI:
    settings = get_settings()
    logging.basicConfig(level=settings.log_level, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    history_path = os.environ.get("DEU_HISTORY_DB", str(PACKAGE_ROOT / "data" / "chat_history.sqlite3"))

    @asynccontextmanager
    async def lifespan(app: FastAPI) -> AsyncIterator[None]:
        app.state.deu_agent = DeuAgent.from_settings(settings)
        yield

    app = FastAPI(title="동의대 학교생활 도우미 API", lifespan=lifespan)
    app.include_router(build_router(history_store=SqliteHistoryStore(history_path)), prefix="/api/chat")
    return app
