# 동의대학교 자연어 검색 프로토타입

검색창이나 추천 질문으로 물으면 화면 안의 대화 패널에 답변이 실시간으로 이어서 표시되고, 답변 속 `[1]` 번호와 아래 출처 목록으로 원문을 열 수 있습니다. 홈 화면의 공지사항과 다가오는 학사일정은 팀이 수집한 학교 홈페이지 자료(2026-12-02 수집본)로 채워집니다.

Next.js(App Router)가 홈 요청을 받으면 FastAPI의 `GET /api/web-data`에서 화면 데이터를 읽어 React 컴포넌트에 전달합니다. 브라우저가 보내는 `/api/*` 요청은 Next 서버가 같은 경로로 FastAPI에 전달합니다. 데이터 원본은 `src/api/data/`에 있습니다.

## 1. 로컬 실행

Node.js 22.13 이상과 Python 3.11 이상이 필요합니다. 저장소 루트에서 터미널 두 개를 엽니다.

**터미널 1 · FastAPI**

```bash
python3 -m venv .venv
source .venv/bin/activate
export DEU_HISTORY_DB="$PWD/.venv/chat.sqlite3"
cd src/api
python -m pip install -r requirements-dev.txt
python serve.py
```

실행 전 셸에 `OPENAI_API_KEY`를 설정합니다. 기본 주소는 `http://127.0.0.1:8000`입니다. `serve:app`은 배포본의 `deu-agent`와 검색 인덱스를 사용하며 필수 설정이 없으면 시작에 실패합니다.

**터미널 2 · Next.js**

```bash
cd src/web
npm ci
npm run dev
```

