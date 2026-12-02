# 동의대학교 자연어 검색 프로토타입

검색창이나 추천 질문으로 물으면 화면 안의 대화 패널에 답변이 실시간으로 이어서 표시되고, 답변 속 `[1]` 번호와 아래 출처 목록으로 원문을 열 수 있습니다. 홈 화면의 공지사항과 다가오는 학사일정은 팀이 수집한 학교 홈페이지 자료(2026-12-02 수집본)로 채워집니다.

화면과 서버는 팀 에이전트 설계서(`ai_agent/docs/sdd_v1.md`)의 채팅 규격(8.3·8.4절)을 따릅니다. 지금은 LLM 없이 단어 일치로 수집 자료를 찾는 임시 에이전트(`src/api/campus_agent.py`)가 답합니다. 팀 에이전트가 준비되면 서버 한 줄만 바꾸면 됩니다.

## 디렉터리 구조

```
├── README.md                   # 팀 레포 안내
├── PROGRESS.md                 # 프로토타입 작업 인계 메모
├── saved_pages/, manifest.csv, parse_pages.py   # 팀 수집 자료 (4절)
├── ai_agent/                   # 팀 에이전트(deu_agent)와 SDD
├── docs/
│   ├── PRD.md                  # 기획·수용 기준
│   └── prototype_README.md     # 이 문서
└── src/
    ├── web/                    # 프런트엔드: React + Vite (npm 프로젝트)
    │   ├── index.html, styles.css
    │   ├── assets/             # 이미지와 빌드된 app.js
    │   ├── src/                # 화면 소스 (main.jsx, chat.js …)
    │   └── tests/
    └── api/                    # 백엔드: FastAPI (팀 LangChain 에이전트 패키지도 이곳에)
        ├── serve.py            # 서버 진입점, 빌드된 src/web 화면도 함께 제공
        ├── campus_agent.py     # 임시 에이전트 (SDD 채팅 규격)
        ├── campus_demo.py      # 학식 조회, 기존 /api/search 답변
        ├── build_campus_data.py
        ├── data/               # campus.json(수집 자료), demo_search.json(추천 질문·시연 식단)
        └── tests/
```

`src/api/data`의 두 JSON은 서버가 읽고, 프런트도 빌드할 때 함께 묶습니다. 그래서 Vite 개발 서버는 이 폴더만 추가로 읽도록 설정되어 있습니다(`src/web/vite.config.js`).

## 1. 기본 시연 실행하기

프로젝트 루트에서 실행합니다. 아래 명령은 macOS·Linux용이며, Python 3.13에서 확인했습니다.

```bash
python3 -m venv .venv
source .venv/bin/activate
python -m pip install -r src/api/requirements.txt
python src/api/serve.py
```

