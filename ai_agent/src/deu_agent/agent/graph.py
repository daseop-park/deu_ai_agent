"""모델·도구·미들웨어를 create_agent로 조립 (SDD 7.1)."""

from __future__ import annotations

from collections.abc import Sequence
from typing import Any

from langchain.agents import create_agent
from langchain_core.language_models import BaseChatModel
from langchain_core.tools import BaseTool

from deu_agent.agent.context import AgentContext
from deu_agent.agent.middleware import build_middleware
from deu_agent.config import Settings


def build_chat_model(settings: Settings) -> BaseChatModel:
    from langchain_openai import ChatOpenAI

    kwargs: dict[str, Any] = {
        "model": settings.chat_model,
        "timeout": settings.llm_timeout_s,
        "max_retries": settings.llm_max_retries,
        "streaming": True,
        "stream_usage": True,
    }
    if settings.openai_api_key is not None:
        kwargs["api_key"] = settings.openai_api_key
    if settings.temperature is not None:
        kwargs["temperature"] = settings.temperature
    if settings.reasoning_effort:
        kwargs["reasoning_effort"] = settings.reasoning_effort
    return ChatOpenAI(**kwargs)


def build_agent_graph(*, model: BaseChatModel, tools: Sequence[BaseTool], settings: Settings):  # type: ignore[no-untyped-def]
    return create_agent(
        model=model,
        tools=list(tools),
        middleware=build_middleware(settings),
        context_schema=AgentContext,
        name="deu_agent",
    )
