"""The MedInfo Copilot API: application start-up, the health route and the routers."""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config
from .api import access as access_routes, activity, documents as document_routes
from .retrieval.index import index
from .store import access as access_store, connection, documents

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
FRONTEND_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    missing = config.access_settings_missing()
    if missing:
        raise RuntimeError(f"Set {', '.join(missing)} in backend/.env before starting the API.")
    connection.create_tables()
    access_store.create_table()
    if index.uses_embeddings:
        index.embedder.warm_up()  # a missing model stops the start-up here, with its own error
    index.reload()
    yield


app = FastAPI(title="MedInfo Copilot", version="0.1.0", lifespan=lifespan)
app.add_middleware(CORSMiddleware, allow_origins=FRONTEND_ORIGINS, allow_methods=["*"],
                   allow_headers=["*"])
app.include_router(access_routes.router)
app.include_router(document_routes.router)
app.include_router(activity.router)


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "api_key_configured": config.api_key_configured(),
        "model": config.MODEL,
        "retriever": config.RETRIEVER,
        "embedding_model": config.EMBEDDING_MODEL if index.uses_embeddings else None,
        "documents": len(documents.list_documents()),
        "chunks": len(index.passages),
    }
