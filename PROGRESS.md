# 동의대학교 AI 검색 프로토타입

## 완료된 것

- (2026-12-07) Railway 웹을 Next.js App Router로 전환했다. 화면용 데이터는 FastAPI의 `GET /api/web-data`가 제공하고, Next는 요청 시점에 데이터를 읽는다. 웹 단독 복사본에서 설치와 빌드가 성공했고 빌드 중 API 호출은 0건이었다. API 31개·웹 단위 19개·브라우저 5개 테스트가 통과했다. 프로덕션 웹을 거쳐 `curl -N`으로 시연 에이전트 토큰 19개가 종료 이벤트 전에 도착하는 것을 확인했다. 이전 정적 웹 패키징과 Caddy는 제거했고 API 릴리스 준비 명령은 유지했다.
- (2026-12-07) `python3 scripts/prepare_release.py`가 독립적으로 업로드할 `src/web`과 `src/api`를 만든다. 에이전트 원본은 팀의 `ai_agent/`에 유지하고, 릴리스에는 wheel과 현재 버전의 인덱스 실파일만 포함한다. API는 SQLite 영속 경로를 입력받는다. 웹은 공유 JSON을 빌드 때 묶고 같은 도메인의 `/api/*`를 호출한다.
- (2026-12-07) 저장소 밖의 새 가상환경에서 `deu-agent` 0.1.0과 `v20261207` 인덱스를 검증했다. 로컬 모의 모델·임베딩 서버와 Caddy를 통해 답변 종료 전 토큰 수신, 출처, API 재시작 뒤 이전 대화 전달, Chromium의 API 오류 표시를 확인했다. API 30개, 에이전트 46개, 웹 단위 19개, 브라우저 3개가 통과했다.

- (2026-12-07) 첫 질문을 보내면 대화 화면으로 전환한다. 후속 질문 입력창은 하단에 고정하고 읽던 위치를 보존한다. 본문 인용은 바로 열 수 있고, 전체 출처는 답변별로 펼친다. 기존 홈 내 대화 패널은 검색창이 중복되고 모바일에서 입력창이 화면 밖으로 밀려 교체했다. PRD 4절에 반영했고, Chromium 320·390·1440px에서 검증했다.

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

- Railway 배포 전 로컬 검증을 마쳤다. 공개 웹 도메인에서의 검증은 배포 후 진행한다.

## 다음 단계

- Railway에서 API를 먼저 배포한 뒤 웹의 `API_INTERNAL_URL`과 대상 포트 8080을 설정하고 배포한다. 공개 도메인의 홈·학식·채팅 스트림을 확인한다. 설정값은 `docs/prototype_README.md` 2절에 있다.
- 팀이 SDD 규격을 확정하면 `/api/search`·`campus_demo.demo_answer` 경로와 README 3절을 지울지 정한다.
- 자료 갱신 시 `python3 src/api/build_campus_data.py`를 실행하고 API를 재시작한다. 로컬에서는 `python3 src/api/serve.py`와 `src/web`의 `npm run dev`를 함께 실행한다.

## 미결 결정사항

- 운영 API의 대화 이력용 영속 디스크 마운트 위치.
- 기존 `/api/search` 경로 삭제 시점(팀 확인 필요).
- 임시 에이전트는 자료에 없는 주제(예: 성적 확인, 박물관 관람시간)에 비슷한 단어가 든 엉뚱한 문단을 낼 수 있다. 팀 에이전트로 교체하기 전 시연에서는 추천 질문 위주로 보여 주는 것이 안전하다.
