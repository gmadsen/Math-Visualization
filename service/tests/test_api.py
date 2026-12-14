# ABOUTME: Tests for the service's HTTP API against the real app and a real SQLite file in a temp directory.
# ABOUTME: Covers recording, idempotent resend, listing in plain words, delete-one, reset-all, export and restart.
import sqlite3
import uuid
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from mv_service.app import create_app


def event(**overrides):
    base = {
        "id": str(uuid.uuid4()),
        "kind": "quiz-answer",
        "topic": "category-theory",
        "concept": "categories-morphisms",
        "item": "v1:1",
        "outcome": "correct",
        "occurred_at": "2026-12-13T10:00:00Z",
    }
    base.update(overrides)
    return base


@pytest.fixture
def db_path(tmp_path: Path) -> Path:
    return tmp_path / "history.sqlite3"


@pytest.fixture
def client(db_path: Path):
    with TestClient(create_app(db_path)) as c:
        yield c


def test_health_reports_ok_and_schema_version(client):
    r = client.get("/api/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok", "schema_version": 1}


def test_recorded_event_is_listed_with_a_plain_summary(client):
    e = event()
    r = client.post("/api/events", json={"events": [e]})
    assert r.status_code == 200
    assert r.json() == {"accepted": [e["id"]], "duplicates": []}

    listed = client.get("/api/events").json()["events"]
    assert len(listed) == 1
    got = listed[0]
    assert got["id"] == e["id"]
    assert got["concept"] == "categories-morphisms"
    assert got["outcome"] == "correct"
    assert got["occurred_at"] == "2026-12-13T10:00:00Z"
    assert got["summary"] == "Answered question 1 of “categories-morphisms” correctly."
    assert got["recorded_at"].endswith("Z")


def test_resending_the_same_event_is_a_duplicate_not_a_second_row(client):
    e = event()
    client.post("/api/events", json={"events": [e]})
    r = client.post("/api/events", json={"events": [e]})
    assert r.json() == {"accepted": [], "duplicates": [e["id"]]}
    assert len(client.get("/api/events").json()["events"]) == 1


def test_events_are_listed_newest_first(client):
    old = event(occurred_at="2026-12-01T09:00:00Z")
    new = event(occurred_at="2026-12-02T09:00:00Z")
    client.post("/api/events", json={"events": [old, new]})
    ids = [x["id"] for x in client.get("/api/events").json()["events"]]
    assert ids == [new["id"], old["id"]]


@pytest.mark.parametrize(
    "fields, summary",
    [
        ({"kind": "quiz-answer", "item": "hard:2", "outcome": "wrong"},
         "Answered hard question 2 of “categories-morphisms” incorrectly."),
        ({"kind": "mastery", "item": "v1", "outcome": "mastered"},
         "Mastered “categories-morphisms”."),
        ({"kind": "mastery", "item": "expert", "outcome": "mastered"},
         "Mastered the expert tier of “categories-morphisms”."),
        ({"kind": "prediction", "item": "w-pb", "outcome": "correct"},
         "Predicted the outcome in widget w-pb correctly."),
        ({"kind": "prediction", "item": "w-pb", "outcome": "wrong"},
         "Predicted the outcome in widget w-pb incorrectly."),
        ({"kind": "prediction", "item": "w-pb", "outcome": "shown"},
         "Asked widget w-pb to show the answer without predicting."),
        ({"kind": "goal", "item": "w-cat#2", "outcome": "met"},
         "Met goal 2 in widget w-cat."),
    ],
)
def test_each_kind_of_event_has_a_plain_summary(client, fields, summary):
    client.post("/api/events", json={"events": [event(**fields)]})
    assert client.get("/api/events").json()["events"][0]["summary"] == summary


@pytest.mark.parametrize(
    "fields",
    [
        {"kind": "mastery", "item": "v1", "outcome": "correct"},
        {"kind": "quiz-answer", "outcome": "met"},
        {"kind": "mastery", "item": "gold", "outcome": "mastered"},
        {"kind": "telemetry"},
        {"occurred_at": "2026-12-13T10:00:00"},
        {"id": "not-a-uuid"},
        {"concept": ""},
    ],
)
def test_malformed_events_are_rejected_and_nothing_is_stored(client, fields):
    good = event()
    r = client.post("/api/events", json={"events": [good, event(**fields)]})
    assert r.status_code == 422
    assert client.get("/api/events").json()["events"] == []


def test_delete_one_removes_only_that_event(client):
    a, b = event(), event()
    client.post("/api/events", json={"events": [a, b]})
    r = client.delete(f"/api/events/{a['id']}")
    assert (r.status_code, r.json()) == (200, {"deleted": 1})
    assert [x["id"] for x in client.get("/api/events").json()["events"]] == [b["id"]]
    assert client.delete(f"/api/events/{a['id']}").status_code == 404


def test_reset_all_empties_the_record(client):
    client.post("/api/events", json={"events": [event(), event()]})
    r = client.delete("/api/events")
    assert r.status_code == 200
    assert r.json() == {"deleted": 2}
    assert client.get("/api/events").json()["events"] == []


def test_export_is_a_json_download_of_everything_held(client):
    e = event()
    client.post("/api/events", json={"events": [e]})
    r = client.get("/api/export")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("application/json")
    assert "attachment" in r.headers["content-disposition"]
    assert ".json" in r.headers["content-disposition"]
    body = r.json()
    assert body["schema_version"] == 1
    assert body["exported_at"].endswith("Z")
    assert [x["id"] for x in body["events"]] == [e["id"]]


def test_mastery_is_derived_from_mastery_events(client):
    client.post("/api/events", json={"events": [
        event(kind="mastery", item="v1", outcome="mastered", concept="functors"),
        event(kind="mastery", item="hard", outcome="mastered", concept="functors"),
        event(kind="quiz-answer", item="v1:1", outcome="correct", concept="yoneda"),
    ]})
    assert client.get("/api/mastery").json() == {"mastered": {"functors": ["hard", "v1"]}}


def test_the_record_survives_a_restart(db_path):
    e = event()
    with TestClient(create_app(db_path)) as c:
        c.post("/api/events", json={"events": [e]})
    with TestClient(create_app(db_path)) as c:
        assert [x["id"] for x in c.get("/api/events").json()["events"]] == [e["id"]]


def test_an_empty_database_is_migrated_to_the_current_schema(db_path):
    with TestClient(create_app(db_path)):
        pass
    con = sqlite3.connect(db_path)
    try:
        assert con.execute("PRAGMA user_version").fetchone()[0] == 1
        cols = {row[1] for row in con.execute("PRAGMA table_info(events)")}
    finally:
        con.close()
    assert {"id", "kind", "topic", "concept", "item", "outcome", "occurred_at", "recorded_at"} <= cols


def test_openapi_documents_the_api(client):
    paths = client.get("/openapi.json").json()["paths"]
    assert {"/api/health", "/api/events", "/api/events/{event_id}", "/api/export", "/api/mastery"} <= set(paths)
    assert client.get("/docs").status_code == 200


def test_docs_page_loads_nothing_from_third_parties(client):
    html = client.get("/docs").text
    assert "cdn.jsdelivr.net" not in html and "https://" not in html.replace("https://swagger.io", "")
    for asset in ("/docs/assets/swagger-ui-bundle.js", "/docs/assets/swagger-ui.css"):
        assert asset in html
        assert client.get(asset).status_code == 200
