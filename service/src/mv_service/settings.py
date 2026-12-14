# ABOUTME: Run settings for the service, read from the environment: bind address, port and database file.
# ABOUTME: Defaults are private (127.0.0.1) and an uncommon port, per design principle A7.
import os
from dataclasses import dataclass
from pathlib import Path
from typing import Mapping

DEFAULT_PORT = 48731
DEFAULT_DB = Path(__file__).resolve().parents[2] / "data" / "history.sqlite3"


@dataclass(frozen=True)
class Settings:
    host: str
    port: int
    db_path: Path

    @classmethod
    def from_env(cls, env: Mapping[str, str] = os.environ) -> "Settings":
        return cls(
            host=env.get("MV_SERVICE_HOST", "127.0.0.1"),
            port=int(env.get("MV_SERVICE_PORT", DEFAULT_PORT)),
            db_path=Path(env.get("MV_SERVICE_DB", DEFAULT_DB)),
        )
