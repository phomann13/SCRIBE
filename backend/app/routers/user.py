from typing import List, Optional
from datetime import datetime

from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..db.session import get_db
from ..models.database import User, Document, ChatSession, ChatMessage, GeneratedContent


router = APIRouter(prefix="/user", tags=["user"])


class UserProfile(BaseModel):
    sessionId: str
    createdAt: datetime
    numDocuments: int
    numChatSessions: int
    numGeneratedContent: int


class DocumentInfo(BaseModel):
    id: int
    filename: str
    fileSize: int
    fileType: str
    uploadDate: datetime
    numChunks: int


class ChatHistory(BaseModel):
    id: int
    createdAt: datetime
    lastActivity: datetime
    messageCount: int


class GeneratedContentInfo(BaseModel):
    id: int
    contentType: str
    topic: str
    createdAt: datetime
    content: dict  # Include the actual content


@router.get("/profile/{session_id}", response_model=UserProfile)
def get_user_profile(session_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    num_docs = db.query(Document).filter(Document.user_id == user.id).count()
    num_chats = db.query(ChatSession).filter(ChatSession.user_id == user.id).count()
    num_generated = db.query(GeneratedContent).filter(GeneratedContent.user_id == user.id).count()
    
    return UserProfile(
        sessionId=user.session_id,
        createdAt=user.created_at,
        numDocuments=num_docs,
        numChatSessions=num_chats,
        numGeneratedContent=num_generated
    )


@router.get("/documents/{session_id}", response_model=List[DocumentInfo])
def get_user_documents(session_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    documents = db.query(Document).filter(Document.user_id == user.id).order_by(Document.upload_date.desc()).all()
    
    return [
        DocumentInfo(
            id=doc.id,
            filename=doc.filename,
            fileSize=doc.file_size,
            fileType=doc.file_type,
            uploadDate=doc.upload_date,
            numChunks=doc.num_chunks
        )
        for doc in documents
    ]


@router.get("/chat-history/{session_id}", response_model=List[ChatHistory])
def get_chat_history(session_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    chat_sessions = db.query(ChatSession).filter(ChatSession.user_id == user.id).order_by(ChatSession.last_activity.desc()).all()
    
    result = []
    for session in chat_sessions:
        message_count = db.query(ChatMessage).filter(ChatMessage.session_id == session.id).count()
        result.append(ChatHistory(
            id=session.id,
            createdAt=session.created_at,
            lastActivity=session.last_activity,
            messageCount=message_count
        ))
    
    return result


@router.get("/generated-content/{session_id}", response_model=List[GeneratedContentInfo])
def get_generated_content(session_id: str, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    content = db.query(GeneratedContent).filter(GeneratedContent.user_id == user.id).order_by(GeneratedContent.created_at.desc()).all()
    
    return [
        GeneratedContentInfo(
            id=item.id,
            contentType=item.content_type,
            topic=item.topic,
            createdAt=item.created_at,
            content=item.content
        )
        for item in content
    ]


@router.get("/chat-messages/{session_id}/{chat_session_id}")
def get_chat_messages(session_id: str, chat_session_id: int, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.session_id == session_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    
    chat_session = db.query(ChatSession).filter(
        ChatSession.id == chat_session_id,
        ChatSession.user_id == user.id
    ).first()
    if not chat_session:
        raise HTTPException(status_code=404, detail="Chat session not found")
    
    messages = db.query(ChatMessage).filter(ChatMessage.session_id == chat_session_id).order_by(ChatMessage.created_at).all()
    
    return [
        {
            "id": msg.id,
            "type": msg.message_type,
            "content": msg.content,
            "sources": msg.sources,
            "createdAt": msg.created_at
        }
        for msg in messages
    ]
