"""벡터 + BM25 하이브리드 검색, RRF 병합, 근거 없음 판정 (SDD 6장)."""

from __future__ import annotations

import logging
import re
from collections.abc import Callable
from dataclasses import dataclass, field

from langchain_core.documents import Document

from deu_agent.retrieval.index import IndexBundle
from deu_agent.retrieval.tokenizer import KoreanTokenizer

log = logging.getLogger(__name__)


@dataclass
class Hit:
    doc: Document
    score: float  # RRF 점수
    vector_score: float | None = None
    bm25_score: float | None = None


@dataclass
class SearchResult:
    hits: list[Hit] = field(default_factory=list)
    no_result: bool = False
    max_vector: float = 0.0
    max_bm25: float = 0.0
    vector_failed: bool = False


def _norm(s: str) -> str:
    return re.sub(r"[\s_>·]+", "", s or "").lower()


def category_predicate(category: str | None) -> Callable[[Document], bool] | None:
    if not category or not category.strip():
        return None
    key = _norm(category)

    def pred(doc: Document) -> bool:
        return key in _norm(doc.metadata.get("breadcrumb", ""))

    return pred


class HybridRetriever:
    def __init__(
        self,
        bundle: IndexBundle,
        tokenizer: KoreanTokenizer,
        *,
        top_k: int = 5,
        candidate_k: int = 20,
        rrf_k: int = 60,
        min_vector_score: float = 0.30,
        min_bm25_score: float = 4.0,
        bm25_relative_floor: float = 0.15,
        use_vector: bool = True,
    ) -> None:
        self.bundle = bundle
        self.bm25_relative_floor = bm25_relative_floor
        self.use_vector = use_vector  # 모의 모드(가짜 임베딩)에서는 끔
        self.tokenizer = tokenizer
        self.top_k = top_k
        self.candidate_k = candidate_k
        self.rrf_k = rrf_k
        self.min_vector_score = min_vector_score
        self.min_bm25_score = min_bm25_score

    async def search(
        self,
        query: str,
        *,
        category: str | None = None,
        k: int | None = None,
        exclude_doc_types: frozenset[str] | set[str] | None = None,
    ) -> SearchResult:
        k = k or self.top_k
        pred = category_predicate(category)
        if exclude_doc_types:
            base = pred

            def pred(doc: Document) -> bool:  # type: ignore[no-redef]
                if doc.metadata.get("doc_type") in exclude_doc_types:
                    return False
                return base(doc) if base else True

        result = SearchResult()

        # 1) 벡터 검색. 임베딩 API가 실패하면 BM25만으로 계속 (장애 시 품질 저하 대신 중단 방지)
        vec: list[tuple[Document, float]] = []
        if self.use_vector:
            try:
                kwargs = {"filter": pred} if pred else {}
                vec = await self.bundle.vector_store.asimilarity_search_with_score(query, k=self.candidate_k, **kwargs)
            except Exception:  # noqa: BLE001
                log.warning("vector search failed; falling back to BM25 only", exc_info=True)
                result.vector_failed = True

        # 2) BM25 (동의어 확장 질의). "학생", "대학" 같은 흔한 단어 하나만 겹친 약한 일치는 버림
        bm = self.bundle.bm25.search(self.tokenizer.expand_query(query), self.candidate_k, pred)
        if bm:
            floor = bm[0][1] * self.bm25_relative_floor
            bm = [(i, s) for i, s in bm if s >= floor]

        # 3) RRF
        fused: dict[str, Hit] = {}
        for rank, (doc, score) in enumerate(vec):
            hit = fused.setdefault(doc.id, Hit(doc=doc, score=0.0))
            hit.score += 1.0 / (self.rrf_k + rank + 1)
            hit.vector_score = float(score)
        for rank, (idx, score) in enumerate(bm):
            doc = self.bundle.bm25.docs[idx]
            hit = fused.setdefault(doc.id, Hit(doc=doc, score=0.0))
            hit.score += 1.0 / (self.rrf_k + rank + 1)
            hit.bm25_score = score

        result.max_vector = max((s for _, s in vec), default=0.0)
        result.max_bm25 = max((s for _, s in bm), default=0.0)

        # 4) 근거 없음: 벡터도 약하고 BM25도 약하면 빈 결과
        vector_weak = not self.use_vector or result.vector_failed or result.max_vector < self.min_vector_score
        if vector_weak and result.max_bm25 < self.min_bm25_score:
            result.no_result = True
            return result

        result.hits = sorted(fused.values(), key=lambda h: h.score, reverse=True)[:k]
        return result
