# ABOUTME: Runs the service with uvicorn on the address and database given by the environment (see settings.py).
# ABOUTME: `uv run mv-service` or `python -m mv_service`.
import uvicorn

from .app import create_app
from .settings import Settings


def main() -> None:
    s = Settings.from_env()
    uvicorn.run(create_app(s.db_path), host=s.host, port=s.port, log_level="info")


if __name__ == "__main__":
    main()
