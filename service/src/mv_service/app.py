# ABOUTME: The service's FastAPI app: record the reader's history, list it, delete one, reset all, export, mastery.
# ABOUTME: create_app(db_path) builds an app bound to one SQLite file, migrating it on startup.
from contextlib import asynccontextmanager
from datetime import UTC, datetime
from pathlib import Path

from fastapi import FastAPI, HTTPException
from fastapi.openapi.docs import get_swagger_ui_html
from fastapi.responses import HTMLResponse, JSONResponse
from fastapi.staticfiles import StaticFiles
from swagger_ui_bundle import swagger_ui_path

from . import db
from .models import (
    BatchResult, Deleted, EventBatch, EventList, EventOut, Export, Health, Mastery, iso_utc, summarize,
)


def _out(row: dict) -> EventOut:
    return EventOut(**row, summary=summarize(row))


def create_app(db_path: Path) -> FastAPI:
    @asynccontextmanager
    async def lifespan(_app: FastAPI):
        db.migrate(db_path)
        yield

    app = FastAPI(
        title="Maths notebook service",
        summary="The reader's history: one reader, on their own machine.",
        version="0.1.0",
        lifespan=lifespan,
        # The default /docs page loads Swagger UI from a CDN; served from the
        # swagger-ui-bundle package instead, so nothing leaves the machine (A7).
        docs_url=None,
        redoc_url=None,
    )
    app.mount("/docs/assets", StaticFiles(directory=swagger_ui_path), name="docs-assets")

    @app.get("/docs", include_in_schema=False)
    def docs() -> HTMLResponse:
        return get_swagger_ui_html(
            openapi_url="/openapi.json",
            title=f"{app.title}: API",
            swagger_js_url="/docs/assets/swagger-ui-bundle.js",
            swagger_css_url="/docs/assets/swagger-ui.css",
            swagger_favicon_url="/docs/assets/favicon-32x32.png",
        )

    # Handlers are plain `def`: sqlite3 blocks, so FastAPI runs them in its
    # thread pool rather than on the event loop.

    @app.get("/api/health")
    def health() -> Health:
        return Health(status="ok", schema_version=db.SCHEMA_VERSION)

    @app.post("/api/events")
    def record(batch: EventBatch) -> BatchResult:
        now = iso_utc(datetime.now(UTC))
        rows = [
            {**e.model_dump(exclude={"id", "occurred_at"}), "id": str(e.id),
             "occurred_at": iso_utc(e.occurred_at), "recorded_at": now}
            for e in batch.events
        ]
        accepted, duplicates = db.insert_events(db_path, rows)
        return BatchResult(accepted=accepted, duplicates=duplicates)

    @app.get("/api/events")
    def list_events() -> EventList:
        return EventList(events=[_out(r) for r in db.list_events(db_path)])

    # 200 with a count rather than 204, the same answer as reset-all; Chromium
    # also reports a 204 to fetch() as an aborted request in its devtools.
    @app.delete("/api/events/{event_id}")
    def delete_event(event_id: str) -> Deleted:
        if not db.delete_event(db_path, event_id):
            raise HTTPException(status_code=404, detail="no such event")
        return Deleted(deleted=1)

    @app.delete("/api/events")
    def reset_all() -> Deleted:
        return Deleted(deleted=db.delete_all(db_path))

    @app.get("/api/export", response_model=Export)
    def export() -> JSONResponse:
        now = datetime.now(UTC)
        body = Export(
            schema_version=db.SCHEMA_VERSION,
            exported_at=iso_utc(now),
            events=[_out(r) for r in db.list_events(db_path)],
        )
        name = f"notebook-record-{now.strftime('%Y%m%d-%H%M%S')}.json"
        return JSONResponse(body.model_dump(), headers={"Content-Disposition": f'attachment; filename="{name}"'})

    @app.get("/api/mastery")
    def mastery() -> Mastery:
        return Mastery(mastered=db.mastered(db_path))

    return app
