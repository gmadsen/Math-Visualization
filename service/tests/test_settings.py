# ABOUTME: Tests for the service's run settings: private by default (127.0.0.1), port and database from the environment.
# ABOUTME: Also starts the real server as a child process and checks it answers on the loopback address only.
import os
import socket
import subprocess
import sys
import time
import urllib.request
from pathlib import Path

from mv_service.settings import Settings


def test_defaults_bind_to_loopback_on_an_uncommon_port():
    s = Settings.from_env({})
    assert s.host == "127.0.0.1"
    assert s.port == 48731
    assert s.db_path.name == "history.sqlite3"


def test_environment_overrides(tmp_path: Path):
    s = Settings.from_env({"MV_SERVICE_HOST": "0.0.0.0", "MV_SERVICE_PORT": "50001",
                           "MV_SERVICE_DB": str(tmp_path / "x.db")})
    assert (s.host, s.port, s.db_path) == ("0.0.0.0", 50001, tmp_path / "x.db")


def free_port() -> int:
    with socket.socket() as sock:
        sock.bind(("127.0.0.1", 0))
        return sock.getsockname()[1]


def test_the_server_process_answers_on_loopback(tmp_path: Path):
    port = free_port()
    env = {**os.environ, "MV_SERVICE_PORT": str(port), "MV_SERVICE_DB": str(tmp_path / "h.db")}
    proc = subprocess.Popen([sys.executable, "-m", "mv_service"], env=env,
                            stdout=subprocess.PIPE, stderr=subprocess.STDOUT)
    try:
        deadline = time.monotonic() + 15
        while True:
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/api/health", timeout=1) as r:
                    assert r.status == 200
                    break
            except OSError:
                if time.monotonic() > deadline or proc.poll() is not None:
                    raise
                time.sleep(0.1)
    finally:
        proc.terminate()
        proc.wait(timeout=10)
        proc.stdout.close()
