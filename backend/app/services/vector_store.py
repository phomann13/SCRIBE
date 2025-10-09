import io
import json
import os
from dataclasses import dataclass
from typing import List

import faiss  # type: ignore
import numpy as np
import pandas as pd
from pydantic import BaseModel
from dotenv import load_dotenv
from pypdf import PdfReader
from docx import Document as DocxDocument
from pptx import Presentation


load_dotenv()


@dataclass
class Chunk:
    text: str
    source: str


class VectorStoreService:
    def __init__(self):
        self.index_path = os.getenv("VECTOR_STORE_PATH", "data/index")
        self.doc_store_path = os.getenv("DOC_STORE_PATH", "data/docs.jsonl")
        self.dimension = 3072  # text-embedding-3-large
        self.index = None
        self._load_index()

    def _load_index(self):
        if os.path.exists(self.index_path):
            self.index = faiss.read_index(self.index_path)
        else:
            self.index = faiss.IndexFlatIP(self.dimension)

    def save(self):
        os.makedirs(os.path.dirname(self.index_path), exist_ok=True)
        faiss.write_index(self.index, self.index_path)

    def add(self, chunks: List[Chunk], embeddings: List[List[float]]):
        if not chunks or not embeddings:
            return
        vectors = np.array(embeddings, dtype=np.float32)
        # Normalize for cosine similarity via inner product
        faiss.normalize_L2(vectors)
        self.index.add(vectors)
        # Append to doc store
        os.makedirs(os.path.dirname(self.doc_store_path), exist_ok=True)
        with open(self.doc_store_path, "a", encoding="utf-8") as f:
            for ch in chunks:
                f.write(json.dumps({"text": ch.text, "source": ch.source}) + "\n")

    def search(self, query_embedding: List[float], top_k: int = 5) -> List[Chunk]:
        if self.index.ntotal == 0:
            return []
        vector = np.array([query_embedding], dtype=np.float32)
        faiss.normalize_L2(vector)
        distances, ids = self.index.search(vector, top_k)
        results: List[Chunk] = []
        # Read doc store lines into list for random access
        if not os.path.exists(self.doc_store_path):
            return []
        with open(self.doc_store_path, "r", encoding="utf-8") as f:
            lines = f.readlines()
        for i in ids[0]:
            if i < 0 or i >= len(lines):
                continue
            obj = json.loads(lines[i])
            results.append(Chunk(text=obj["text"], source=obj["source"]))
        return results

    def parse_to_chunks(self, filename: str, content: bytes) -> List[Chunk]:
        ext = os.path.splitext(filename)[1].lower()
        text = ""
        if ext == ".pdf":
            reader = PdfReader(io.BytesIO(content))
            pages = [p.extract_text() or "" for p in reader.pages]
            text = "\n".join(pages)
        elif ext == ".docx":
            doc = DocxDocument(io.BytesIO(content))
            text = "\n".join([p.text for p in doc.paragraphs])
        elif ext == ".pptx":
            pres = Presentation(io.BytesIO(content))
            slides = []
            for slide in pres.slides:
                parts = []
                for shape in slide.shapes:
                    if hasattr(shape, "text"):
                        parts.append(shape.text)
                slides.append("\n".join(parts))
            text = "\n\n".join(slides)
        elif ext == ".csv":
            try:
                df = pd.read_csv(io.BytesIO(content))
                # Convert DataFrame to readable text format
                text_parts = []
                
                # Add column headers
                text_parts.append("Columns: " + ", ".join(df.columns.tolist()))
                
                # Add data rows as text
                for idx, row in df.iterrows():
                    row_text = f"Row {idx + 1}: " + ", ".join([f"{col}={val}" for col, val in row.items() if pd.notna(val)])
                    text_parts.append(row_text)
                
                text = "\n".join(text_parts)
            except Exception as e:
                # Fallback: treat as text if CSV parsing fails
                try:
                    text = content.decode("utf-8", errors="ignore")
                except Exception:
                    text = ""
        else:
            # Fallback: treat as text
            try:
                text = content.decode("utf-8", errors="ignore")
            except Exception:
                text = ""

        return self._chunk_text(text=text, source=filename)

    def _chunk_text(self, text: str, source: str, max_tokens: int = 800) -> List[Chunk]:
        if not text:
            return []
        # naive sentence split
        paragraphs = [p.strip() for p in text.split("\n") if p.strip()]
        chunks: List[Chunk] = []
        current: List[str] = []
        current_len = 0
        for para in paragraphs:
            words = para.split()
            if current_len + len(words) > max_tokens and current:
                chunks.append(Chunk(text=" ".join(current), source=source))
                current = []
                current_len = 0
            current.extend(words)
            current_len += len(words)
        if current:
            chunks.append(Chunk(text=" ".join(current), source=source))
        return chunks


