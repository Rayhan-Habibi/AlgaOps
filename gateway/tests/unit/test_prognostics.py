"""Tests for trust-gated edge prognostics and pre-failure sensor-path forensics."""

from __future__ import annotations

import json
import pathlib

from fastapi.testclient import TestClient

from algaops_gateway.analytics.prognostics import (
    analyze_fleet_prognostics,
    analyze_node_prognostics,
)
from algaops_gateway.cli import main as cli_main
from algaops_gateway.storage.database import Database


def _insert_window_and_decision(
    tx,
    *,
    wid: int,
    node_id: str,
    t_ms: int,
    vib_rms_g: float,
    temp_c: float,
    current_a: float = 1.8,
    is_trusted: bool = True,
    trust_score: int = 100,
    mode: str = "STEADY",
    flags: list[str] | None = None,
    p2p_mult: float = 3.2,
    health: dict[str, int] | None = None,
) -> None:
    flags = flags or []
    axes = [round(vib_rms_g * 0.8, 5), round(vib_rms_g * 0.5, 5), round(vib_rms_g * 0.33166, 5)]
    p2p = [round(a * p2p_mult, 5) for a in axes]
    rec = {
        "schema": "algaops.telemetry_window.v1",
        "node_id": node_id,
        "boot_id": 1,
        "seq": wid,
        "t_start_ms": t_ms - 1280,
        "t_end_ms": t_ms,
        "window_ms": 1280,
        "received_ms": t_ms,
        "source": "simulator",
        "vib_rms_g": vib_rms_g,
        "vib_rms_axis_g": axes,
        "vib_p2p_g": p2p,
        "temp_c": temp_c,
        "current_present": True,
        "current_a": current_a,
        "health": health,
    }
    dec = {
        "schema": "algaops.diagnostic_event.v1",
        "kind": "window",
        "node_id": node_id,
        "data_source": "simulator",
        "boot_id": 1,
        "seq": wid,
        "timestamp_ms": t_ms,
        "received_ms": t_ms,
        "decided_ms": t_ms,
        "trust": {
            "score": trust_score,
            "trusted": is_trusted,
            "flags": flags,
            "blocking": not is_trusted,
            "explanation": "ok" if is_trusted else "untrusted",
        },
        "outcome": "NORMAL" if is_trusted else "CHECK_SENSOR",
        "mode": mode,
        "methods": {},
        "reason": "ok",
    }
    tx.execute(
        "INSERT INTO windows (id, node_id, boot_id, seq, t_end_ms, received_ms, data_source, "
        "payload_digest, record_json, record_digest, vib_rms_g, temp_c, current_a) "
        "VALUES (?, ?, 1, ?, ?, ?, 'simulator', ?, ?, ?, ?, ?, ?)",
        (wid, node_id, wid, t_ms, t_ms, f"{wid:064x}", json.dumps(rec), f"{wid:064x}", vib_rms_g, temp_c, current_a),
    )
    tx.execute(
        "INSERT INTO diagnostics (id, window_id, node_id, kind, decided_ms, ref_ms, outcome, "
        "trust_score, is_trusted, flags, mode, method, alert_event, decision_json, decision_digest) "
        "VALUES (?, ?, ?, 'window', ?, ?, ?, ?, ?, 0, ?, 'zscore', 'NONE', ?, ?)",
        (
            wid,
            wid,
            node_id,
            t_ms,
            t_ms,
            "NORMAL" if is_trusted else "CHECK_SENSOR",
            trust_score,
            1 if is_trusted else 0,
            mode,
            json.dumps(dec),
            f"{wid:064x}",
        ),
    )


def test_trust_gate_prevents_untrusted_spikes_from_polluting_equipment_trend(tmp_path: pathlib.Path) -> None:
    """Core invariant: massive untrusted sensor glitches must produce 0.0 mechanical slope."""
    db = Database(tmp_path / "prog_gate.db", durable=False)
    try:
        t0 = 1_700_000_000_000
        with db.transaction() as tx:
            tx.execute(
                "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                "VALUES ('pump-gate', 'simulator', ?, ?)",
                (t0, t0 + 100_000),
            )
            wid = 1
            for i in range(40):
                t_ms = t0 + i * 60_000
                # Flat 0.42 g on trusted STEADY windows
                _insert_window_and_decision(
                    tx, wid=wid, node_id="pump-gate", t_ms=t_ms, vib_rms_g=0.42, temp_c=31.0
                )
                wid += 1
                # Inject huge untrusted 9.9 g / 99 C sensor glitches at the tail
                if i >= 30:
                    _insert_window_and_decision(
                        tx,
                        wid=wid,
                        node_id="pump-gate",
                        t_ms=t_ms + 500,
                        vib_rms_g=9.90,
                        temp_c=99.0,
                        is_trusted=False,
                        trust_score=0,
                        flags=["VIB_OUT_OF_RANGE", "SPIKE"],
                    )
                    wid += 1

        rep = analyze_node_prognostics(db.reader(), "pump-gate", until_ms=t0 + 3_000_000)
        assert rep["trusted_steady_windows"] == 40
        assert rep["quarantined_untrusted_windows"] == 10
        # Mechanical trend MUST remain perfectly flat (0.42 g, slope 0.0) and status 'stable'
        eq = rep["equipment_trend"]
        assert eq["status"] == "stable"
        assert eq["vibration_rms_g"]["mean"] == 0.42
        assert eq["vibration_rms_g"]["slope_per_hour"] == 0.0
        # Meanwhile sensor_path must isolate the degraded sensor stream!
        assert rep["sensor_path"]["status"] == "degraded_sensor_path"
        assert rep["advisory_status"] == "watch_sensor_path"
    finally:
        db.close()


