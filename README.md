# deu_ai_agent — 동의대 학교생활 안내 AI 에이전트

동의대학교 학생이 학사일정, 시설, 통학버스, 식당, 공지 등 학교생활 정보를 자연어로 물으면, 학교 홈페이지에서 수집한 자료를 근거로 출처와 함께 답하는 LangChain 기반 에이전트 프로젝트입니다. 이 저장소에는 데이터 수집·파싱 스크립트와 에이전트 설계 문서가 들어 있습니다.

## 구성

| 경로 | 설명 |
| --- | --- |
| `saved_pages/` | 브라우저로 저장한 동의대 홈페이지 HTML (폴더 = 홈페이지 메뉴 단계) |
| `excluded_pages/` | 수집 대상에서 제외한 페이지 |
| `attachments/` | 공지에 딸린 첨부파일 (HWP, PDF 등) |
| `manifest.csv` | 저장한 페이지의 원본 URL 목록 |
| `parse_pages.py` | 저장된 HTML을 파싱해 `output/pages.jsonl`, `output/report.csv` 생성 |
| `extract_attachments.py` | 첨부파일(PDF/HWPX/HWP/TXT)에서 텍스트를 추출해 `output/attachments.jsonl` 생성 |
| `카테고리.md` | 정보 분류 체계 |
| `동의대 홈페이지 데이터 수집 가이드 (방법 1 수동 저장 + 파싱).md` | 수집 절차 가이드 |
| `ai_agent/docs/sdd_v1.md` | 에이전트 소프트웨어 설계서 (SDD v1) |
| `src/web/`, `src/api/` | 캠퍼스 AI 검색 프로토타입 (React 화면 + FastAPI 서버). 실행 방법은 [docs/prototype_README.md](docs/prototype_README.md) |

웹과 API를 별도 서비스로 올리는 준비 명령은 저장소 루트에서 `python3 scripts/prepare_release.py`입니다. [배포본 구성과 실행 방법](docs/prototype_README.md#2-웹과-api를-두-서비스로-배포하기)

## 사용법

```bash
pip install -r requirements.txt

python parse_pages.py            # 페이지 파싱 → output/pages.jsonl
python extract_attachments.py    # 첨부 텍스트 추출 → output/attachments.jsonl
```

두 스크립트는 동의대 서버에 접속하지 않고, 이미 저장된 파일만 읽습니다. `attachments.jsonl`의 `page_id`로 `pages.jsonl`과 연결됩니다.

## 설계 요약

- 백엔드: Python (FastAPI 계열)
- LLM: OpenAI (GPT, 임베딩 포함)
- 응답: 스트리밍(SSE)으로 프런트엔드에 전달

자세한 내용은 [ai_agent/docs/sdd_v1.md](ai_agent/docs/sdd_v1.md)를 참고하세요.

## 환경 변수

OpenAI API 키는 프로젝트 루트의 `.env`에 둡니다. `.env`는 `.gitignore`에 포함되어 저장소에 올라가지 않습니다.
