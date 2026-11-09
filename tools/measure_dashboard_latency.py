#!/usr/bin/env python3
"""Measure the display latency of validated packets on the real software path (DEC-002).

Starts a development MQTT broker, the gateway with durable SQLite and simulated
nodes publishing in real time, then a browser (dashboard/e2e/latency_live.spec.ts)
records received_ms -> status card on the page for every packet it shows.

The result describes the machine this runs on.  It is synthetic telemetry and
says nothing about a Raspberry Pi; run it there for that figure.

Usage:  python tools/measure_dashboard_latency.py [--packets 1000] [--nodes 4] [--out FILE]
Exit status: 0 p95 within 2 s, 1 otherwise or when the measurement failed.
"""

from __future__ import annotations

import argparse
import json
import os
import shutil
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCENARIO = "normal_steady"
SCENARIO_WINDOWS = 300
WINDOW_S = 1.28
BASELINE_CSV = ROOT / "algaops-assurance" / "data" / "v2" / "baseline_modes.csv"


def free_port() -> int:
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0))
        return s.getsockname()[1]


def get_json(url: str) -> dict:
    with urllib.request.urlopen(url, timeout=10) as r:
        return json.load(r)


def post_json(url: str, body: dict) -> None:
    req = urllib.request.Request(url, json.dumps(body).encode(),
                                 {"Content-Type": "application/json"})
    urllib.request.urlopen(req, timeout=30).close()


def wait_healthy(base: str, proc: subprocess.Popen, timeout_s: float = 120) -> None:
    end = time.monotonic() + timeout_s
    while time.monotonic() < end:
        if proc.poll() is not None:
            raise RuntimeError(f"gateway exited with status {proc.returncode}")
        try:
            get_json(f"{base}/api/health")
            return
        except (urllib.error.URLError, OSError):
            time.sleep(0.5)
    raise RuntimeError("gateway did not become healthy")


def measure(packets: int, nodes: int, out: Path) -> int:
    if not (ROOT / "dashboard" / "dist" / "index.html").is_file():
        print("dashboard/dist is missing: run npm run build in dashboard/", file=sys.stderr)
        return 1
    npx = shutil.which("npx")
    if npx is None:
        print("npx not found", file=sys.stderr)
        return 1
    published = nodes * SCENARIO_WINDOWS
    if packets > published:
        print(f"--packets must be at most {published} for {nodes} nodes", file=sys.stderr)
        return 1

    env = {**os.environ, "PYTHONPATH": os.pathsep.join([str(ROOT / "gateway"), str(ROOT / "simulator")])}
    mqtt, api = free_port(), free_port()
    base = f"http://127.0.0.1:{api}"
    node_ids = [f"latency-{i + 1:02d}" for i in range(nodes)]
    procs: list[subprocess.Popen] = []
    quiet = {"stdout": subprocess.DEVNULL, "stderr": subprocess.DEVNULL, "env": env, "cwd": ROOT}
    with tempfile.TemporaryDirectory(prefix="algaops_latency_", ignore_cleanup_errors=True) as tmp:
        browser_out = Path(tmp) / "browser.json"
        try:
            procs.append(subprocess.Popen([sys.executable, "-m", "algaops_gateway", "devbroker",
                                           "--port", str(mqtt)], **quiet))
            time.sleep(2)
            gateway = subprocess.Popen([sys.executable, str(ROOT / "tests" / "e2e" / "dashboard_server.py"),
                                        "--port", str(api), "--mqtt-port", str(mqtt),
                                        "--workdir", str(Path(tmp) / "gw")], **quiet)
            procs.append(gateway)
            wait_healthy(base, gateway)
            csv = BASELINE_CSV.read_text(encoding="utf-8")
            for node in node_ids:
                post_json(f"{base}/api/baselines/import", {"node_id": node, "csv": csv, "activate": True})
            accepted_before = get_json(f"{base}/api/status")["pipeline"]["accepted"]
            for node in node_ids:
                procs.append(subprocess.Popen([sys.executable, "-m", "algaops_sim", "publish",
                                               "--scenario", SCENARIO, "--node-id", node,
                                               "--port", str(mqtt)], **quiet))
            timeout_ms = int(packets * WINDOW_S / nodes * 1500) + 60_000
            run = subprocess.run(
                [npx, "playwright", "test", "e2e/latency_live.spec.ts", "--workers=1"],
                cwd=ROOT / "dashboard",
                env={**env, "ALGAOPS_E2E_BASE_URL": base, "ALGAOPS_LATENCY_PACKETS": str(packets),
                     "ALGAOPS_LATENCY_TIMEOUT_MS": str(timeout_ms),
                     "ALGAOPS_LATENCY_OUT": str(browser_out)})
            status = get_json(f"{base}/api/status")["pipeline"]
        finally:
            for p in procs:
                p.terminate()
            for p in procs:
                try:
                    p.wait(10)
                except subprocess.TimeoutExpired:
                    p.kill()
        if not browser_out.is_file():
            print("the browser produced no measurement", file=sys.stderr)
            return 1
        browser = json.loads(browser_out.read_text(encoding="utf-8"))

    report = {
        "label": "HOST ONLY: synthetic telemetry on this PC, not a Raspberry Pi",
        "path": "MQTT broker, gateway with synchronous=FULL, SSE and REST, status card in the browser",
        "nodes": nodes, "window_s": WINDOW_S,
        "packets_accepted": status["accepted"] - accepted_before,
        "display_ms": browser,
        "gateway_ms": {k: status.get(k) for k in ("core_decision_ms", "sqlite_commit_ms", "sse_publish_ms")},
    }
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(report, indent=1), encoding="utf-8")
    print(json.dumps(report, indent=1))
    return 0 if run.returncode == 0 else 1


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--packets", type=int, default=1000)
    ap.add_argument("--nodes", type=int, default=4)
    ap.add_argument("--out", type=Path, default=ROOT / "var" / "latency" / "host_latency.json")
    args = ap.parse_args()
    if args.packets < 1 or args.nodes < 1:
        ap.error("--packets and --nodes must be positive")
    return measure(args.packets, args.nodes, args.out)


if __name__ == "__main__":
    raise SystemExit(main())
