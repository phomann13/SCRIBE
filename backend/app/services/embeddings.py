import os
from typing import List

from openai import OpenAI
from pydantic import BaseModel
from dotenv import load_dotenv


load_dotenv()


class EmbeddingService:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is not set")
        self.client = OpenAI(api_key=api_key)
        self.model = os.getenv("EMBEDDING_MODEL", "text-embedding-3-large")

    def embed_texts(self, texts: List[str]) -> List[List[float]]:
        if not texts:
            return []
        response = self.client.embeddings.create(model=self.model, input=texts)
        return [d.embedding for d in response.data]


class ChatService:
    def __init__(self):
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            raise RuntimeError("OPENAI_API_KEY is not set")
        self.client = OpenAI(api_key=api_key)
        self.model = os.getenv("CHAT_MODEL", "gpt-4o-mini")

    def answer_question(self, question: str, context: str) -> str:
        system = (
            "You are SCRIBE, an academic study assistant. Use the provided context to answer questions. "
            "If the context contains relevant information, provide a helpful answer based on that information. "
            "If the context doesn't contain enough information to fully answer the question, say what you can from the context and mention that you may need more specific information. "
            "Only say 'I do not know' if the context is completely irrelevant to the question."
        )
        user = f"Context:\n{context}\n\nQuestion: {question}"
        chat = self.client.chat.completions.create(
            model=self.model,
            messages=[
                {"role": "system", "content": system},
                {"role": "user", "content": user},
            ],
            temperature=0.3,
        )
        return chat.choices[0].message.content or ""


