"""kiwipiepy 기반 한국어 토크나이저 (BM25·키워드 매칭용)."""

from __future__ import annotations

import threading

from deu_agent.lexicon import QUERY_SYNONYMS, USER_WORDS

# 명사·외국어·숫자·어근·용언 어간만 남김
KEEP_TAGS = {"NNG", "NNP", "NR", "SL", "SN", "SH", "XR", "VV", "VA", "W_SERIAL"}


class KoreanTokenizer:
    def __init__(self) -> None:
        from kiwipiepy import Kiwi

        self._kiwi = Kiwi()
        for word in USER_WORDS:
            self._kiwi.add_user_word(word, "NNP", 0)
        self._lock = threading.Lock()

    def tokenize(self, text: str) -> list[str]:
        if not text:
            return []
        with self._lock:
            tokens = self._kiwi.tokenize(text)
        out: list[str] = []
        for t in tokens:
            tag = t.tag.split("-")[0]
            if tag not in KEEP_TAGS:
                continue
            form = t.form.lower()
            out.append(form)
            out.extend(USER_WORDS.get(t.form, []))
        return out

    def expand_query(self, query: str) -> str:
        """학생 표현을 자료의 공식 명칭으로 보강한 질의 (SDD 6장 1단계)."""
        q = query.lower()
        extra: list[str] = []
        for key, words in QUERY_SYNONYMS.items():
            if key in q:
                extra.extend(w for w in words if w not in extra)
        return f"{query} {' '.join(extra)}" if extra else query


_shared: KoreanTokenizer | None = None
_shared_lock = threading.Lock()


def get_tokenizer() -> KoreanTokenizer:
    """프로세스당 하나만 만듭니다(초기화 약 0.5초)."""
    global _shared
    with _shared_lock:
        if _shared is None:
            _shared = KoreanTokenizer()
        return _shared
