"""인덱스 산출물 저장·로드 (SDD 5.6).

index/vYYYYMMDD/
├── manifest.json   버전, 빌드 시각, 임베딩 모델, 건수, 마스킹 건수
├── vectors.json    InMemoryVectorStore 덤프
├── chunks.jsonl    청크 원문 + 메타데이터 (BM25 재구성용)
├── schedule.json   ScheduleEvent[]
└── notices.json    NoticeItem[]
"""

from __future__ import annotations

import json
from dataclasses import dataclass
from datetime import date
from pathlib import Path
from typing import Any

from langchain_core.documents import Document
from langchain_core.embeddings import Embeddings
from langchain_core.vectorstores import InMemoryVectorStore

from deu_agent.retrieval.bm25 import BM25Index
from deu_agent.retrieval.tokenizer import KoreanTokenizer
from deu_agent.schemas import NoticeItem, ScheduleEvent

MANIFEST = "manifest.json"
VECTORS = "vectors.json"
CHUNKS = "chunks.jsonl"
SCHEDULE = "schedule.json"
NOTICES = "notices.json"


class IndexLoadError(RuntimeError):
    """인덱스가 없거나 설정과 맞지 않을 때. 서버는 이 오류로 기동을 멈춥니다."""


@dataclass
class IndexBundle:
    path: Path
    manifest: dict[str, Any]
    docs: list[Document]
    vector_store: InMemoryVectorStore
    bm25: BM25Index
    schedule: list[ScheduleEvent]
    notices: list[NoticeItem]

    @property
    def version(self) -> str:
        return str(self.manifest.get("version", self.path.name))

    @property
    def snapshot_date(self) -> date | None:
        value = self.manifest.get("snapshot_date")
        return date.fromisoformat(value) if value else None


def save_index(
    out_dir: Path,
    *,
    manifest: dict[str, Any],
    docs: list[Document],
    vector_store: InMemoryVectorStore,
    schedule: list[ScheduleEvent],
    notices: list[NoticeItem],
) -> None:
    out_dir.mkdir(parents=True, exist_ok=True)
    vector_store.dump(str(out_dir / VECTORS))
    with (out_dir / CHUNKS).open("w", encoding="utf-8") as f:
        for d in docs:
            f.write(json.dumps({"id": d.id, "text": d.page_content, "metadata": d.metadata}, ensure_ascii=False) + "\n")
    (out_dir / SCHEDULE).write_text(
        json.dumps([e.model_dump(mode="json") for e in schedule], ensure_ascii=False, indent=1), encoding="utf-8"
    )
    (out_dir / NOTICES).write_text(
        json.dumps([n.model_dump(mode="json") for n in notices], ensure_ascii=False, indent=1), encoding="utf-8"
    )
    # manifest는 마지막에 써서, manifest가 있으면 나머지도 다 있다고 볼 수 있게 함
    (out_dir / MANIFEST).write_text(json.dumps(manifest, ensure_ascii=False, indent=2), encoding="utf-8")


def load_index(
    index_dir: Path,
    embeddings: Embeddings,
    *,
    tokenizer: KoreanTokenizer,
    expected_embed_model: str | None,
) -> IndexBundle:
    path = Path(index_dir).expanduser().resolve()
    manifest_path = path / MANIFEST
    if not manifest_path.exists():
        raise IndexLoadError(
            f"인덱스가 없습니다: {path}\n"
            "먼저 `python -m deu_agent.ingest`로 인덱스를 만들거나 DEU_INDEX_DIR를 확인하세요."
        )
    manifest = json.loads(manifest_path.read_text(encoding="utf-8"))
    built_with = manifest.get("embed_model")
    if expected_embed_model and built_with != expected_embed_model:
        raise IndexLoadError(
            f"인덱스 임베딩 모델({built_with})과 설정(DEU_EMBED_MODEL={expected_embed_model})이 다릅니다. "
            "인덱스를 다시 빌드하거나 설정을 맞추세요."
        )
    for name in (VECTORS, CHUNKS, SCHEDULE, NOTICES):
        if not (path / name).exists():
            raise IndexLoadError(f"인덱스 파일이 빠졌습니다: {path / name}")

    docs: list[Document] = []
    with (path / CHUNKS).open(encoding="utf-8") as f:
        for line in f:
            row = json.loads(line)
            docs.append(Document(id=row["id"], page_content=row["text"], metadata=row["metadata"]))
    vector_store = InMemoryVectorStore.load(str(path / VECTORS), embeddings)
    schedule = [ScheduleEvent.model_validate(x) for x in json.loads((path / SCHEDULE).read_text(encoding="utf-8"))]
    notices = [NoticeItem.model_validate(x) for x in json.loads((path / NOTICES).read_text(encoding="utf-8"))]
    return IndexBundle(
        path=path,
        manifest=manifest,
        docs=docs,
        vector_store=vector_store,
        bm25=BM25Index(docs, tokenizer),
        schedule=schedule,
        notices=notices,
    )
