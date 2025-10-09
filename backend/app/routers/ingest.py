from typing import List
import uuid
from datetime import datetime

from fastapi import APIRouter, UploadFile, File, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..services.vector_store import VectorStoreService
from ..services.embeddings import EmbeddingService
from ..db.session import get_db
from ..models.database import User, Document


router = APIRouter(prefix="/ingest", tags=["ingest"])


class IngestResponse(BaseModel):
    numChunks: int
    sessionId: str


@router.post("/documents", response_model=IngestResponse)
async def ingest_documents(
    files: List[UploadFile] = File(...),
    session_id: str = None,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        if not session_id:
            session_id = str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()  # Get the user ID
        
        embedding_service = EmbeddingService()
        vector_service = VectorStoreService()
        total_chunks = 0
        
        for f in files:
            content = await f.read()
            chunks = vector_service.parse_to_chunks(filename=f.filename, content=content)
            if not chunks:
                continue
                
            embeddings = embedding_service.embed_texts([c.text for c in chunks])
            vector_service.add(chunks=chunks, embeddings=embeddings)
            total_chunks += len(chunks)
            
            # Save document metadata
            doc = Document(
                user_id=user.id,
                filename=f.filename,
                file_size=len(content),
                file_type=f.content_type or "unknown",
                num_chunks=len(chunks)
            )
            db.add(doc)
        
        vector_service.save()
        db.commit()
        
        return IngestResponse(numChunks=total_chunks, sessionId=session_id)
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


