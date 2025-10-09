from fastapi.testclient import TestClient


def test_study_guide_fallback_to_markdown(client: TestClient, monkeypatch):
    from backend.app.services.embeddings import EmbeddingService, ChatService

    def fake_embed_texts(self, texts):
        return [[0.0] * 3072 for _ in texts]

    def fake_answer_question(self, question: str, context: str) -> str:
        return "# Guide\nSome notes."

    monkeypatch.setattr(EmbeddingService, "embed_texts", fake_embed_texts, raising=True)
    monkeypatch.setattr(ChatService, "answer_question", fake_answer_question, raising=True)

    res = client.post("/api/study/guide", json={"topic": "Test Topic", "topK": 1})
    assert res.status_code == 200, res.text
    data = res.json()
    assert data["markdown"].startswith("# Guide")
    assert isinstance(data["keyTerms"], list)


def test_generate_questions_json_path(client: TestClient, monkeypatch):
    from backend.app.services.embeddings import EmbeddingService, ChatService
    import json

    def fake_embed_texts(self, texts):
        return [[0.0] * 3072 for _ in texts]

    def fake_answer_question(self, question: str, context: str) -> str:
        payload = {"questions": [
            {"type": "short", "question": "What is A?", "answer": "A"},
            {"type": "mcq", "question": "Choose B", "options": ["A","B"], "answer": "B"}
        ]}
        return json.dumps(payload)

    monkeypatch.setattr(EmbeddingService, "embed_texts", fake_embed_texts, raising=True)
    monkeypatch.setattr(ChatService, "answer_question", fake_answer_question, raising=True)

    res = client.post("/api/study/questions", json={"topic": "Test Topic", "topK": 1, "numQuestions": 2})
    assert res.status_code == 200, res.text
    data = res.json()
    assert len(data["questions"]) == 2
    assert data["questions"][0]["type"] in ["short","mcq","explain"]


