# 동의대학교 AI 검색 프로토타입

## 완료된 것

- 첫 시안에 맞춰 캠퍼스 검색창, 추천 질문, 여섯 분야 바로가기, 질문·캐릭터·공지 영역을 구현했다. 배경은 시안을 참조해 생성한 이미지다.
- 로컬 서버는 학교 주간식단표의 공개 데이터에서 한국 날짜와 일치하는 점심 메뉴를 조회한다. 파일만 열거나 조회가 실패하면 2026-11-25에 확인한 식단을 사용하며, 해당 날짜를 벗어나면 시연용이라고 표시한다.
- (2026-12-02) 팀 데이터 레포 `daseop-park/deu_ai_agent`를 `deu_ai_agent/` 하위 폴더에 clone했고, 바깥 레포 `.gitignore`에서 제외했다. 현재 레포에 병합하는 안은 기각했다. 다른 프로젝트이고 `.gitignore`·`README.md`·`requirements.txt`가 겹치기 때문이다. → 아래 '레포 통합'으로 대체됨.
- (2026-12-02) **레포 통합:** 사용자 결정으로 바깥 레포를 없애고 프로토타입을 팀 레포에 넣었다. 이 폴더가 이제 팀 레포(`origin` = `daseop-park/deu_ai_agent`)이고, 작업 브랜치는 `feat/campus-search-prototype`(`origin/main` `3f2d1a9`에서 분기)이다.
  - 배치: `src/`·`docs/`·`PROGRESS.md`는 팀 레포 루트에 둔다. 루트 `README.md`는 팀 것을 유지하고 프로토타입 README는 `docs/prototype_README.md`로 옮겼다. `.gitignore`는 두 레포 항목을 합쳤다. 하위 폴더 `web/`에 통째로 넣는 안은 사용자가 고르지 않았다.
  - 바깥 레포 이력(커밋 1개 + 커밋 안 된 구조 변경)은 새 커밋 하나로 넣었다. 원래 `.git`은 `서비스디자인/DEU_web_outer_git_backup_20261202.tar.gz`에 백업했다. `--allow-unrelated-histories`로 이력을 합치는 안은 기각했다. 팀 레포 이력이 지저분해지기 때문이다.
  - `build_campus_data.py`는 이제 레포 루트를 읽는다. `meta.source_commit`은 HEAD 대신 수집 자료(`saved_pages`·`manifest.csv`·`parse_pages.py`)를 마지막으로 바꾼 커밋(`9951266`)이다. 같은 레포 안에서는 HEAD가 커밋마다 바뀌어 재빌드 비교 테스트가 항상 실패하기 때문이다.
- (2026-12-02) `docs/PRD.md` v2를 구현했다. 수용 기준 체크 완료, 구현 중 바뀐 점은 v2 본문에 ‘구현 중’으로 표시했다. (아래 경로는 구조 변경 후 기준)
  - **데이터:** `src/api/build_campus_data.py`가 클론을 읽어 `src/api/data/campus.json`을 만든다. 공지 7개 게시판 74건, 학사일정 65건, 페이지 27개, 검색 조각 191개다. 팀의 `parse_pages.parse_page`를 재사용하고, 공지 링크와 학사일정 날짜(3~12월은 학년도, 1~2월은 다음 해)는 직접 추출한다.
  - **홈 화면:** 공지는 게시판 탭(방향키 이동), 다가오는 학사일정 패널을 추가했다. 추천 질문·많이 찾는 질문은 `src/api/data/demo_search.json`에서 읽고, 분야 바로가기 설명은 수집 범위로 맞췄다.
  - **임시 에이전트 `src/api/campus_agent.py`:** LLM 없이 학식·학사일정·공지·페이지 발췌로 답하고 `[n]` 출처를 단다. SDD 8.3·8.4 규격으로 `/api/chat/stream`(SSE), `/api/chat`, `/api/chat/health`를 제공한다.
  - **채팅 화면:** `src/web/src/chat.js`(SSE 파서·상태·요청)와 `src/web/src/ChatPanel.jsx`. 스트리밍, 출처 링크, 중단, 이어서 질문, 새 대화, 오류와 요청 ID, 오프라인 대체를 지원한다.
  - **검증:** Python 29개, JS 18개 테스트, eslint, ruff 통과. 실제 서버와 Chromium에서 1440·390·320px와 파일 시연, 콘솔 오류 없음을 확인했다(검증 스크립트는 세션 임시 폴더에 있어 남지 않음).
