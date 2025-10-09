import os
import shutil
from typing import Optional
from fastapi import APIRouter, HTTPException, Depends
from pydantic import BaseModel
from sqlalchemy.orm import Session

from ..db.session import get_db
from ..models.database import User, Document, ChatSession, ChatMessage, GeneratedContent


router = APIRouter(prefix="/admin", tags=["admin"])


class WipeResponse(BaseModel):
    message: str
    vectorIndexDeleted: bool
    documentStoreDeleted: bool
    databaseRecordsDeleted: int


@router.post("/wipe-all-data", response_model=WipeResponse)
def wipe_all_data(
    confirm: bool = False,
    db: Session = Depends(get_db)
):
    """
    Wipe all data from the system:
    - Vector index (FAISS)
    - Document chunks (JSONL)
    - Database records
    """
    if not confirm:
        raise HTTPException(
            status_code=400, 
            detail="Must set confirm=true to wipe all data"
        )
    
    try:
        # Count database records before deletion
        total_records = (
            db.query(User).count() +
            db.query(Document).count() +
            db.query(ChatSession).count() +
            db.query(ChatMessage).count() +
            db.query(GeneratedContent).count()
        )
        
        # Delete all database records
        db.query(ChatMessage).delete()
        db.query(ChatSession).delete()
        db.query(GeneratedContent).delete()
        db.query(Document).delete()
        db.query(User).delete()
        db.commit()
        
        # Delete vector index file
        vector_index_path = os.getenv("VECTOR_STORE_PATH", "backend/data/index")
        vector_deleted = False
        if os.path.exists(vector_index_path):
            os.remove(vector_index_path)
            vector_deleted = True
        
        # Delete document store file
        doc_store_path = os.getenv("DOC_STORE_PATH", "backend/data/docs.jsonl")
        doc_store_deleted = False
        if os.path.exists(doc_store_path):
            os.remove(doc_store_path)
            doc_store_deleted = True
        
        return WipeResponse(
            message="All data has been wiped successfully",
            vectorIndexDeleted=vector_deleted,
            documentStoreDeleted=doc_store_deleted,
            databaseRecordsDeleted=total_records
        )
        
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to wipe data: {str(err)}")


@router.post("/wipe-user-data/{session_id}", response_model=WipeResponse)
def wipe_user_data(
    session_id: str,
    confirm: bool = False,
    db: Session = Depends(get_db)
):
    """
    Wipe data for a specific user session
    """
    if not confirm:
        raise HTTPException(
            status_code=400, 
            detail="Must set confirm=true to wipe user data"
        )
    
    try:
        user = db.query(User).filter(User.session_id == session_id).first()
        if not user:
            raise HTTPException(status_code=404, detail="User not found")
        
        # Count records before deletion
        total_records = (
            db.query(Document).filter(Document.user_id == user.id).count() +
            db.query(ChatSession).filter(ChatSession.user_id == user.id).count() +
            db.query(ChatMessage).join(ChatSession).filter(ChatSession.user_id == user.id).count() +
            db.query(GeneratedContent).filter(GeneratedContent.user_id == user.id).count()
        )
        
        # Delete user's data
        db.query(ChatMessage).join(ChatSession).filter(ChatSession.user_id == user.id).delete()
        db.query(ChatSession).filter(ChatSession.user_id == user.id).delete()
        db.query(GeneratedContent).filter(GeneratedContent.user_id == user.id).delete()
        db.query(Document).filter(Document.user_id == user.id).delete()
        db.query(User).filter(User.id == user.id).delete()
        db.commit()
        
        return WipeResponse(
            message=f"User data for session {session_id} has been wiped",
            vectorIndexDeleted=False,  # Vector index is shared, not user-specific
            documentStoreDeleted=False,  # Document store is shared
            databaseRecordsDeleted=total_records
        )
        
    except Exception as err:
        db.rollback()
        raise HTTPException(status_code=500, detail=f"Failed to wipe user data: {str(err)}")


@router.get("/data-stats")
def get_data_stats(db: Session = Depends(get_db)):
    """
    Get statistics about stored data
    """
    try:
        vector_index_path = os.getenv("VECTOR_STORE_PATH", "backend/data/index")
        doc_store_path = os.getenv("DOC_STORE_PATH", "backend/data/docs.jsonl")
        
        stats = {
            "users": db.query(User).count(),
            "documents": db.query(Document).count(),
            "chatSessions": db.query(ChatSession).count(),
            "chatMessages": db.query(ChatMessage).count(),
            "generatedContent": db.query(GeneratedContent).count(),
            "vectorIndexExists": os.path.exists(vector_index_path),
            "documentStoreExists": os.path.exists(doc_store_path),
            "vectorIndexSize": os.path.getsize(vector_index_path) if os.path.exists(vector_index_path) else 0,
            "documentStoreSize": os.path.getsize(doc_store_path) if os.path.exists(doc_store_path) else 0,
        }
        
        return stats
        
    except Exception as err:
        raise HTTPException(status_code=500, detail=f"Failed to get stats: {str(err)}")
