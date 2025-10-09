from typing import List, Optional
import uuid
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..services.vector_store import VectorStoreService
from ..services.embeddings import EmbeddingService
from ..services.embeddings import ChatService
from ..db.session import get_db
from ..models.database import User, ChatSession, ChatMessage


router = APIRouter(prefix="/chat", tags=["chat"])


class ChatRequest(BaseModel):
    message: str
    topK: int = 10  # Increased from 5 to 10 for better context
    sessionId: Optional[str] = None


class ChatResponse(BaseModel):
    answer: str
    sources: List[str]
    sessionId: str


@router.post("/query", response_model=ChatResponse)
def chat_query(
    body: ChatRequest,
    db: Session = Depends(get_db)
):
    try:
        # Get or create user session
        session_id = body.sessionId or str(uuid.uuid4())
        
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            user = User(session_id=session_id)
            db.add(user)
            db.flush()
        
        # Get or create chat session
        chat_session = db.query(ChatSession).filter(
            ChatSession.user_id == user.id
        ).order_by(ChatSession.last_activity.desc()).first()
        
        if not chat_session:
            chat_session = ChatSession(user_id=user.id)
            db.add(chat_session)
            db.flush()
        
        # Update chat session activity
        chat_session.last_activity = datetime.utcnow()
        
        vector_service = VectorStoreService()
        embedding_service = EmbeddingService()
        query_embedding = embedding_service.embed_texts([body.message])[0]
        neighbors = vector_service.search(query_embedding=query_embedding, top_k=body.topK)
        context = "\n\n".join([n.text for n in neighbors])
        
        # Debug: Log context length and preview
        print(f"Retrieved {len(neighbors)} chunks for query: '{body.message}'")
        print(f"Context length: {len(context)} characters")
        print(f"Context preview: {context[:200]}...")
        
        chat = ChatService()
        answer = chat.answer_question(question=body.message, context=context)
        sources = [n.source for n in neighbors]
        
        # Save messages to database
        user_message = ChatMessage(
            session_id=chat_session.id,
            message_type="user",
            content=body.message
        )
        assistant_message = ChatMessage(
            session_id=chat_session.id,
            message_type="assistant",
            content=answer,
            sources=sources
        )
        
        db.add(user_message)
        db.add(assistant_message)
        db.commit()
        
        return ChatResponse(answer=answer, sources=sources, sessionId=session_id)
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=str(err))


