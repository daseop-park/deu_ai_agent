# deu-agent — 동의대 학교생활 안내 AI 에이전트

학교 홈페이지에서 수집한 자료를 근거로 학생 질문에 출처와 함께 답하는 LangChain v1 에이전트입니다.
팀 백엔드(FastAPI)에 Python 패키지로 들어가고, 프런트엔드에는 SSE로 답을 흘려보냅니다.
설계는 [docs/sdd_v1.md](docs/sdd_v1.md)에 있습니다.

## 빠른 시작

Python 3.11 이상이 필요합니다(langchain 1.5 요구). macOS 기본 `python3`(3.9)로는 안 되니 3.11+를 설치하세요.

```bash
cd ai_agent
python -m venv .venv && source .venv/bin/activate
pip install -e ".[dev]"
```

OpenAI 키는 스크래핑 폴더 루트의 `.env`나 `ai_agent/.env`에 넣습니다 (`.env.example` 참고).

```text
OPENAI_API_KEY=sk-...
```

### 1. 인덱스 빌드

```bash
# 스크래핑 폴더에서 먼저 (이미 했으면 생략)
python parse_pages.py && python extract_attachments.py

# ai_agent 폴더에서
python -m deu_agent.ingest          # → index/vYYYYMMDD, index/current가 새 버전을 가리킴
```

### 2. 대화해 보기

```bash
deu-agent chat                       # 멀티턴 대화
deu-agent ask "학식 몇 시까지 해?"
deu-agent serve --port 8000          # 단독 API 서버 (연동 확인용)
```

### OpenAI 없이 돌려 보기 (모의 모드)

키나 크레딧이 없어도 백엔드·프런트엔드 연동(SSE 이벤트, 출처, 이력 저장)을 확인할 수 있습니다.
검색은 실제 자료로 하지만(BM25), 답변은 검색 결과 첫 줄을 그대로 보여 주는 모의 답변입니다.

```bash
python -m deu_agent.ingest --fake-embeddings   # → index/mock (운영용 current는 그대로)
DEU_MOCK_LLM=true deu-agent serve --port 8000
```

## 백엔드에 붙이기

```python
from contextlib import asynccontextmanager
from fastapi import Depends, FastAPI
from deu_agent import DeuAgent, SqliteHistoryStore, build_router

@asynccontextmanager
async def lifespan(app: FastAPI):
    app.state.deu_agent = DeuAgent.from_settings()   # 인덱스를 메모리에 올림 (워커당 1번)
    yield

app = FastAPI(lifespan=lifespan)
app.include_router(
    build_router(
        history_store=SqliteHistoryStore("data/chat_history.sqlite3"),
        dependencies=[Depends(require_login)],       # 인증·레이트리밋은 백엔드 것으로
    ),
    prefix="/api/chat",
)
```

생기는 엔드포인트:

| 메서드·경로 | 설명 |
| --- | --- |
| `POST /api/chat/stream` | `{session_id, message}` → SSE (`meta` → `status`* → `token`* → `sources` → `done`, 실패 시 `error`) |
| `POST /api/chat` | 같은 요청, JSON 응답 |
| `GET /api/chat/health` | 인덱스 버전·모델 |

대화 이력을 팀 DB에 저장하려면 `HistoryStore`의 두 메서드만 구현하면 됩니다.

```python
class MyHistoryStore:
    async def load(self, session_id: str, limit_turns: int) -> list[ChatTurn]: ...
    async def append(self, session_id: str, turns: list[ChatTurn], meta: dict) -> None: ...
```

라우터 없이 직접 쓰려면 `DeuAgent.astream(message, history)`가 이벤트를 차례로 돌려줍니다.

```python
async for ev in request.app.state.deu_agent.astream(message, history, session_id=sid):
    yield f"event: {ev.type}\ndata: {ev.model_dump_json(exclude={'type'})}\n\n"
```

요청마다 `deu_agent.request` 로거에 JSON 한 줄(지연, 도구 호출, 토큰, 오류 코드)이 남습니다. 질문·답변 원문은 남기지 않습니다.
보려면 백엔드에서 `logging.getLogger("deu_agent").setLevel(logging.INFO)`.

## 프런트엔드에서 받기

POST라서 `EventSource`는 못 씁니다. `fetch`로 읽습니다.

```js
const res = await fetch("/api/chat/stream", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ session_id, message }),
});
const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
let buf = "";
for (;;) {
  const { value, done } = await reader.read();
  if (done) break;
  buf += value;
  let i;
  while ((i = buf.indexOf("\n\n")) >= 0) {
    const block = buf.slice(0, i); buf = buf.slice(i + 2);
    const event = block.match(/^event: (.*)$/m)[1];
    const data = JSON.parse(block.match(/^data: (.*)$/m)[1]);
    // event: meta | status | token | sources | done | error
  }
}
```

## 평가

```bash
python eval/run_eval.py                       # 골든셋 53문항, 결과는 eval/results/
python eval/run_eval.py --model gpt-6.2-sol   # 모델 비교
```

데이터·프롬프트·모델을 바꾸면 다시 돌리고, 배포 기준(SDD 11.3)을 못 넘으면 배포하지 않습니다.

## 데이터 갱신

1. 스크래핑 폴더에서 페이지 다시 저장 → `parse_pages.py`, `extract_attachments.py`
2. `python -m deu_agent.ingest`
3. `python eval/run_eval.py`
4. 서버 워커 재시작 (문제가 있으면 `index/current` 링크를 이전 버전으로 되돌림)

## 테스트

```bash
pytest          # OpenAI 호출 없음 (가짜 모델·가짜 임베딩)
```

## 폴더

```text
src/deu_agent/
├── service.py        DeuAgent (백엔드 진입점)
├── config.py         환경변수 (DEU_*)
├── schemas.py        이벤트·응답·레코드 모델
├── lexicon.py        고유명사·동의어·바로가기 링크
├── privacy.py        개인정보 마스킹
├── ingest/           인덱스 빌드 (학사일정·게시판 파서, 청킹)
├── retrieval/        BM25 + 벡터 하이브리드 검색
├── agent/            도구 3개, 프롬프트, 미들웨어, 모의 모델
└── api/              FastAPI 라우터, 이력 저장소, 단독 앱
eval/                 골든셋, 평가 스크립트
tests/                단위·통합 테스트
```
