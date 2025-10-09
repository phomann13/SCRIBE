import os
import tempfile
import pytest
from fastapi.testclient import TestClient

from backend.app.main import app


@pytest.fixture(autouse=True)
def set_test_env(monkeypatch):
    with tempfile.TemporaryDirectory() as tmpdir:
        monkeypatch.setenv("VECTOR_STORE_PATH", os.path.join(tmpdir, "index"))
        monkeypatch.setenv("DOC_STORE_PATH", os.path.join(tmpdir, "docs.jsonl"))
        monkeypatch.setenv("OPENAI_API_KEY", "test-key")
        yield


@pytest.fixture()
def client():
    return TestClient(app)


