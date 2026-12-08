"""Tests for PBR Process-Auxiliary & Carbon-MRV Operational Assurance (`pbr_assurance.py`)."""

from __future__ import annotations

import json
import pathlib

from fastapi.testclient import TestClient

from algaops_gateway.analytics.pbr_assurance import (
    analyze_fleet_pbr_assurance,
    analyze_node_pbr_assurance,
)
from algaops_gateway.cli import main as cli_main
from algaops_gateway.sources.pbr_readonly_csv import PbrReadonlyCsvSource
from algaops_gateway.storage.database import Database


def _seed_window(
    tx,
    *,
    wid: int,
    node_id: str,
    t_ms: int,
    vib_rms_g: float,
    temp_c: float,
    current_a: float | None = 1.80,
    is_trusted: bool = True,
    mode: str = "STEADY",
    p2p_mult: float = 3.2,
    window_ms: int = 3600_000,  # 1 hour window for exact MRV arithmetic checks
) -> None:
    axes = [round(vib_rms_g * 0.8, 5), round(vib_rms_g * 0.5, 5), round(vib_rms_g * 0.33166, 5)]
    p2p = [round(a * p2p_mult, 5) for a in axes]
    rec = {
        "schema": "algaops.telemetry_window.v1",
        "node_id": node_id,
        "boot_id": 1,
        "seq": wid,
        "t_start_ms": t_ms - window_ms,
        "t_end_ms": t_ms,
        "window_ms": window_ms,
        "received_ms": t_ms,
        "source": "simulator",
        "vib_rms_g": vib_rms_g,
        "vib_rms_axis_g": axes,
        "vib_p2p_g": p2p,
        "temp_c": temp_c,
        "current_present": current_a is not None,
        "current_a": current_a,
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
        "VALUES (?, ?, ?, 'window', ?, ?, ?, ?, ?, 0, ?, 'zscore', 'NONE', '{}', ?)",
        (
            wid,
            wid,
            node_id,
            t_ms,
            t_ms,
            "NORMAL" if is_trusted else "CHECK_SENSOR",
            100 if is_trusted else 0,
            1 if is_trusted else 0,
            mode,
            f"{wid:064x}",
        ),
    )


def test_bivariate_cavitation_vs_sparger_fouling_vs_solar_thermal(tmp_path: pathlib.Path) -> None:
    db = Database(tmp_path / "pbr.db", durable=False)
    try:
        t0 = 1_700_000_000_000
        bl_stats = {"mean": {"vib_rms_g": 0.40, "current_a": 1.80}, "std": {"vib_rms_g": 0.01, "current_a": 0.04}}
        with db.transaction() as tx:
            tx.execute(
                "INSERT INTO audit_events (seq, ts_ms, type, node_id, payload, prev_hash, hash) "
                "VALUES (1, ?, 'gateway.started', NULL, '{}', ?, ?)",
                (t0, "0" * 64, "c" * 64),
            )
            for idx, nid in enumerate(("pump-cav", "blower-foul", "pump-sun"), 1):
                tx.execute(
                    "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                    "VALUES (?, 'simulator', ?, ?)",
                    (nid, t0, t0 + 15 * 60_000),
                )
                tx.execute(
                    "INSERT INTO baselines (id, node_id, mode, status, created_ms, activated_ms, n, stats_json, stats_digest, source_json) "
                    "VALUES (?, ?, 'STEADY', 'active', ?, ?, 300, ?, ?, '{}')",
                    (idx, nid, t0, t0, json.dumps(bl_stats), f"{idx:064x}"),
                )

            wid = 1
            for i in range(12):
                tm = t0 + (i + 1) * 60_000
                # 1. pump-cav: Vib UP (+2.5 sigma = 0.425 g) + Current DOWN (-2.5 sigma = 1.70 A)
                _seed_window(
                    tx, wid=wid, node_id="pump-cav", t_ms=tm, vib_rms_g=0.425, temp_c=31.0,
                    current_a=1.70, p2p_mult=5.5, window_ms=60_000,
                )
                wid += 1
                # 2. blower-foul: Sparger biofouling -> Current UP (+2.5 sigma = 1.90 A), Vib normal (0.402 g)
                _seed_window(
                    tx, wid=wid, node_id="blower-foul", t_ms=tm, vib_rms_g=0.402, temp_c=36.0,
                    current_a=1.90, window_ms=60_000,
                )
                wid += 1
                # 3. pump-sun: Outdoor solar thermal -> Temp 41.5 C, while Vib (0.400 g) & Current (1.80 A) nominal
                _seed_window(
                    tx, wid=wid, node_id="pump-sun", t_ms=tm, vib_rms_g=0.400, temp_c=41.5,
                    current_a=1.80, window_ms=60_000,
                )
                wid += 1

        fleet = analyze_fleet_pbr_assurance(db.reader(), until_ms=t0 + 20 * 60_000)
        assert fleet["co2_savings_claimed"] is False
        assert fleet["audit_chain_anchor"]["seq"] == 1
        by_id = {n["node_id"]: n for n in fleet["nodes"]}

        assert by_id["pump-cav"]["pbr_regime"]["hypothesis"] == "unloaded_cavitation_or_airlock_watch"
        assert by_id["blower-foul"]["pbr_regime"]["hypothesis"] == "sparger_fouling_or_headloss_watch"
        assert by_id["pump-sun"]["pbr_regime"]["hypothesis"] == "ambient_or_cooling_thermal_watch"
    finally:
        db.close()


