"""The MedInfo Copilot API: application start-up, the routers and the API reference."""
import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import config
from .api import access as access_routes, activity, documents as document_routes, reference, service, uploads
from .retrieval.index import index
from .store import connection

logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s: %(message)s")
FRONTEND_ORIGINS = ["http://localhost:5173", "http://127.0.0.1:5173"]


@asynccontextmanager
async def lifespan(_app: FastAPI):
    missing = config.access_settings_missing() + config.storage_settings_missing()
    if missing:
        raise RuntimeError(f"Set {', '.join(missing)} before starting the API "
                           "(in backend/.env on a laptop).")
    connection.create_tables()
    if index.uses_embeddings:
        index.embedder.warm_up()  # a missing model stops the start-up here, with its own error
    index.reload()
    yield


app = FastAPI(
    title=reference.TITLE, version=reference.VERSION, summary=reference.SUMMARY,
    description=reference.DESCRIPTION, openapi_tags=reference.TAGS, lifespan=lifespan,
    # Swagger UI at /api/docs, drawn from the document at /api/openapi.json. Nothing here signs
    # in through OAuth and one reference is enough, so the other two pages are switched off.
    docs_url=reference.REFERENCE_PATH, openapi_url=reference.SCHEMA_PATH, redoc_url=None,
    swagger_ui_oauth2_redirect_url=None, swagger_ui_parameters={"displayRequestDuration": True},
    generate_unique_id_function=reference.operation_id,
)
reference.serve_reference(app)
app.add_middleware(CORSMiddleware, allow_origins=FRONTEND_ORIGINS, allow_methods=["*"],
                   allow_headers=["*"])
app.include_router(access_routes.router)
app.include_router(activity.router)
app.include_router(uploads.router)
app.include_router(document_routes.router)
app.include_router(service.router)
