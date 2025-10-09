from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
import os
from dotenv import load_dotenv
from ..models.database import Base


load_dotenv()


def create_db_session_factory():
    # Use absolute path for SQLite database
    db_path = os.path.abspath("data/app.db")
    database_url = os.getenv("DATABASE_URL", f"sqlite:///{db_path}")
    connect_args = {"check_same_thread": False} if database_url.startswith("sqlite") else {}
    engine = create_engine(database_url, echo=False, future=True, connect_args=connect_args)
    
    # Create tables if they don't exist
    Base.metadata.create_all(bind=engine)
    
    return sessionmaker(bind=engine, autoflush=False, autocommit=False)


def get_db():
    """Dependency to get database session"""
    SessionLocal = create_db_session_factory()
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


