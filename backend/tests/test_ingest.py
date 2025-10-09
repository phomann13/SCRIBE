from fastapi.testclient import TestClient


def test_ingest_text_file(client: TestClient, monkeypatch):
    # Mock embeddings to avoid network
    from backend.app.services.embeddings import EmbeddingService

    def fake_embed_texts(self, texts):
        return [[0.0] * 3072 for _ in texts]

    monkeypatch.setattr(EmbeddingService, "embed_texts", fake_embed_texts, raising=True)

    files = {
        "files": ("notes.txt", b"This is a simple test file. It has two sentences.", "text/plain")
    }
    res = client.post("/api/ingest/documents", files=files)
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["numChunks"] >= 1


