"""Tests for technician feedback calibration, shadow counterfactuals, and dataset export."""

from __future__ import annotations

import json
import pathlib

from fastapi.testclient import TestClient

from algaops_gateway.analytics.feedback_calibration import (
    analyze_feedback_calibration,
    build_calibration_dataset,
)
from algaops_gateway.cli import main as cli_main
from algaops_gateway.storage.database import Database


def _seed_calibration_db(db: Database) -> None:
    """Seed deterministic alerts, shadow method decisions, and technician feedback."""
    with db.transaction() as tx:
        tx.execute(
            "INSERT INTO nodes (node_id, data_source, first_seen_ms, last_seen_ms) "
            "VALUES ('pump-01', 'simulator', 1000, 90000)"
        )
        tx.execute(
            "INSERT INTO audit_events (seq, ts_ms, type, node_id, payload, prev_hash, hash) "
            "VALUES (1, 1000, 'gateway.started', NULL, '{}', ?, ?)",
            ("0" * 64, "a" * 64),
        )

        # Create 3 false-alarm CHECK_EQUIPMENT episodes where zscore triggered at ~3.2
        # while mahalanobis stayed non-anomalous (score ~2.1), plus 3 true-alarm episodes
        # where both zscore (~6.5) and mahalanobis (~5.8) triggered across 3 consecutive windows.
        diag_id = 1
        for ep_idx in range(1, 7):
            is_true = ep_idx >= 4
            opened_ms = ep_idx * 10_000
            closed_ms = opened_ms + 4_000
            tx.execute(
                "INSERT INTO alerts (id, node_id, kind, status, opened_ms, closed_ms, summary, last_reason) "
                "VALUES (?, 'pump-01', 'CHECK_EQUIPMENT', 'cleared', ?, ?, 'vib deviation', 'z > 3.0')",
                (ep_idx, opened_ms, closed_ms),
            )
            z_score = 6.5 if is_true else 3.2
            m_score = 5.8 if is_true else 2.1
            m_anom = bool(is_true)
            for w in range(3):
                t_ms = opened_ms + w * 1000
                doc = {
                    "schema": "algaops.diagnostic_event.v1",
                    "kind": "window",
                    "node_id": "pump-01",
                    "data_source": "simulator",
                    "boot_id": 1,
                    "seq": ep_idx * 10 + w,
                    "timestamp_ms": t_ms,
                    "received_ms": t_ms,
                    "decided_ms": t_ms,
                    "trust": {"score": 100, "trusted": True, "flags": [], "blocking": False, "explanation": "ok"},
                    "outcome": "CHECK_EQUIPMENT",
                    "mode": "STEADY",
                    "method": "zscore",
                    "decided_by": "zscore",
                    "baseline_id": 1,
                    "features": {"vib_rms_g": 0.65 if is_true else 0.44, "current_a": 1.8},
                    "methods": {
                        "fixed": {"status": "ok", "anomalous": False, "score": 0.4, "threshold": 1.0,
                                  "top_feature": "vib_rms_g"},
                        "zscore": {"status": "ok", "anomalous": True, "score": z_score, "threshold": 3.0,
                                   "top_feature": "vib_rms_g"},
                        "mahalanobis": {"status": "ok", "anomalous": m_anom, "score": m_score,
                                        "threshold": 3.5, "top_feature": "vib_rms_g"},
                    },
                    "reason": "zscore vibration deviation",
                }
                tx.execute(
                    "INSERT INTO diagnostics (id, window_id, node_id, kind, decided_ms, ref_ms, outcome, "
                    "trust_score, is_trusted, flags, mode, method, alert_event, decision_json, decision_digest, audit_seq) "
                    "VALUES (?, NULL, 'pump-01', 'window', ?, ?, 'CHECK_EQUIPMENT', 100, 1, 0, 'STEADY', "
                    "'zscore', 'NONE', ?, ?, 1)",
                    (diag_id, t_ms, t_ms, json.dumps(doc), f"{diag_id:064x}"),
                )
                diag_id += 1

            if ep_idx == 1:
                # Two reviewers disagree on alert 1; latest verdict (false_alarm) governs
                tx.execute(
                    "INSERT INTO feedback (alert_id, verdict, note, technician, created_ms) "
                    "VALUES (1, 'unsure', 'checking mount', 'tech-a', ?)",
                    (closed_ms + 100,),
                )
                tx.execute(
                    "INSERT INTO feedback (alert_id, verdict, note, technician, created_ms) "
                    "VALUES (1, 'false_alarm', 'transient bump', 'tech-b', ?)",
                    (closed_ms + 200,),
                )
            else:
                verdict = "true_alarm" if is_true else "false_alarm"
                tx.execute(
                    "INSERT INTO feedback (alert_id, verdict, note, technician, created_ms) "
                    "VALUES (?, ?, 'inspected', 'tech-a', ?)",
                    (ep_idx, verdict, closed_ms + 100),
                )

        # Also add 1 CHECK_SENSOR true_alarm and 1 unreviewed alert
        tx.execute(
            "INSERT INTO alerts (id, node_id, kind, status, opened_ms, closed_ms, summary, last_reason) "
            "VALUES (7, 'pump-01', 'CHECK_SENSOR', 'cleared', 80000, 82000, 'stuck sensor', 'VIB_STUCK')"
        )
        sensor_doc = {
            "schema": "algaops.diagnostic_event.v1",
            "kind": "window",
            "node_id": "pump-01",
            "data_source": "simulator",
            "boot_id": 1,
            "seq": 99,
            "timestamp_ms": 80500,
            "received_ms": 80500,
            "decided_ms": 80500,
            "trust": {"score": 0, "trusted": False, "flags": ["VIB_STUCK"], "blocking": True,
                      "explanation": "stuck"},
            "outcome": "CHECK_SENSOR",
            "mode": "STEADY",
            "method": None,
            "decided_by": None,
            "baseline_id": 1,
            "features": {},
            "methods": {},
            "reason": "TrustGuard VIB_STUCK",
        }
        tx.execute(
            "INSERT INTO diagnostics (id, window_id, node_id, kind, decided_ms, ref_ms, outcome, "
            "trust_score, is_trusted, flags, mode, method, alert_event, decision_json, decision_digest, audit_seq) "
            "VALUES (99, NULL, 'pump-01', 'window', 80500, 80500, 'CHECK_SENSOR', 0, 0, 64, 'STEADY', "
            "NULL, 'OPENED', ?, ?, 1)",
            (json.dumps(sensor_doc), "f" * 64),
        )
        tx.execute(
            "INSERT INTO feedback (alert_id, verdict, note, technician, created_ms) "
            "VALUES (7, 'true_alarm', 'loose wire', 'tech-a', 83000)"
        )
        tx.execute(
            "INSERT INTO alerts (id, node_id, kind, status, opened_ms, closed_ms, summary, last_reason) "
            "VALUES (8, 'pump-01', 'CHECK_EQUIPMENT', 'open', 85000, NULL, 'open alert', 'z > 3.0')"
        )


