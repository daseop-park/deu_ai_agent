"""환경변수 설정 (SDD 9장).

모든 값은 `DEU_` 접두어 환경변수나 `.env` 파일로 바꿀 수 있습니다.
OpenAI 키만 예외로 `OPENAI_API_KEY`를 그대로 씁니다.
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict

# ai_agent/ (src/deu_agent/config.py 기준 두 단계 위)
PACKAGE_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_INDEX_DIR = PACKAGE_ROOT / "index" / "current"
MOCK_INDEX_DIR = PACKAGE_ROOT / "index" / "mock"


class Settings(BaseSettings):
    # .env 탐색 순서(뒤가 우선): 스크래핑 폴더 루트 → ai_agent/ → 현재 폴더. 실제 환경변수가 항상 가장 우선.
    model_config = SettingsConfigDict(
        env_prefix="DEU_",
        env_file=(PACKAGE_ROOT.parent / ".env", PACKAGE_ROOT / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    openai_api_key: SecretStr | None = Field(default=None, validation_alias="OPENAI_API_KEY")

    # 모델: 골든셋 평가 결과로 확정 (D-07). 소형 기본, 기준 미달 시 gpt-6.2-sol 등 중형으로.
    chat_model: str = "gpt-6-luna"
    embed_model: str = "text-embedding-3-large"
    temperature: float | None = None
    reasoning_effort: str | None = None

    index_dir: Path = DEFAULT_INDEX_DIR

    # 검색
    top_k: int = 5
    candidate_k: int = 20
    min_vector_score: float = 0.30
    min_bm25_score: float = 4.0

    # 검색 선실행 (D-02 개정): 모델 호출 전에 질문으로 미리 검색해 첫 호출에서 바로 답하게 함
    prefetch_search: bool = True
    prefetch_timeout_s: float = 8.0

    # 대화·호출 제한
    max_history_turns: int = 6
    max_history_chars: int = 4000
    max_model_calls: int = 4
    max_message_chars: int = 1000

    # OpenAI 호출
    llm_timeout_s: float = 30.0
    request_timeout_s: float = 90.0
    llm_max_retries: int = 2

    # 표시
    timezone: str = "Asia/Seoul"
    bot_name: str = "동의대 학교생활 도우미"
    notice_stale_days: int = 7

    log_level: str = "INFO"

    # 개발용: OpenAI 없이 가짜 임베딩 + 모의 모델로 동작 (`--fake-embeddings`로 빌드한 인덱스 필요)
    mock_llm: bool = False


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()