- 결정과 기각한 안
  - 데이터는 빌드 때 JSON으로 만든다. 서버 API로 제공하는 안은 기각했다. 파일로 여는 시연에서 데이터가 보이지 않기 때문이다.
  - 기존 `POST /api/search`와 `answer(question)` 연결은 팀 확인 전까지 유지한다. 화면은 쓰지 않는다. 즉시 삭제하는 안은 기각했다. 팀원이 이 방식으로 작업 중일 수 있기 때문이다.
  - `session_id`는 임시로 프런트가 만든다(`crypto.randomUUID`). `meta.session_id`가 다르면 그 값을 따른다.
  - 학사일정 패널은 보드 아래 전체 폭이다. 첫 시안의 3단 구성을 유지했다.
- (2026-12-02) 디렉터리 구조를 바꿨다: `docs/`(PRD), `src/web/`(React·Vite, 독립 npm 프로젝트), `src/api/`(FastAPI, 팀 LangChain 에이전트 패키지 자리). `git mv`로 옮겨 이력을 유지했다. 옮긴 뒤 Python 29개·JS 18개 테스트, eslint, ruff(`src/api`에서), 번들 동일성, Vite 개발 서버 접근 허용, 브라우저 20개 항목을 다시 확인했다.
  - 공유 데이터(`campus.json`, `demo_search.json`)는 `src/api/data`에 둔다. 데이터를 만들고 검색하는 쪽이 백엔드이기 때문이다. 프런트는 `../../api/data`로 import하고, Vite `server.fs.allow`에 이 폴더만 추가했다. `src/web/src/data`·최상위 `data/` 안은 기각했다.
  - README·PROGRESS는 루트에 둔다. GitHub 첫 화면 노출과 전역 규칙(레포 루트) 때문이다. PRD만 `docs/`로 옮겼다.
  - 루트 폴더 이름(공백 포함)은 사용자 결정으로 유지했다.
  - ruff는 `src/api`에서 실행한다. 루트에서 돌리면 `src/api` 모듈을 외부 패키지로 보고 I001을 낸다. 프로젝트 ruff 설정 파일은 만들지 않았다. 사용자 단위 ruff 설정을 덮어쓰기 때문이다.

## 진행 중인 것

- 팀원이 SDD v1 기준으로 `deu_agent`(LangChain + OpenAI)를 만들고 있다(PR #1로 `ai_agent/`에 1차 반영). 현재 채팅 서버는 임시 에이전트 `campus_agent.build_router`를 쓴다.

## 다음 단계

- 팀 에이전트 패키지를 `src/api/`에 넣고, `src/api/serve.py`의 `from campus_agent import build_router`를 `from deu_agent import build_router`로 바꾼 뒤 백엔드 `HistoryStore`를 넘긴다(README 2절). 프런트는 고치지 않는다.
- 팀이 SDD 규격을 확정하면 `/api/search`·`campus_demo.demo_answer` 경로와 README 3절을 지울지 정한다.
- 자료 갱신(루트에서): `git pull` → `python3 src/api/build_campus_data.py` → `(cd src/web && npm run build)` → 서버 재시작(`docs/prototype_README.md` 4절).
- 실행: `python3 src/api/serve.py` 후 `http://127.0.0.1:48732/`. 검증: `src/web`에서 `npm test`·`npm run lint`, `src/api`에서 `python3 -B -m unittest`·`ruff check .`.
- (2026-12-02) 팀 레포 `feat/campus-search-prototype` 브랜치를 `origin`에 push했다. 팀 README 구성표에 프로토타입 안내 한 줄을 넣었다. PR은 아직 열지 않았다. main에 직접 push하지 않는다.
- 팀 에이전트가 `ai_agent/src/deu_agent`로 `main`에 들어왔다. 연결 시 `src/api/`로 복사할지, `ai_agent`를 설치해 import할지 정해야 한다(README 2절).

## 미결 결정사항

- 팀 에이전트의 모듈 경로·`HistoryStore` 구현, `session_id` 발급 방식(SDD Q1·Q3).
- 기존 `/api/search` 경로 삭제 시점(팀 확인 필요).
- 임시 에이전트는 자료에 없는 주제(예: 성적 확인, 박물관 관람시간)에 비슷한 단어가 든 엉뚱한 문단을 낼 수 있다. 팀 에이전트로 교체하기 전 시연에서는 추천 질문 위주로 보여 주는 것이 안전하다.