def test_feedback_calibration_shadow_counterfactuals_and_advisories(tmp_path: pathlib.Path) -> None:
    db = Database(tmp_path / "cal.db", durable=False)
    try:
        _seed_calibration_db(db)
        policy_eff = {
            "alert.confirm_windows": 3,
            "method.steady": "zscore",
            "health.z_threshold": 3.0,
            "health.maha_threshold": 3.5,
        }
        rep = analyze_feedback_calibration(
            db.reader(),
            policy_hash="deadbeef" * 8,
            policy_effective=policy_eff,
            min_labelled_alerts=5,
        )

        assert rep["advisory_only"] is True
        assert rep["auto_applied"] is False
        assert rep["data_label"] == "DEMO / SYNTHETIC"

        tot = rep["totals"]
        assert tot["alerts_total"] == 8
        assert tot["true_alarm"] == 4
        assert tot["false_alarm"] == 3
        assert tot["unreviewed_alerts"] == 1
        assert tot["multi_review_alerts"] == 1
        assert tot["reviewer_disagreements"] == 1
        assert tot["empirical_precision"] == round(4 / 7, 4)
        assert tot["false_discovery_rate"] == round(3 / 7, 4)

        # Shadow counterfactual: zscore triggered 3/3 false alarms; mahalanobis triggered 0/3 false alarms
        # while retaining 3/3 true alarms!
        cf = rep["shadow_counterfactuals"]
        assert cf["zscore"]["true_alarms_captured"] == 3
        assert cf["zscore"]["false_alarms_triggered"] == 3
        assert cf["mahalanobis"]["true_alarms_captured"] == 3
        assert cf["mahalanobis"]["false_alarms_triggered"] == 0
        assert cf["mahalanobis"]["false_alarms_avoided"] == 3
        assert cf["mahalanobis"]["counterfactual_precision"] == 1.0

        # Threshold advisories should detect clean zscore score separation (3.2 vs 6.5) AND
        # recommend reviewing mahalanobis as primary STEADY method
        adv = rep["threshold_advisories"]
        assert adv["status"] == "ready"
        rec_types = {r["type"] for r in adv["recommendations"]}
        assert "threshold_separation_available" in rec_types
        assert "shadow_method_outperforms_primary" in rec_types
        shadow_rec = next(r for r in adv["recommendations"] if r["type"] == "shadow_method_outperforms_primary")
        assert shadow_rec["policy_key"] == "method.steady"

        # Sensor flag attribution recorded VIB_STUCK under true_alarm
        assert rep["attribution_drivers"]["sensor_trust_flags"]["true_alarm"]["VIB_STUCK"] == 1

        # Guardrail check: raising min_labelled_alerts above 6 suppresses recommendations
        gated = analyze_feedback_calibration(
            db.reader(),
            policy_hash="deadbeef" * 8,
            policy_effective=policy_eff,
            min_labelled_alerts=10,
        )
        assert gated["threshold_advisories"]["status"] == "insufficient_labelled_alerts"
        assert gated["threshold_advisories"]["recommendations"] == []

        # Dataset export check
        ds = build_calibration_dataset(
            db.reader(),
            gateway_id="gw-test",
            engine_version="2.0.0",
            policy_hash="deadbeef" * 8,
        )
        assert ds["schema"] == "algaops.calibration_dataset.v1"
        assert ds["episode_count"] == 7
        assert ds["audit_anchor"] == {"seq": 1, "hash": "a" * 64}
        assert ds["episodes"][0]["consensus_verdict"] == "false_alarm"
        assert len(ds["episodes"][0]["feedback_history"]) == 2
        assert ds["episodes"][0]["window_count"] == 3
    finally:
        db.close()


