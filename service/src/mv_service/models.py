# ABOUTME: The API's typed shapes (pydantic): an event the page sends, an event as stored, and the responses.
# ABOUTME: Also the plain-words summary of each event that the "Your record" view and the export show.
import re
from datetime import UTC, datetime
from typing import Literal, Self
from uuid import UUID

from pydantic import AwareDatetime, BaseModel, Field, model_validator

Kind = Literal["quiz-answer", "mastery", "prediction", "goal"]
Outcome = Literal["correct", "wrong", "shown", "met", "mastered"]
Tier = Literal["v1", "hard", "expert"]

# Which outcomes make sense for which kind, and what `item` must look like.
# quiz-answer item: "<tier>:<question number from 1>"; mastery item: the tier;
# prediction item: the widget id; goal item: "<widget id>#<goal number>".
OUTCOMES: dict[str, set[str]] = {
    "quiz-answer": {"correct", "wrong"},
    "mastery": {"mastered"},
    "prediction": {"correct", "wrong", "shown"},
    "goal": {"met"},
}
ITEM_PATTERNS: dict[str, re.Pattern] = {
    "quiz-answer": re.compile(r"(v1|hard|expert):[1-9][0-9]*"),
    "mastery": re.compile(r"v1|hard|expert"),
    "prediction": re.compile(r"[A-Za-z][\w-]*"),
    "goal": re.compile(r"[A-Za-z][\w-]*#[1-9][0-9]*"),
}

Slug = Field(min_length=1, max_length=200, pattern=r"^[A-Za-z0-9][\w.-]*$")


class EventIn(BaseModel):
    id: UUID
    kind: Kind
    topic: str = Slug
    concept: str = Slug
    item: str = Field(max_length=200)
    outcome: Outcome
    occurred_at: AwareDatetime

    @model_validator(mode="after")
    def _kind_matches_outcome_and_item(self) -> Self:
        if self.outcome not in OUTCOMES[self.kind]:
            raise ValueError(f"outcome {self.outcome!r} does not apply to a {self.kind!r} event")
        if not ITEM_PATTERNS[self.kind].fullmatch(self.item):
            raise ValueError(f"item {self.item!r} is not valid for a {self.kind!r} event")
        return self


class EventBatch(BaseModel):
    events: list[EventIn] = Field(max_length=1000)


class BatchResult(BaseModel):
    accepted: list[str]
    duplicates: list[str]


class EventOut(BaseModel):
    id: str
    kind: Kind
    topic: str
    concept: str
    item: str
    outcome: Outcome
    occurred_at: str
    recorded_at: str
    summary: str


class EventList(BaseModel):
    events: list[EventOut]


class Export(EventList):
    schema_version: int
    exported_at: str


class Health(BaseModel):
    status: Literal["ok"]
    schema_version: int


class Deleted(BaseModel):
    deleted: int


class Mastery(BaseModel):
    mastered: dict[str, list[Tier]]


def iso_utc(dt: datetime) -> str:
    """The one timestamp format stored and returned: UTC, seconds, trailing Z."""
    return dt.astimezone(UTC).strftime("%Y-%m-%dT%H:%M:%SZ")


def summarize(e: dict) -> str:
    concept = f"“{e['concept']}”"
    kind, item, outcome = e["kind"], e["item"], e["outcome"]
    how = "correctly" if outcome == "correct" else "incorrectly"
    if kind == "quiz-answer":
        tier, n = item.split(":")
        label = "" if tier == "v1" else f"{tier} "
        return f"Answered {label}question {n} of {concept} {how}."
    if kind == "mastery":
        return f"Mastered {concept}." if item == "v1" else f"Mastered the {item} tier of {concept}."
    if kind == "prediction":
        if outcome == "shown":
            return f"Asked widget {item} to show the answer without predicting."
        return f"Predicted the outcome in widget {item} {how}."
    widget, n = item.split("#")
    return f"Met goal {n} in widget {widget}."
