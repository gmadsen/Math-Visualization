# ABOUTME: Image for the service: the FastAPI app and its locked dependencies, installed with uv.
# ABOUTME: The SQLite file lives on a volume at /data; build context: the repo root.

FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:0.8.12 /uv /bin/uv
ENV UV_COMPILE_BYTECODE=1 UV_LINK_MODE=copy UV_PYTHON_DOWNLOADS=never
WORKDIR /srv/service
COPY service/pyproject.toml service/uv.lock ./
RUN uv sync --locked --no-dev --no-install-project
COPY service/src ./src
RUN uv sync --locked --no-dev && mkdir /data && chown nobody /data
USER nobody
# 0.0.0.0 inside the container so the front can reach it on the compose
# network; compose does not publish this port on the host at all.
ENV MV_SERVICE_HOST=0.0.0.0 MV_SERVICE_PORT=48731 MV_SERVICE_DB=/data/history.sqlite3
EXPOSE 48731
CMD ["/srv/service/.venv/bin/mv-service"]
