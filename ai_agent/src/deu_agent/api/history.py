"""대화 이력 저장소 (SDD D-03, 8.2).

대화 이력의 원본은 백엔드가 가집니다. 백엔드는 HistoryStore 두 메서드만 구현하면 됩니다.
여기 있는 두 구현은 바로 쓸 수 있는 기본값입니다.

- InMemoryHistoryStore: 개발·테스트용 (재시작하면 사라짐, 워커끼리 공유 안 됨)
- SqliteHistoryStore: 서버 1대 운영용 기본값 (표준 라이브러리 sqlite3, 파일 하나)
"""

from __future__ import annotations

import asyncio
import json
import sqlite3
import threading
from collections import defaultdict, deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Protocol, runtime_checkable

from deu_agent.schemas import ChatTurn


@runtime_checkable
class HistoryStore(Protocol):
    async def load(self, session_id: str, limit_turns: int) -> list[ChatTurn]:
        """최근 limit_turns턴(질문+답변 쌍)을 오래된 것부터 돌려줍니다."""
        ...

    async def append(self, session_id: str, turns: list[ChatTurn], meta: dict[str, Any]) -> None:
        """질문과 답변을 저장합니다. meta: request_id, sources, usage, latency_ms, finish_reason."""
        ...


class InMemoryHistoryStore:
    def __init__(self, max_turns_per_session: int = 50) -> None:
        self._data: dict[str, deque[ChatTurn]] = defaultdict(lambda: deque(maxlen=max_turns_per_session * 2))
        self.meta: dict[str, list[dict[str, Any]]] = defaultdict(list)

    async def load(self, session_id: str, limit_turns: int) -> list[ChatTurn]:
        turns = list(self._data.get(session_id, ()))
        return turns[-limit_turns * 2 :] if limit_turns > 0 else []

    async def append(self, session_id: str, turns: list[ChatTurn], meta: dict[str, Any]) -> None:
        self._data[session_id].extend(turns)
        self.meta[session_id].append(meta)


class SqliteHistoryStore:
    SCHEMA = """
    CREATE TABLE IF NOT EXISTS chat_turns (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        session_id TEXT NOT NULL,
        role TEXT NOT NULL CHECK (role IN ('user', 'assistant')),
        content TEXT NOT NULL,
        request_id TEXT,
        meta_json TEXT,
        created_at TEXT NOT NULL
    );
    CREATE INDEX IF NOT EXISTS idx_chat_turns_session ON chat_turns(session_id, id);
    """

    def __init__(self, path: str | Path) -> None:
        self.path = Path(path)
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._lock = threading.Lock()
        with self._connect() as conn:
            conn.executescript(self.SCHEMA)

    def _connect(self) -> sqlite3.Connection:
        conn = sqlite3.connect(self.path, timeout=10)
        conn.execute("PRAGMA journal_mode=WAL")
        return conn

    def _load(self, session_id: str, limit_turns: int) -> list[ChatTurn]:
        with self._lock, self._connect() as conn:
            rows = conn.execute(
                "SELECT role, content FROM chat_turns WHERE session_id = ? ORDER BY id DESC LIMIT ?",
                (session_id, max(limit_turns, 0) * 2),
            ).fetchall()
        return [ChatTurn(role=r, content=c) for r, c in reversed(rows)]

    def _append(self, session_id: str, turns: list[ChatTurn], meta: dict[str, Any]) -> None:
        now = datetime.now(timezone.utc).isoformat(timespec="seconds")
        meta_json = json.dumps(meta, ensure_ascii=False, default=str)
        with self._lock, self._connect() as conn:
            conn.executemany(
                "INSERT INTO chat_turns (session_id, role, content, request_id, meta_json, created_at) "
                "VALUES (?, ?, ?, ?, ?, ?)",
                [
                    (session_id, t.role, t.content, meta.get("request_id"), meta_json if t.role == "assistant" else None, now)
                    for t in turns
                ],
            )

    async def load(self, session_id: str, limit_turns: int) -> list[ChatTurn]:
        return await asyncio.to_thread(self._load, session_id, limit_turns)

    async def append(self, session_id: str, turns: list[ChatTurn], meta: dict[str, Any]) -> None:
        await asyncio.to_thread(self._append, session_id, turns, meta)

    def purge_older_than(self, days: int) -> int:
        """보존기간이 지난 대화 삭제 (NFR-08). 운영에서는 하루 1번 정도 호출."""
        with self._lock, self._connect() as conn:
            cur = conn.execute(
                "DELETE FROM chat_turns WHERE created_at < datetime('now', ?)",
                (f"-{int(days)} days",),
            )
            return cur.rowcount
