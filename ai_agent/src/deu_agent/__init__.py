"""동의대 학교생활 안내 AI 에이전트.

백엔드에서 쓰는 공개 API:

    from deu_agent import DeuAgent, build_router, SqliteHistoryStore

무거운 모듈(LangChain, FastAPI)은 처음 쓸 때 불러옵니다.
"""

from __future__ import annotations

from typing import TYPE_CHECKING, Any

__version__ = "0.1.0"

_EXPORTS = {
    "Settings": "deu_agent.config",
    "get_settings": "deu_agent.config",
    "ChatTurn": "deu_agent.schemas",
    "Source": "deu_agent.schemas",
    "AgentAnswer": "deu_agent.schemas",
    "AgentEvent": "deu_agent.schemas",
    "DeuAgent": "deu_agent.service",
    "AgentError": "deu_agent.service",
    "build_router": "deu_agent.api.router",
    "HistoryStore": "deu_agent.api.history",
    "InMemoryHistoryStore": "deu_agent.api.history",
    "SqliteHistoryStore": "deu_agent.api.history",
}

__all__ = list(_EXPORTS)

if TYPE_CHECKING:  # pragma: no cover
    from deu_agent.api.history import HistoryStore, InMemoryHistoryStore, SqliteHistoryStore
    from deu_agent.api.router import build_router
    from deu_agent.config import Settings, get_settings
    from deu_agent.schemas import AgentAnswer, AgentEvent, ChatTurn, Source
    from deu_agent.service import AgentError, DeuAgent


def __getattr__(name: str) -> Any:
    module = _EXPORTS.get(name)
    if module is None:
        raise AttributeError(f"module 'deu_agent' has no attribute {name!r}")
    import importlib

    return getattr(importlib.import_module(module), name)