[로컬 검색 화면](http://127.0.0.1:48732/)을 열고 추천 질문을 눌러 봅니다.

| 질문 | 답이 오는 곳 |
| --- | --- |
| 오늘 학식 뭐야? | 효민생활관 식단표 (학교 서버에서 실시간 조회, 실패하면 저장된 시연 식단) |
| 기말시험 언제야? | 수집된 2026학년도 학사일정 |
| 장학금 공지 보여줘 | 수집된 장학 게시판 목록 |
| 울산 통학버스 몇 시에 출발해? | 수집된 페이지 본문 발췌 |

빌드된 React 화면이 프로젝트에 포함되어 있어 이 서버 하나로 확인할 수 있습니다. `src/web/index.html`을 파일로 직접 열면 서버 없이 시연용 학식 답변만 동작하고, 공지와 학사일정은 그대로 보입니다.

**임시 에이전트의 한계:** 문장을 새로 쓰지 않고 원문을 발췌합니다. “거기 운영시간은?” 같은 후속 질문의 맥락은 이해하지 못합니다. 자료에 없는 주제를 물으면 비슷한 단어가 든 엉뚱한 문단이 나올 수 있습니다.

## 2. 팀 에이전트(deu_agent) 연결하기

[src/api/serve.py](../src/api/serve.py)에서 임시 라우터를 가져오는 줄을 SDD 8.1절의 `build_router`로 바꿉니다. `MyHistoryStore`는 백엔드가 구현한 대화 이력 저장소입니다.

팀 에이전트 패키지(`deu_agent`)는 `src/api/` 안에 두거나 같은 Python 환경에 설치합니다.

```python
# from campus_agent import build_router
from deu_agent import build_router

app.include_router(build_router(history_store=MyHistoryStore()), prefix="/api/chat")
```

화면은 `POST /api/chat/stream`의 SSE 이벤트(`meta` → `status` → `token` → `sources` → `done`, 오류 시 `error`)만 사용하므로 프런트는 고치지 않아도 됩니다. 대화 ID(`session_id`)는 지금은 화면이 만들고, `meta` 이벤트로 다른 값이 오면 그 값을 씁니다.

엔드포인트는 서버를 켠 채 [FastAPI 문서](http://127.0.0.1:48732/docs)나 curl로 확인합니다.

```bash
curl -N -X POST http://127.0.0.1:48732/api/chat/stream \
  -H 'Content-Type: application/json' \
  -d '{"session_id":"test","message":"기말시험 언제야?"}'
curl http://127.0.0.1:48732/api/chat/health
```

## 3. 기존 answer(question) 연결 (팀 확인 전까지 유지)

이전에 합의한 `POST /api/search`도 그대로 남아 있습니다. 검색 화면은 더 이상 이 경로를 쓰지 않으므로, 이 방식으로 만든 함수는 curl이나 FastAPI 문서로 확인합니다.

함수는 질문 문자열 하나를 받고, 답변 문자열 또는 `{"answer": "...", "source_url": "https://..."}` 딕셔너리를 반환합니다. `def`와 `async def`를 모두 지원합니다. [src/api/serve.py](../src/api/serve.py)의 `from campus_demo import demo_answer as answer`를 팀 모듈의 import(예: `from team_chain import answer`)로 바꾸고 서버를 재시작합니다.

```bash
curl -sS -X POST http://127.0.0.1:48732/api/search \
  -H 'Content-Type: application/json' \
  -d '{"question":"효민생활관 식단표 어디서 봐?"}'
```

HTTP 502가 반환되면 서버 터미널에서 함수 실행 오류나 반환 형식 오류를 확인할 수 있습니다.

## 4. 수집 자료 갱신하기

팀 수집 자료(`saved_pages/`, `manifest.csv`, `parse_pages.py`)는 같은 레포 루트에 있습니다. 자료가 바뀌면 최신본을 받고 JSON을 다시 만듭니다. 명령은 프로젝트 루트에서 실행합니다.

```bash
git pull
python -m pip install -r src/api/requirements-dev.txt
python src/api/build_campus_data.py   # → src/api/data/campus.json
(cd src/web && npm run build)         # 화면 번들(src/web/assets/app.js)에 공지·학사일정 반영
```

`build_campus_data.py`는 팀의 `parse_pages.py`로 페이지 본문을 읽습니다. 공지 상세 링크와 학사일정 날짜는 직접 추출하고, 휴대폰·이메일·학번 형태 문자열은 가립니다. 생성된 `src/api/data/campus.json`은 커밋하므로 다시 만들지 않아도 서버와 화면이 동작합니다. JSON의 `source_commit`은 수집 자료를 마지막으로 바꾼 커밋입니다. 서버는 이 파일을 시작할 때 읽으므로 갱신 후 재시작합니다.

## 5. 개발과 검증

프런트와 백엔드는 각자 폴더에서 검사합니다.

```bash
cd src/web
npm ci && npm run dev            # Vite 개발 서버, /api는 FastAPI(48732)로 전달
npm test && npm run lint         # 프런트 테스트·린트

cd ../api
python -m pip install -r requirements-dev.txt
python -B -m unittest            # 서버·데이터 테스트 (tests/)
ruff check .                     # 루트에서 돌리면 import 정렬을 잘못 지적하므로 이 폴더에서 실행
```

추천 질문과 많이 찾는 질문은 [src/api/data/demo_search.json](../src/api/data/demo_search.json)에 있습니다. 바꾸면 `src/api/tests/test_campus_agent.py`가 새 질문마다 출처가 나오는지 확인하므로, 테스트의 기대값도 함께 고칩니다.
