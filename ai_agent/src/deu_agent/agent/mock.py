"""모의(mock) 모드: OpenAI 없이 전체 흐름을 돌려 보는 개발용 모델.

DEU_MOCK_LLM=true 이면 DeuAgent가 이 모델과 가짜 임베딩을 씁니다.
백엔드·프런트엔드 연동(SSE 이벤트 순서, 출처 표시, 이력 저장)을 API 키 없이 확인할 때 씁니다.
답변 품질은 의미가 없습니다.

동작: 1번째 호출에서 질문 그대로 search_campus_info를 부르고,
      2번째 호출에서 검색 결과 첫 줄을 인용해 답합니다.
"""

from __future__ import annotations

import re
from collections.abc import Iterator
from typing import Any

from langchain_core.language_models.chat_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage, HumanMessage, ToolMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult

MOCK_EMBED_NAME = "fake-deterministic-256"
MOCK_EMBED_DIM = 256


def _last_turn(messages: list[BaseMessage]) -> tuple[str, list[ToolMessage]]:
    question, tools = "", []
    for m in reversed(messages):
        if isinstance(m, ToolMessage):
            tools.insert(0, m)
        elif isinstance(m, HumanMessage):
            question = str(m.content)
            break
    return question, tools


class MockChatModel(BaseChatModel):
    @property
    def _llm_type(self) -> str:
        return "deu-mock"

    def bind_tools(self, tools: Any, **kwargs: Any) -> MockChatModel:  # type: ignore[override]
        return self

    def _reply(self, messages: list[BaseMessage]) -> AIMessage:
        question, tool_msgs = _last_turn(messages)
        if not tool_msgs:
            return AIMessage(
                content="",
                tool_calls=[{"name": "search_campus_info", "args": {"query": question}, "id": "mock_call_1"}],
            )
        text = str(tool_msgs[-1].content)
        m = re.search(r"^\[(\d+)\] (.+)$", text, re.M)
        if m:
            body = text[m.end() :].strip().splitlines()
            snippet = " ".join(body[:3])[:200]
            answer = f"[모의 응답] '{question}'에 대해 찾은 자료예요: {m.group(2).split(' | ')[0]} — {snippet} [{m.group(1)}]"
        else:
            answer = f"[모의 응답] '{question}'에 대한 자료를 찾지 못했어요."
        return AIMessage(content=answer)

    def _generate(self, messages, stop=None, run_manager=None, **kwargs):  # type: ignore[no-untyped-def]
        return ChatResult(generations=[ChatGeneration(message=self._reply(messages))])

    def _stream(self, messages, stop=None, run_manager=None, **kwargs) -> Iterator[ChatGenerationChunk]:  # type: ignore[no-untyped-def]
        msg = self._reply(messages)
        if msg.tool_calls:
            tc = msg.tool_calls[0]
            import json

            yield ChatGenerationChunk(
                message=AIMessageChunk(
                    content="",
                    tool_call_chunks=[{"name": tc["name"], "args": json.dumps(tc["args"], ensure_ascii=False), "id": tc["id"], "index": 0}],
                )
            )
            return
        text = str(msg.content)
        for i in range(0, len(text), 6):
            chunk = ChatGenerationChunk(message=AIMessageChunk(content=text[i : i + 6]))
            if run_manager:
                run_manager.on_llm_new_token(text[i : i + 6], chunk=chunk)
            yield chunk
