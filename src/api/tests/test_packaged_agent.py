import json
import runpy

import pytest
from deu_agent.retrieval.index import IndexLoadError
from fastapi.testclient import TestClient

from campus_api import ROOT


@pytest.fixture
def startup(monkeypatch, tmp_path):
    # Creating the real clients needs a key. Startup and health must never use the network.
    monkeypatch.setenv("OPENAI_API_KEY", "offline-startup-test")
    monkeypatch.delenv("DEU_MOCK_LLM", raising=False)
    monkeypatch.delenv("DEU_INDEX_DIR", raising=False)
    monkeypatch.delenv("DEU_HISTORY_DB", raising=False)
    monkeypatch.setenv("RAILWAY_VOLUME_MOUNT_PATH", str(tmp_path))
    return lambda: TestClient(runpy.run_path(str(ROOT / "serve.py"))["app"])


def test_railway_entrypoint_loads_installed_agent_and_shipped_index(startup, tmp_path):
    manifest = json.loads((ROOT / "index/manifest.json").read_text())
    with startup() as client:
        response = client.get("/api/chat/health")
        assert response.status_code == 200
        health = response.json()
    assert health["status"] == "ok"
    assert health["chat_model"] and health["chat_model"] != "mock"
    assert health["index_version"] == manifest["version"]
    assert health["embed_model"] == manifest["embed_model"]
    assert health["chunk_count"] == manifest["chunk_count"] > 0
    assert (tmp_path / "chat.sqlite3").is_file()


def test_missing_key_stops_startup(startup, monkeypatch):
    monkeypatch.delenv("OPENAI_API_KEY")
    with pytest.raises(RuntimeError, match="OPENAI_API_KEY"), startup():
        pass


def test_mock_model_stops_startup(startup, monkeypatch):
    monkeypatch.setenv("DEU_MOCK_LLM", "true")
    with pytest.raises(RuntimeError, match="DEU_MOCK_LLM"), startup():
        pass


def test_missing_index_stops_startup(startup, monkeypatch, tmp_path):
    monkeypatch.setenv("DEU_INDEX_DIR", str(tmp_path / "missing"))
    with pytest.raises(IndexLoadError), startup():
        pass


def test_missing_history_config_stops_startup(startup, monkeypatch):
    monkeypatch.delenv("RAILWAY_VOLUME_MOUNT_PATH")
    with pytest.raises(RuntimeError, match="DEU_HISTORY_DB"):
        startup()
