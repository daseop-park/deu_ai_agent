import json

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from langchain_core.messages import AIMessage

from conftest import DINING_URL, tool_call
from deu_agent.api.history import InMemoryHistoryStore, SqliteHistoryStore
from deu_agent.api.router import build_router
from deu_agent.schemas import ChatTurn


def parse_sse(text: str) -> list[tuple[str, dict]]:
    out = []
    for block in text.strip().split("\n\n"):
        lines = dict(line.split(": ", 1) for line in block.splitlines())
        out.append((lines["event"], json.loads(lines["data"])))
    return out


@pytest.fixture
def client_factory(make_agent):
    def _make(script, store=None):
        agent, model = make_agent(script)
        store = store or InMemoryHistoryStore()
        app = FastAPI()
        app.state.deu_agent = agent
        app.include_router(build_router(history_store=store), prefix="/api/chat")
        return TestClient(app), store, model

    return _make


def test_stream_endpoint_sse_and_history(client_factory):
    client, store, model = client_factory([
        tool_call("search_campus_info", {"query": "학생 식당 운영시간"}),
        AIMessage("중식은 11:00 ~ 15:00예요 [1]. 문의는 010-1111-2222로"),
    ])
    r = client.post("/api/chat/stream", json={"session_id": "s1", "message": "학식 몇 시까지? 내 번호 010-9999-8888"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/event-stream")
    assert r.headers["x-accel-buffering"] == "no"
    events = parse_sse(r.text)
    names = [e for e, _ in events]
    assert names[0] == "meta" and names[-2:] == ["sources", "done"]
    assert events[0][1]["session_id"] == "s1"
    assert events[-2][1]["items"][0]["url"] == DINING_URL
    assert "type" not in events[-1][1]
    # 이력: 질문은 마스킹해서 저장, 답변은 그대로
    turns = store._data["s1"]
    assert turns[0].role == "user" and "010-9999-8888" not in turns[0].content
    assert turns[1].role == "assistant" and turns[1].content.startswith("중식은")
    assert store.meta["s1"][0]["request_id"] == events[0][1]["request_id"]


def test_second_turn_receives_history(client_factory):
    client, store, model = client_factory([AIMessage("첫 답"), AIMessage("두 번째 답")])
    client.post("/api/chat/stream", json={"session_id": "s2", "message": "첫 질문"})
    client.post("/api/chat/stream", json={"session_id": "s2", "message": "두 번째 질문"})
    contents = [m.content for m in model.seen[1][1:]]  # 시스템 프롬프트 제외
    assert contents == ["첫 질문", "첫 답", "두 번째 질문"]


def test_invalid_input_is_400(client_factory):
    client, store, _ = client_factory([])
    r = client.post("/api/chat/stream", json={"session_id": "s1", "message": "x" * 1001})
    assert r.status_code == 400 and r.json()["code"] == "INVALID_INPUT"
    assert not store._data


def test_error_event_is_not_saved(client_factory):
    client, store, _ = client_factory([RuntimeError("boom")])
    r = client.post("/api/chat/stream", json={"session_id": "s3", "message": "학식"})
    events = parse_sse(r.text)
    assert events[-1][0] == "error" and events[-1][1]["code"] == "INTERNAL"
    assert "s3" not in store._data


def test_json_endpoint_and_health(client_factory):
    client, store, _ = client_factory([AIMessage("안녕하세요! 학교생활 질문을 도와드려요.")])
    r = client.post("/api/chat", json={"session_id": "s4", "message": "안녕"})
    assert r.status_code == 200
    body = r.json()
    assert body["answer"].startswith("안녕하세요") and "trace" not in body
    h = client.get("/api/chat/health").json()
    assert h["status"] == "ok" and h["index_version"] == "vtest"


async def test_sqlite_history_store(tmp_path):
    store = SqliteHistoryStore(tmp_path / "h.sqlite3")
    for i in range(4):
        await store.append("s", [ChatTurn(role="user", content=f"q{i}"), ChatTurn(role="assistant", content=f"a{i}")], {"request_id": f"r{i}"})
    turns = await store.load("s", 2)
    assert [t.content for t in turns] == ["q2", "a2", "q3", "a3"]
    assert await store.load("other", 2) == []
    assert store.purge_older_than(0) >= 0
