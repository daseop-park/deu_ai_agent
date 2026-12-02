"""에이전트 미들웨어 (SDD 7.1).

- system_prompt: 요청마다 오늘 날짜·자료 수집일을 넣은 시스템 프롬프트
- tool_budget: 요청당 모델 호출 상한. 마지막 호출에서는 도구를 빼서 지금까지 찾은 자료로 답하게 함
"""

from __future__ import annotations

from langchain.agents.middleware import AgentMiddleware, ModelRequest, dynamic_prompt, wrap_model_call
from langchain_core.messages import AIMessage, HumanMessage

from deu_agent.agent.context import AgentContext
from deu_agent.agent.prompts import render_system_prompt
from deu_agent.config import Settings


PREFETCH_CALL_PREFIX = "prefetch_"


def model_calls_this_turn(messages: list) -> int:
    """마지막 사용자 메시지 뒤에 모델이 몇 번 응답했는지 (검색 선실행으로 넣은 가짜 호출은 제외)."""
    n = 0
    for m in reversed(messages):
        if isinstance(m, HumanMessage):
            break
        if isinstance(m, AIMessage):
            ids = [tc.get("id") or "" for tc in m.tool_calls]
            if ids and all(i.startswith(PREFETCH_CALL_PREFIX) for i in ids):
                continue
            n += 1
    return n


def build_middleware(settings: Settings) -> list[AgentMiddleware]:
    @dynamic_prompt
    def system_prompt(request: ModelRequest) -> str:
        ctx: AgentContext = request.runtime.context
        return render_system_prompt(bot_name=settings.bot_name, now=ctx.now, snapshot=ctx.snapshot_date)

    @wrap_model_call
    async def tool_budget(request: ModelRequest, handler):  # type: ignore[no-untyped-def]
        if model_calls_this_turn(request.messages) >= settings.max_model_calls - 1:
            request = request.override(tools=[])
        return await handler(request)

    return [system_prompt, tool_budget]
