"""스크래핑 폴더의 실제 데이터로 인덱스 빌드 (가짜 임베딩). 데이터가 없으면 건너뜀."""

import json
from datetime import date
from pathlib import Path

import pytest
from langchain_core.embeddings import DeterministicFakeEmbedding

from deu_agent.config import PACKAGE_ROOT
from deu_agent.ingest.pipeline import build_index

DATA_ROOT = PACKAGE_ROOT.parent
PAGES = DATA_ROOT / "output" / "pages.jsonl"
ATTACH = DATA_ROOT / "output" / "attachments.jsonl"

pytestmark = pytest.mark.skipif(not PAGES.exists(), reason="output/pages.jsonl 없음 (parse_pages.py 먼저 실행)")


@pytest.fixture(scope="module")
def built(tmp_path_factory) -> tuple[dict, Path]:
    out = tmp_path_factory.mktemp("idx") / "vreal"
    manifest = build_index(
        data_root=DATA_ROOT,
        pages_path=PAGES,
        attachments_path=ATTACH,
        out_dir=out,
        embeddings=DeterministicFakeEmbedding(size=32),
        embed_model_name="fake",
    )
    return manifest, out


def test_manifest_counts(built):
    m, _ = built
    assert m["chunk_count"] > 60
    assert m["doc_types"].get("calendar_summary", 0) >= 10
    assert m["schedule_count"] >= 60
    assert m["notice_count"] >= 100
    assert m["schedule_range"][0] == "2026-03-01"
    assert m["schedule_range"][1].startswith("2027-02")


def test_schedule_has_finals_and_winter_events_in_right_year(built):
    _, out = built
    events = json.loads((out / "schedule.json").read_text(encoding="utf-8"))
    by_title = {(e["title"], e["start"]): e for e in events}
    assert ("기말시험", "2026-12-15") in by_title
    assert by_title[("기말시험", "2026-12-15")]["end"] == "2026-12-21"
    assert ("신정", "2027-01-01") in by_title
    assert not any(e["title"] == "신정" and e["start"].startswith("2026-12") for e in events)


def test_notice_urls_are_detail_links(built):
    _, out = built
    notices = json.loads((out / "notices.json").read_text(encoding="utf-8"))
    general = [n for n in notices if n["board_group"] == "공지사항" and n["board"] == "일반"]
    assert general and all("articleNo=" in n["url"] and "offset" not in n["url"] for n in general)
    assert {n["board"] for n in notices} >= {"일반", "장학", "채용", "기숙사", "동의TODAY"}


def test_chunks_have_breadcrumb_header_and_metadata(built):
    _, out = built
    rows = [json.loads(line) for line in (out / "chunks.jsonl").open(encoding="utf-8")]
    dining = [r for r in rows if r["metadata"]["page_id"] == "편의_복지_교내식당"]
    assert dining and dining[0]["text"].startswith("[대학생활 > 편의_복지 > 교내식당]")
    assert dining[0]["metadata"]["url"] == "https://www.deu.ac.kr/www/deu-dining-hall.do"
    assert date.fromisoformat(dining[0]["metadata"]["collected_at"])
    attach = [r for r in rows if r["metadata"]["doc_type"] == "attachment"]
    if ATTACH.exists():
        assert attach and all(r["metadata"]["attachment_name"] for r in attach)
