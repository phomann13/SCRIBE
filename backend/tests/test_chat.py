from fastapi.testclient import TestClient


def test_chat_query_with_empty_index(client: TestClient, monkeypatch):
    # Mock embeddings
    from backend.app.services.embeddings import EmbeddingService, ChatService

    def fake_embed_texts(self, texts):
        return [[0.0] * 3072 for _ in texts]

    def fake_answer_question(self, question: str, context: str) -> str:
        return "No context available."

    monkeypatch.setattr(EmbeddingService, "embed_texts", fake_embed_texts, raising=True)
    monkeypatch.setattr(ChatService, "answer_question", fake_answer_question, raising=True)

    res = client.post("/api/chat/query", json={"message": "What is X?", "topK": 3})
    assert res.status_code == 200, res.text
    data = res.json()
    assert "answer" in data
    assert isinstance(data["sources"], list)


