# service/: the web-app prototype's service (FastAPI + SQLite)

The program behind the notebook's first live feature, **the reader's history**: what the reader did on a page (a quiz
answer, a concept mastered, a widget prediction or goal), which concept, the outcome, and when. One reader, on their
own machine: no accounts, no analytics, nothing sent elsewhere (design principles A5, A7). The site that talks to it
is [`../app`](../app/README.md). Prototype-grade.

## API

OpenAPI at `/docs` (Swagger UI, served from the `swagger-ui-bundle` package, not a CDN) and `/openapi.json`.

| Method and path | What it does |
|---|---|
| `GET /api/health` | `{"status": "ok", "schema_version": 1}` |
| `POST /api/events` | Record a batch of events. Ids come from the browser, so a resend is reported as a duplicate, not stored twice. |
| `GET /api/events` | Everything held, newest first, each with a plain-words `summary`. |
| `DELETE /api/events/{id}` | Delete one event. |
| `DELETE /api/events` | Reset all. |
| `GET /api/export` | Everything held, as a JSON download. |
| `GET /api/mastery` | Concepts and tiers mastered, derived from the mastery events. |

Conflicts: none to resolve. Events are immutable facts with ids made in the browser, and the browser keeps unsent ones
queued until the service accepts them. Mastery is a union: the browser's own copy (`mvnb.progress.v1`, as on the
static site) is never reduced by the service; mastery the service holds and a browser lacks is written back into it.

Storage: one SQLite file (`data/history.sqlite3` by default), one `events` table. The schema is created by numbered
migrations in `src/mv_service/migrations/` applied on startup and tracked by `PRAGMA user_version`; an empty
database is migrated to the current version.

## Run

Needs [`uv`](https://docs.astral.sh/uv/) (Python ≥ 3.12; uv picks or fetches one).

```bash
cd service
uv sync
uv run mv-service      # http://127.0.0.1:48731
```

Settings from the environment: `MV_SERVICE_HOST` (default `127.0.0.1`), `MV_SERVICE_PORT` (default `48731`),
`MV_SERVICE_DB` (default `service/data/history.sqlite3`). Readers reach it through the app's front
(`http://127.0.0.1:48730/api/…`), which serves the pages on the same address.

## Test

```bash
uv run pytest
```

The tests use the real app (FastAPI's `TestClient`) on a real SQLite file in a temporary directory, and start the
server once as a child process to check it answers on loopback.

## Before it could leave this machine

Not built, and needed before it is reachable by anyone else:

- **Authentication**: today anyone who can reach the port can read, export and delete the record. A single-reader
  token or a session login at the least; then a reader id on every row if it is ever more than one reader.
- **TLS**: the record travels in clear on loopback today. Terminate TLS in a reverse proxy (Caddy, nginx) in front.
- **CORS, CSRF and Host checks**: the front puts site and API on one origin, so no CORS is configured. Other sites in
  the same browser are held off today only by the browser: writes need a JSON body (FastAPI rejects `text/plain`
  with 422), which forces a CORS preflight that fails, and cross-origin reads are blocked. Nothing checks the `Host`
  header, so DNS rebinding could reach it. Exposed, it needs a `Host` allow-list (Starlette's `TrustedHostMiddleware`),
  an explicit origin allow-list, CSRF protection on state-changing routes, and rate and request-size limits.
- Backups of the SQLite file, and a retention policy the reader can see (A5).