def test_mrv_ledger_conditional_energy_and_photoperiod_interruption(lib, policy, tmp_path: pathlib.Path) -> None:
    from algaops_gateway.api.events import EventBus
    from algaops_gateway.api.server import AppContext, create_app
    from algaops_gateway.config import GatewayConfig

    db = Database(tmp_path / "mrv.db", durable=False)
    try:
        t0 = 1_700_000_000_000
        with db.transaction() as tx:
            tx.execute(
                "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
                "VALUES ('aerator-01', 'simulator', ?, ?)",
                (t0, t0 + 10 * 3600_000),
            )
            # 3 trusted STEADY hours @ 2.0 A, 1 untrusted STEADY hour @ 99 A (must be excluded!),
            # followed by 1 trusted OFF hour during active PBR photoperiod!
            for h_idx in range(1, 4):
                _seed_window(
                    tx, wid=h_idx, node_id="aerator-01", t_ms=t0 + h_idx * 3600_000,
                    vib_rms_g=0.40, temp_c=30.0, current_a=2.0, is_trusted=True, mode="STEADY",
                )
            _seed_window(
                tx, wid=4, node_id="aerator-01", t_ms=t0 + 4 * 3600_000,
                vib_rms_g=9.0, temp_c=90.0, current_a=99.0, is_trusted=False, mode="STEADY",
            )
            _seed_window(
                tx, wid=5, node_id="aerator-01", t_ms=t0 + 5 * 3600_000,
                vib_rms_g=0.01, temp_c=29.0, current_a=0.02, is_trusted=True, mode="OFF",
            )

        # Without voltage configured -> conditional gating returns current_only_voltage_unconfigured
        rep_no_v = analyze_node_pbr_assurance(db.reader(), "aerator-01", until_ms=t0 + 6 * 3600_000)
        assert rep_no_v["mrv_ledger"]["monitored_window_hours"] == 5.0
        assert rep_no_v["mrv_ledger"]["active_pumping_hours"] == 4.0
        assert rep_no_v["mrv_ledger"]["trusted_active_pumping_hours"] == 3.0
        assert rep_no_v["mrv_ledger"]["trust_verified_uptime_ratio"] == 0.75
        assert rep_no_v["energy_assurance"]["status"] == "current_only_voltage_unconfigured"
        assert rep_no_v["energy_assurance"]["mean_active_current_a"] == 2.0  # 99 A untrusted excluded!
        assert rep_no_v["energy_assurance"]["estimated_active_kwh"] is None

        # With explicit 220 V & PF 0.85 + permission-confirmed PBR CSV showing active PAR & CO2 flow
        pbr_csv = tmp_path / "pbr_export.csv"
        pbr_csv.write_text("ts,pH,par_umol,co2_in_lpm\n1,7.1,850.0,2.5\n", encoding="utf-8")
        pbr_src = PbrReadonlyCsvSource(pbr_csv, permission_confirmed=True)
        pbr_src.poll()

        ctx = AppContext(
            config=GatewayConfig(base_dir=str(tmp_path)),
            lib=lib,
            policy=policy,
            db=db,
            pipeline=None,
            events=EventBus(),
            dashboard_dir=tmp_path / "none",
            pbr=pbr_src,
        )
        with TestClient(create_app(ctx)) as client:
            r = client.get(
                f"/api/analytics/pbr-assurance?until_ms={t0 + 6 * 3600_000}"
                "&nominal_voltage_v=220&power_factor=0.85"
            )
            assert r.status_code == 200
            body = r.json()
            assert body["pbr_context_enabled"] is True
            node_rep = body["nodes"][0]
            # 3 h * 2.0 A * 220 V * 0.85 / 1000 = 1.122 kWh
            assert node_rep["energy_assurance"]["status"] == "estimated_from_ct_and_nominal_voltage"
            assert node_rep["energy_assurance"]["estimated_active_kwh"] == 1.122
            assert node_rep["energy_assurance"]["co2_savings_claimed"] is False
            assert (
                node_rep["pbr_regime"]["hypothesis"]
                == "aeration_interruption_during_photoperiod_watch"
            )

        cfg_toml = tmp_path / "gw.toml"
        cfg_toml.write_text(
            f'gateway_id = "gw-pbr"\n[storage]\ndb_path = "{db.path.resolve().as_posix()}"\n',
            encoding="utf-8",
        )
        assert cli_main(["--config", str(cfg_toml), "pbr-assurance", "--voltage-v", "220"]) == 0
    finally:
        db.close()