def test_sub_threshold_mechanical_drift_and_bus_degradation_detection(tmp_path: pathlib.Path) -> None:
    db = Database(tmp_path / "prog_drift.db", durable=False)
    try:
        t0 = 1_700_000_000_000
        with db.transaction() as tx:
            tx.execute(
                "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                "VALUES ('pump-drift', 'simulator', ?, ?)",
                (t0, t0 + 3_600_000),
            )
            tx.execute(
                "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                "VALUES ('pump-bus', 'simulator', ?, ?)",
                (t0, t0 + 3_600_000),
            )
            # Active STEADY baseline for pump-drift: mean 0.40 g, std 0.01 g (3-sigma alert at 0.43 g)
            bl_stats = {"mean": {"vib_rms_g": 0.40, "current_a": 1.80}, "std": {"vib_rms_g": 0.01, "current_a": 0.02}}
            tx.execute(
                "INSERT INTO baselines (id, node_id, mode, status, created_ms, activated_ms, n, stats_json, stats_digest, source_json) "
                "VALUES (1, 'pump-drift', 'STEADY', 'active', ?, ?, 300, ?, ?, '{}')",
                (t0, t0, json.dumps(bl_stats), "b" * 64),
            )

            wid = 1
            # pump-drift: gradually ramps from 0.400 g to 0.424 g (2.4 sigma — BELOW 3.0 hard alert!)
            for i in range(30):
                t_ms = t0 + i * 120_000
                v = round(0.400 + (0.024 * i / 29.0), 5)
                _insert_window_and_decision(
                    tx, wid=wid, node_id="pump-drift", t_ms=t_ms, vib_rms_g=v, temp_c=30.0
                )
                wid += 1

            # pump-bus: completely flat 0.40 g vibration, but rising I2C + 1-Wire CRC errors & weak RSSI
            for i in range(30):
                t_ms = t0 + i * 120_000
                _insert_window_and_decision(
                    tx,
                    wid=wid,
                    node_id="pump-bus",
                    t_ms=t_ms,
                    vib_rms_g=0.40,
                    temp_c=30.0,
                    health={
                        "i2c_errors": i // 5,
                        "ow_crc_errors": i // 10,
                        "fifo_overruns": 0,
                        "dropped_windows": 0,
                        "reconnects": 1 if i >= 20 else 0,
                        "rssi_dbm": -85,
                    },
                )
                wid += 1

        fleet = analyze_fleet_prognostics(db.reader(), until_ms=t0 + 4_000_000)
        assert fleet["read_only"] is True
        assert fleet["trust_gated"] is True
        assert fleet["node_count"] == 2
        # PROP-009 compliance: must never claim certified bearing failure
        dumped = json.dumps(fleet).lower()
        assert "inner race" not in dumped
        assert "outer race" not in dumped

        by_id = {n["node_id"]: n for n in fleet["nodes"]}
        drift_rep = by_id["pump-drift"]
        assert drift_rep["advisory_status"] == "watch_equipment_trend"
        assert drift_rep["sensor_path"]["status"] == "healthy"
        assert drift_rep["equipment_trend"]["status"] == "watch_equipment_trend"
        assert drift_rep["equipment_trend"]["baseline_shifts"]["vib_rms_sigma_shift"] >= 1.8
        assert drift_rep["equipment_trend"]["tri_axial_balance"]["dominant_axis"] == "x"

        bus_rep = by_id["pump-bus"]
        assert bus_rep["advisory_status"] == "watch_sensor_path"
        assert bus_rep["equipment_trend"]["status"] == "stable"
        counters = bus_rep["sensor_path"]["bus_and_link_counters"]
        assert counters["i2c_errors_delta"] == 5
        assert counters["ow_crc_errors_delta"] == 2
        assert counters["rssi_mean_dbm"] == -85.0
    finally:
        db.close()


def test_prognostics_api_and_cli(lib, policy, tmp_path: pathlib.Path) -> None:
    from algaops_gateway.api.events import EventBus
    from algaops_gateway.api.server import AppContext, create_app
    from algaops_gateway.config import GatewayConfig

    db = Database(tmp_path / "prog_api.db", durable=False)
    try:
        t0 = 1_700_000_000_000
        with db.transaction() as tx:
            tx.execute(
                "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                "VALUES ('pump-01', 'simulator', ?, ?)",
                (t0, t0 + 600_000),
            )
            for i in range(25):
                _insert_window_and_decision(
                    tx, wid=i + 1, node_id="pump-01", t_ms=t0 + i * 20_000, vib_rms_g=0.41, temp_c=29.5
                )

        ctx = AppContext(
            config=GatewayConfig(base_dir=str(tmp_path)),
            lib=lib,
            policy=policy,
            db=db,
            pipeline=None,
            events=EventBus(),
            dashboard_dir=tmp_path / "none",
        )
        with TestClient(create_app(ctx)) as client:
            r = client.get(f"/api/analytics/prognostics?until_ms={t0 + 700_000}")
            assert r.status_code == 200
            body = r.json()
            assert body["node_count"] == 1
            assert body["nodes"][0]["advisory_status"] == "healthy"

        cfg_toml = tmp_path / "gw.toml"
        cfg_toml.write_text(
            f'gateway_id = "gw-prog"\n[storage]\ndb_path = "{db.path.resolve().as_posix()}"\n',
            encoding="utf-8",
        )
        rc = cli_main(["--config", str(cfg_toml), "prognostics", "--hours", "1"])
        assert rc == 0
    finally:
        db.close()
