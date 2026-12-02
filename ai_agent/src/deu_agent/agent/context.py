"""요청마다 새로 만드는 실행 문맥 (도구·미들웨어가 runtime.context로 읽음)."""

from __future__ import annotations

import re
from dataclasses import dataclass, field
from datetime import date, datetime
from typing import Any

from deu_agent.schemas import Source

CITE_RE = re.compile(r"\[(\d+(?:\s*[,，]\s*\d+)*)\]")


class SourceRegistry:
    """요청 안에서 출처 번호를 겹치지 않게 매기고, 답변에 인용된 번호를 찾습니다 (SDD 7.3)."""

    def __init__(self) -> None:
        self._by_key: dict[str, Source] = {}
        self._items: list[Source] = []

    def register(self, *, key: str, title: str, url: str, as_of: str | None) -> int:
        if key in self._by_key:
            return self._by_key[key].ref
        src = Source(ref=len(self._items) + 1, title=title, url=url, as_of=as_of)
        self._by_key[key] = src
        self._items.append(src)
        return src.ref

    def all(self) -> list[Source]:
        return list(self._items)

    def get(self, ref: int) -> Source | None:
        return self._items[ref - 1] if 1 <= ref <= len(self._items) else None

    def cited(self, answer: str) -> tuple[list[Source], list[int]]:
        """(답변에 처음 나온 순서의 출처, 레지스트리에 없는 번호)"""
        found: list[Source] = []
        invalid: list[int] = []
        seen: set[int] = set()
        for m in CITE_RE.finditer(answer):
            for part in re.split(r"[,，]", m.group(1)):
                ref = int(part.strip())
                if ref in seen:
                    continue
                seen.add(ref)
                src = self.get(ref)
                if src is None:
                    invalid.append(ref)
                else:
                    found.append(src)
        return found, invalid


@dataclass
class AgentContext:
    request_id: str
    now: datetime
    snapshot_date: date | None
    sources: SourceRegistry = field(default_factory=SourceRegistry)
    tool_calls: list[dict[str, Any]] = field(default_factory=list)
    no_result: bool = False

    @property
    def today(self) -> date:
        return self.now.date()
