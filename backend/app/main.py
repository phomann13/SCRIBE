from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from .routers.ingest import router as ingest_router
from .routers.chat import router as chat_router
from .routers.study import router as study_router
from .routers.user import router as user_router
from .routers.admin import router as admin_router


def create_app() -> FastAPI:
    app = FastAPI(title="SCRIBE API", version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(ingest_router, prefix="/api")
    app.include_router(chat_router, prefix="/api")
    app.include_router(study_router, prefix="/api")
    app.include_router(user_router, prefix="/api")
    app.include_router(admin_router, prefix="/api")
    return app


app = create_app()


