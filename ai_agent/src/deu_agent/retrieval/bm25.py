"""BM25 색인 (메모리, 서버 시작 시 chunks.jsonl로 재구성)."""

from __future__ import annotations

from collections.abc import Callable, Sequence

from langchain_core.documents import Document
from rank_bm25 import BM25Okapi

from deu_agent.retrieval.tokenizer import KoreanTokenizer


class BM25Index:
    def __init__(self, docs: Sequence[Document], tokenizer: KoreanTokenizer) -> None:
        self.docs = list(docs)
        self._tokenizer = tokenizer
        corpus = [tokenizer.tokenize(d.page_content) for d in self.docs]
        # rank_bm25는 빈 말뭉치에서 0으로 나누므로 자리만 채움
        self._bm25 = BM25Okapi(corpus if corpus else [["_"]])

    def search(
        self,
        query: str,
        k: int,
        predicate: Callable[[Document], bool] | None = None,
    ) -> list[tuple[int, float]]:
        """(문서 번호, 점수) 상위 k개. 점수 0 이하는 제외."""
        if not self.docs:
            return []
        tokens = self._tokenizer.tokenize(query)
        if not tokens:
            return []
        scores = self._bm25.get_scores(tokens)
        ranked = sorted(range(len(self.docs)), key=lambda i: scores[i], reverse=True)
        out: list[tuple[int, float]] = []
        for i in ranked:
            if scores[i] <= 0:
                break
            if predicate is not None and not predicate(self.docs[i]):
                continue
            out.append((i, float(scores[i])))
            if len(out) >= k:
                break
        return out
