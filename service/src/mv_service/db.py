# ABOUTME: SQLite storage for the reader's history: schema migrations by PRAGMA user_version, and event queries.
# ABOUTME: Uses the standard library's sqlite3 directly; one short-lived connection per call.
import sqlite3
from contextlib import closing
from importlib import resources
from pathlib import Path

SCHEMA_VERSION = 1


def _migrations() -> list[tuple[int, str]]:
    """Every migrations/NNNN_*.sql file, in version order."""
    out = []
    for f in resources.files("mv_service.migrations").iterdir():
        if f.name.endswith(".sql"):
            out.append((int(f.name.split("_", 1)[0]), f.read_text(encoding="utf-8")))
    return sorted(out)


def connect(db_path: Path) -> sqlite3.Connection:
    con = sqlite3.connect(db_path)
    con.row_factory = sqlite3.Row
    return con


def migrate(db_path: Path) -> int:
    """Bring the database up to SCHEMA_VERSION; returns the version it ends at."""
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(connect(db_path)) as con:
        current = con.execute("PRAGMA user_version").fetchone()[0]
        for version, sql in _migrations():
            if version <= current:
                continue
            # executescript commits any open transaction first, so the
            # migration and its version bump go in one explicit transaction.
            con.executescript(f"BEGIN;\n{sql}\nPRAGMA user_version = {version};\nCOMMIT;")
            current = version
        if current != SCHEMA_VERSION:
            raise RuntimeError(f"database at version {current}, code expects {SCHEMA_VERSION}")
        return current


COLUMNS = ("id", "kind", "topic", "concept", "item", "outcome", "occurred_at", "recorded_at")


def insert_events(db_path: Path, rows: list[dict]) -> tuple[list[str], list[str]]:
    """Insert all rows in one transaction; returns (accepted ids, duplicate ids)."""
    accepted, duplicates = [], []
    with closing(connect(db_path)) as con, con:
        for row in rows:
            cur = con.execute(
                f"INSERT OR IGNORE INTO events ({', '.join(COLUMNS)}) VALUES ({', '.join('?' * len(COLUMNS))})",
                [row[c] for c in COLUMNS],
            )
            (accepted if cur.rowcount == 1 else duplicates).append(row["id"])
    return accepted, duplicates


def list_events(db_path: Path) -> list[dict]:
    with closing(connect(db_path)) as con:
        rows = con.execute(
            f"SELECT {', '.join(COLUMNS)} FROM events ORDER BY occurred_at DESC, recorded_at DESC, id"
        ).fetchall()
    return [dict(r) for r in rows]


def delete_event(db_path: Path, event_id: str) -> bool:
    with closing(connect(db_path)) as con, con:
        return con.execute("DELETE FROM events WHERE id = ?", (event_id,)).rowcount == 1


def delete_all(db_path: Path) -> int:
    with closing(connect(db_path)) as con, con:
        return con.execute("DELETE FROM events").rowcount


def mastered(db_path: Path) -> dict[str, list[str]]:
    with closing(connect(db_path)) as con:
        rows = con.execute(
            "SELECT DISTINCT concept, item FROM events WHERE kind = 'mastery' AND outcome = 'mastered' "
            "ORDER BY concept, item"
        ).fetchall()
    out: dict[str, list[str]] = {}
    for r in rows:
        out.setdefault(r["concept"], []).append(r["item"])
    return out
