# 동의대학교 자연어 검색 프로토타입

검색창이나 추천 질문으로 물으면 화면 안의 대화 패널에 답변이 실시간으로 이어서 표시되고, 답변 속 `[1]` 번호와 아래 출처 목록으로 원문을 열 수 있습니다. 홈 화면의 공지사항과 다가오는 학사일정은 팀이 수집한 학교 홈페이지 자료(2026-12-02 수집본)로 채워집니다.

운영 API는 팀의 `deu-agent` 패키지를 설치해 대화와 출처를 SSE로 제공합니다. 로컬 통합 서버는 패키지를 설치하지 않은 경우 키워드 기반 시연 에이전트를 사용합니다. 두 서비스의 배포 방법은 2절에 있습니다.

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

## 2. 웹과 API를 두 서비스로 배포하기

### 저장소에서 배포본 만들기

Python 3.11 이상(pip 포함)과 Node.js 22.12 이상 및 npm이 있는 환경에서 다음 명령을 실행합니다.

```bash
python3 scripts/prepare_release.py
```

명령이 출력하는 두 경로가 각각 업로드할 디렉터리입니다.

| 업로드할 디렉터리 | 내용 | 호스트에서 할 일 |
|---|---|---|
| `dist/<릴리스>/src/web/` | `public/` 안의 HTML·CSS·이미지·JS, 같은 도메인 연결용 Caddyfile | 정적 루트를 `public/`로 지정하고 `/api/*`를 API로 전달 |
| `dist/<릴리스>/src/api/` | FastAPI 앱, 에이전트 wheel, `requirements.txt`, 검색 인덱스, 기존 검색 API용 데이터 | Python 의존성 설치, 영속 디스크 연결, Uvicorn 실행 |

기본 인덱스는 `ai_agent/index/current`가 가리키는 버전입니다. 인덱스는 Git 추적 대상에서 제외되어 있으므로 새 체크아웃이나 CI에서는 검증한 인덱스를 먼저 복원합니다. `--index /path/to/vYYYYMMDD`로 버전을 고를 수 있습니다. 새 인덱스 생성과 평가 방법은 [에이전트 안내](../ai_agent/README.md)를 따릅니다.

에이전트 코드는 `ai_agent/`에서 수정하고 준비 명령을 다시 실행합니다. 빌드는 기존 SQLite와 키 파일을 복사하지 않습니다. 각 릴리스에 별도 경로가 생겨 이전 웹·API 쌍으로 되돌릴 수 있습니다.

### API 호스트

Python 3.11 이상을 사용합니다. `OPENAI_API_KEY`는 호스트의 시크릿 설정에 넣고, `DEU_HISTORY_DB`는 영속 디스크에 있는 SQLite 파일 경로로 지정합니다(예: `/var/data/deu/chat.sqlite3`). SQLite가 같은 디렉터리에 WAL 파일도 쓰므로 디렉터리 단위로 마운트합니다. 단일 인스턴스·단일 워커로 시작합니다. 기본 검색 경로는 API 폴더의 `index/`이며 `DEU_INDEX_DIR`로 변경할 수 있습니다.

API 배포본 루트에서 설치 명령과 시작 명령을 실행합니다.

```bash
python -m pip install -r requirements.txt
python -m uvicorn campus_api:create_app --factory --host 0.0.0.0 --port "${PORT:-8000}"
```

### 웹 호스트

정적 호스팅에서는 `public/`를 게시하고, 호스트의 프록시 설정으로 `/api/*`의 메서드·전체 경로·요청 본문을 API 서비스에 전달합니다. 응답은 `text/event-stream`을 버퍼링하지 않고 흘려보내야 합니다. Node.js는 배포 준비 환경에서만 필요합니다.

Caddy를 쓰는 경우에는 웹 배포본 루트에서 다음처럼 실행합니다. `api:8000`은 웹 호스트에서 접근 가능한 API 주소로 바꿉니다. 기본 웹 리슨 주소는 `:8080`이며 `WEB_ADDRESS`로 도메인 또는 포트를 지정할 수 있습니다.

```bash
API_UPSTREAM=api:8000 caddy run --config Caddyfile
```

### 배포 후 확인

1. 웹 도메인의 `/api/chat/health`에서 `index_version`, `embed_model`, `chat_model`이 배포한 값인지 확인합니다.
2. 웹에서 질문을 보내고 답변이 완성되기 전에 첫 글자가 나타나는지, 답변의 출처를 열 수 있는지 확인합니다. 배포 모드에서 API에 연결할 수 없으면 화면에 오류가 표시됩니다.
3. 첫 답변이 끝나면 API를 재시작하고 같은 브라우저 대화에서 후속 질문을 보냅니다. 같은 세션의 이력이 유지되는지 확인합니다.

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
npx playwright install chromium  # 브라우저 테스트 최초 1회
npm run test:browser             # 320·390·1440px 채팅 회귀 테스트

cd ../api
python -m pip install -r requirements-dev.txt
python -B -m unittest            # 서버·데이터 테스트 (tests/)
ruff check .                     # 루트에서 돌리면 import 정렬을 잘못 지적하므로 이 폴더에서 실행
```

추천 질문과 많이 찾는 질문은 [src/api/data/demo_search.json](../src/api/data/demo_search.json)에 있습니다. 바꾸면 `src/api/tests/test_campus_agent.py`가 새 질문마다 출처가 나오는지 확인하므로, 테스트의 기대값도 함께 고칩니다.