[로컬 웹](http://localhost:3000/)에서 질문을 입력합니다. API가 다른 주소에서 실행 중이면 웹 프로세스에 `API_INTERNAL_URL`을 설정합니다. 프로덕션 모드는 `npm run build` 후 `npm start`로 실행하며 기본 포트는 8080입니다.

홈은 접속할 때 추천 질문·안내 링크·시연 식단과 공지·학사일정을 받습니다. Next 서버는 성공한 응답을 60초간 재사용하며, 자료를 가져올 수 없으면 홈에 안내와 검색창을 표시합니다. 열린 페이지에서 연결이 끊기면 이미 받은 데이터로 오프라인 답변을 표시할 수 있습니다.

## 2. Railway 배포

`luminous-rebirth` 프로젝트의 각 서비스에 다음 값을 설정합니다.

| 설정 | web | api |
|---|---|---|
| Root Directory | `/src/web` | `/src/api` |
| 빌드 | Railpack, `npm run build` | Railpack, `requirements.txt` |
| Start Command | `npm start` | `uvicorn serve:app --host :: --port $PORT` |
| `PORT` | `8080` (공개 도메인 대상 포트도 8080) | `8000` |

web 서비스에 **서버 전용** 변수 `API_INTERNAL_URL`을 추가합니다. Railway 변수 값은 아래 줄 전체입니다.

```text
http://${{api.RAILWAY_PRIVATE_DOMAIN}}:${{api.PORT}}
```

이 프로젝트에서 해석되는 주소는 `http://api.railway.internal:8000`입니다. web의 기존 `API_UPSTREAM`, `WEB_ADDRESS`, `API_URL` 변수는 삭제할 수 있습니다. 빌드 단계에는 API 연결이 필요하지 않습니다.

API에 새 `/api/web-data`가 배포된 후 웹을 배포합니다. 웹 도메인의 `/api/web-data`에서 `demo`와 `campus`가 내려오는지, `/api/chat/health`가 응답하는지 확인합니다. SSE는 Next Route Handler가 본문 스트림을 바로 전달하며 Next 응답 압축은 꺼져 있습니다.

### 실제 에이전트 설정

API는 `vendor/`에 포함된 wheel을 설치하고 `index/`의 검색 인덱스를 로드합니다. Railpack 설치 단계는 wheel을 먼저 복사합니다. 배포 시 원본 `ai_agent/`나 인덱스 재생성은 필요하지 않습니다.

- API 서비스 변수에 `OPENAI_API_KEY`를 저장하고 영속 볼륨을 연결합니다. 기본 SQLite 위치는 `$RAILWAY_VOLUME_MOUNT_PATH/chat.sqlite3`입니다. 기존 이력을 사용하려면 `DEU_HISTORY_DB`를 해당 볼륨의 기존 파일 경로로 설정합니다.
- 패키지·키·저장 경로·인덱스가 빠지거나 `DEU_MOCK_LLM=true`이면 기동에 실패합니다. `DEU_INDEX_DIR`로 인덱스를 바꿀 경우 임베딩 모델과 일치하는 완전한 인덱스가 필요합니다.
- 배포 검증은 공개 웹의 `/api/chat/health`에서 모델과 인덱스 버전을 확인한 뒤 실제 질문을 보냅니다. `/api/chat/stream`의 `done.usage`에 입력·출력 토큰이 모두 기록되고 답변에 학교 자료 출처가 오는지 확인합니다.

에이전트나 인덱스를 갱신할 때는 저장소 루트에서 아래 명령으로 배포 파일을 다시 만듭니다. 휠 버전을 올렸다면 먼저 `src/api/requirements.txt`의 파일명을 맞추고 이전 버전의 휠은 제거합니다. 검증한 wheel과 인덱스를 같은 커밋에 포함합니다.

```bash
release_dir=$(mktemp -d)
python3 scripts/prepare_release.py --output "$release_dir/release"
cp -R "$release_dir/release/src/api/vendor/." src/api/vendor/
cp -R "$release_dir/release/src/api/index/." src/api/index/
```

준비 명령은 로컬의 `ai_agent/index/current`를 우선 사용하고 새 체크아웃에서는 커밋된 `src/api/index`를 사용합니다. 다른 인덱스를 배포하려면 `--index`에 경로를 지정합니다.

## 3. 기존 answer(question) 연결 (팀 확인 전까지 유지)

이전에 합의한 `POST /api/search`도 그대로 남아 있습니다. 검색 화면은 더 이상 이 경로를 쓰지 않으므로, 이 방식으로 만든 함수는 curl이나 FastAPI 문서로 확인합니다.

함수는 질문 문자열 하나를 받고, 답변 문자열 또는 `{"answer": "...", "source_url": "https://..."}` 딕셔너리를 반환합니다. `def`와 `async def`를 모두 지원합니다. [src/api/serve.py](../src/api/serve.py)의 `from campus_demo import demo_answer as answer`를 팀 모듈의 import(예: `from team_chain import answer`)로 바꾸고 서버를 재시작합니다.

```bash
curl -sS -X POST http://127.0.0.1:8000/api/search \
  -H 'Content-Type: application/json' \
  -d '{"question":"효민생활관 식단표 어디서 봐?"}'
```

HTTP 502가 반환되면 서버 터미널에서 함수 실행 오류나 반환 형식 오류를 확인할 수 있습니다.

## 4. 수집 자료 갱신하기

팀 수집 자료(`saved_pages/`, `manifest.csv`, `parse_pages.py`)는 같은 레포 루트에 있습니다. 자료가 바뀌면 최신본을 받고 JSON을 다시 만듭니다. 명령은 프로젝트 루트에서 실행합니다.

```bash
git pull
(cd src/api && python -m pip install -r requirements-dev.txt)
python src/api/build_campus_data.py   # → src/api/data/campus.json
```

`build_campus_data.py`는 팀의 `parse_pages.py`로 페이지 본문을 읽습니다. 공지 상세 링크와 학사일정 날짜는 직접 추출하고, 휴대폰·이메일·학번 형태 문자열은 가립니다. 생성된 `src/api/data/campus.json`은 커밋하므로 다시 만들지 않아도 서버와 화면이 동작합니다. JSON의 `source_commit`은 수집 자료를 마지막으로 바꾼 커밋입니다. 서버는 이 파일을 시작할 때 읽으므로 갱신 후 재시작합니다.

## 5. 개발과 검증

프런트와 백엔드는 각자 폴더에서 검사합니다.

```bash
cd src/web
npm ci
npm run build                    # src/web만으로 Next 빌드
npm test && npm run lint         # 프런트 테스트·린트
npx playwright install chromium  # 브라우저 테스트 최초 1회
npm run test:browser             # 320·390·1440px 채팅 회귀 테스트

cd ../api
python -m pip install -r requirements-dev.txt
python -m pytest tests           # 서버·데이터 테스트
ruff check .                     # 루트에서 돌리면 import 정렬을 잘못 지적하므로 이 폴더에서 실행
```

추천 질문과 많이 찾는 질문은 [src/api/data/demo_search.json](../src/api/data/demo_search.json)에 있습니다. 바꾸면 `src/api/tests/test_campus_agent.py`가 새 질문마다 출처가 나오는지 확인하므로, 테스트의 기대값도 함께 고칩니다.