def test_calibration_api_endpoints_and_cli(lib, policy, tmp_path: pathlib.Path) -> None:
    from algaops_gateway.api.events import EventBus
    from algaops_gateway.api.server import AppContext, create_app
    from algaops_gateway.config import GatewayConfig

    d = Database(tmp_path / "api_cal.db")
    try:
        _seed_calibration_db(d)
        cfg = GatewayConfig(base_dir=str(tmp_path))
        ctx = AppContext(
            config=cfg,
            lib=lib,
            policy=policy,
            db=d,
            pipeline=None,
            events=EventBus(),
            dashboard_dir=tmp_path / "none",
        )
        with TestClient(create_app(ctx)) as client:
            r = client.get("/api/analytics/calibration?min_labelled_alerts=5")
            assert r.status_code == 200
            body = r.json()
            assert body["advisory_only"] is True
            assert body["totals"]["true_alarm"] == 4
            assert body["shadow_counterfactuals"]["mahalanobis"]["false_alarms_avoided"] == 3

            r_ds = client.get("/api/analytics/calibration/dataset")
            assert r_ds.status_code == 200
            ds_body = r_ds.json()
            assert ds_body["schema"] == "algaops.calibration_dataset.v1"
            assert ds_body["episode_count"] == 7

        # Also test CLI `algaops-gateway calibrate` running read-only against the same DB
        cfg_toml = tmp_path / "gw.toml"
        db_posix = d.path.resolve().as_posix()
        cfg_toml.write_text(
            f'gateway_id = "gw-cli"\n[storage]\ndb_path = "{db_posix}"\n',
            encoding="utf-8",
        )
        ds_file = tmp_path / "exported_dataset.json"
        rc = cli_main(["--config", str(cfg_toml), "calibrate", "--dataset", str(ds_file)])
        assert rc == 0
        assert ds_file.is_file()
        loaded = json.loads(ds_file.read_text(encoding="utf-8"))
        assert loaded["episode_count"] == 7
    finally:
        d.close()
