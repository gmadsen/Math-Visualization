-- ABOUTME: Schema version 1: the reader's history as an append-only table of events.
-- ABOUTME: Applied by db.migrate() to an empty database; PRAGMA user_version records that it ran.

-- The id is generated in the browser when the event happens, so an event
-- queued while the service was down and resent later is recognised as the
-- same event (INSERT OR IGNORE) rather than recorded twice.
CREATE TABLE events (
    id          TEXT PRIMARY KEY,
    kind        TEXT NOT NULL,
    topic       TEXT NOT NULL,
    concept     TEXT NOT NULL,
    item        TEXT,
    outcome     TEXT NOT NULL,
    occurred_at TEXT NOT NULL,   -- ISO 8601 UTC, when the reader did it
    recorded_at TEXT NOT NULL    -- ISO 8601 UTC, when the service stored it
);

CREATE INDEX events_by_time ON events (occurred_at DESC);
