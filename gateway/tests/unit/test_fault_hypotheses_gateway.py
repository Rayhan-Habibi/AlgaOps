"""Gateway unit & API tests for Fault-Signature Diagnostics (v2.1.0 / ABI v3)."""

from __future__ import annotations

import json
import math
from pathlib import Path

from fastapi.testclient import TestClient

from algaops_gateway.api.events import EventBus
from algaops_gateway.api.server import AppContext, create_app
from algaops_gateway.config import GatewayConfig
from algaops_gateway.core.engine import load_policy
from algaops_gateway.core.libalgaops import ABI_VERSION, load_library
from algaops_gateway.ingest.payload_schema import NormalizedWindow, parse_telemetry
from algaops_gateway.pipeline import Pipeline
from algaops_gateway.storage.database import Database

ROOT = Path(__file__).resolve().parents[3]
POLICY_PATH = ROOT / "gateway" / "config" / "policy.default.toml"


def _make_v2_payload(
    *,
    seq: int,
    t_end_ms: int,
    vib_rms_g: float = 0.25,
    vib_p2p_g: list[float] | None = None,
    temp_c: float = 31.0,
    current_a: float = 1.80,
    spec: dict | None = None,
    self_test: str = "pass",
    faults: list[str] | None = None,
) -> bytes:
    if spec is None:
        spec = {
            "f1_hz": 48.3,
            "a1x_g": [0.06, 0.05, 0.015],
            "a2x_g": [0.015, 0.012, 0.005],
            "a3x_g": 0.01,
            "aharm_g": 0.015,
            "asub_g": 0.008,
            "a2lf_g": 0.01,
            "abpf_g": 0.012,
            "hf_g": 0.025,
            "nonsync_ratio": 0.14,
            "kurtosis": 3.05,
            "crest": 2.9,
            "flags": 3,  # F1_VALID | BPF_VALID
        }
    doc = {
        "schema": "algaops.telemetry_window.v2",
        "node_id": "pump-spec-01",
        "source": "simulator",
        "boot_id": 1,
        "seq": seq,
        "t_start_ms": t_end_ms - 1280,
        "t_end_ms": t_end_ms,
        "time_synced": True,
        "window_ms": 1280,
        "sample_rate_hz": 800.0,
        "samples_expected": 1024,
        "samples_valid": 1024,
        "vib": {
            "rms_g": vib_rms_g,
            "rms_axis_g": [round(vib_rms_g * 0.577, 5)] * 3,
            "p2p_g": vib_p2p_g or [0.40, 0.38, 0.35],
        },
        "temp_c": temp_c,
        "current_a": current_a,
        "self_test": self_test,
        "faults": faults or [],
        "fw": "sim-2.1.0",
        "spec": spec,
    }
    return json.dumps(doc).encode("utf-8")


def test_abi_v3_and_v2_payload_roundtrip():
    lib = load_library()
    assert ABI_VERSION == 3 and lib.version == "2.1.0"
    raw = _make_v2_payload(seq=1, t_end_ms=1_793_000_001_280)
    nw = parse_telemetry(raw, 1_793_000_001_350, "pump-spec-01")
    assert nw.spec is not None and math.isclose(nw.spec["f1_hz"], 48.3, abs_tol=1e-5)

    rec = nw.to_record()
    nw2 = NormalizedWindow.from_record(rec)
    assert nw2.spec is not None
    cw = nw2.to_c()
    assert cw.presence & (1 << 10)  # HAS_SPECTRAL
    assert math.isclose(cw.spec.f1_hz, 48.3, abs_tol=1e-4)
    assert math.isclose(cw.spec.crest, 2.9, abs_tol=1e-4)


def test_pipeline_spec_baseline_unbalance_trust_gate_and_api(tmp_path):
    lib = load_library()
    policy = load_policy(lib, POLICY_PATH)
    db = Database(tmp_path / "gw.db", durable=False)
    t0 = 1_793_000_000_000
    now = [t0]
    pipe = Pipeline(
        lib=lib,
        policy=policy,
        db=db,
        gateway_id="test-gw",
        events=EventBus(),
        clock=lambda: now[0],
        checkpoint_every_events=10**9,
        checkpoint_every_s=10**9,
    )
    pipe.open()
    try:
        # 1) Warm up past STARTUP (20 s = ~17 windows) into STEADY + capture baseline
        seq = 1
        for i in range(20):
            now[0] = t0 + seq * 1280
            pipe.handle_message(
                "algaops/v1/nodes/pump-spec-01/telemetry",
                _make_v2_payload(
                    seq=seq, t_end_ms=now[0] - 50,
                    vib_rms_g=0.25 + (i % 2) * 0.004,
                    temp_c=31.0 + (i % 3) * 0.05,
                    current_a=1.80 + (i % 2) * 0.01,
                ),
                now[0],
            )
            seq += 1

        pipe.start_capture("pump-spec-01", "STEADY", 32, activate=True)
        for i in range(32):
            now[0] = t0 + seq * 1280
            pipe.handle_message(
                "algaops/v1/nodes/pump-spec-01/telemetry",
                _make_v2_payload(
                    seq=seq, t_end_ms=now[0] - 50,
                    vib_rms_g=0.25 + ((i % 3) - 1) * 0.005,
                    temp_c=31.0 + ((i % 3) - 1) * 0.06,
                    current_a=1.80 + ((i % 3) - 1) * 0.01,
                    spec={
                        "f1_hz": 48.3 + ((i % 3) - 1) * 0.05,
                        "a1x_g": [0.06 + ((i % 3) - 1) * 0.002, 0.05, 0.015],
                        "a2x_g": [0.015 + ((i % 3) - 1) * 0.001, 0.012, 0.005],
                        "a3x_g": 0.01 + ((i % 3) - 1) * 0.001,
                        "aharm_g": 0.015,
                        "asub_g": 0.008,
                        "a2lf_g": 0.01 + ((i % 3) - 1) * 0.001,
                        "abpf_g": 0.012 + ((i % 3) - 1) * 0.001,
                        "hf_g": 0.025 + ((i % 3) - 1) * 0.002,
                        "nonsync_ratio": 0.14 + ((i % 3) - 1) * 0.01,
                        "kurtosis": 3.05 + ((i % 3) - 1) * 0.04,
                        "crest": 2.9 + ((i % 3) - 1) * 0.05,
                        "flags": 3,
                    },
                ),
                now[0],
            )
            seq += 1

        bl_row = db.writer.execute(
            "SELECT status, spec_baseline_json FROM baselines WHERE node_id = 'pump-spec-01' "
            "ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert bl_row is not None
        assert bl_row["status"] == "active"
        assert bl_row["spec_baseline_json"] is not None

        # 2) Inject trusted UNBALANCE (dominant radial 1X; policy axial_axis=0 -> X axial, Y/Z radial)
        unbal_spec = {
            "f1_hz": 48.3,
            "a1x_g": [0.08, 0.46, 0.42],
            "a2x_g": [0.005, 0.02, 0.02],
            "a3x_g": 0.012,
            "aharm_g": 0.018,
            "asub_g": 0.01,
            "a2lf_g": 0.011,
            "abpf_g": 0.014,
            "hf_g": 0.03,
            "nonsync_ratio": 0.09,
            "kurtosis": 2.95,
            "crest": 2.75,
            "flags": 3,
        }
        for _ in range(4):
            now[0] = t0 + seq * 1280
            pipe.handle_message(
                "algaops/v1/nodes/pump-spec-01/telemetry",
                _make_v2_payload(
                    seq=seq, t_end_ms=now[0] - 50,
                    vib_rms_g=0.72, vib_p2p_g=[2.1, 1.9, 0.5],
                    temp_c=31.2, current_a=1.84,
                    spec=unbal_spec,
                ),
                now[0],
            )
            seq += 1

        diag = db.writer.execute(
            "SELECT outcome, decision_json, fault_hypotheses_json FROM diagnostics "
            "WHERE node_id = 'pump-spec-01' ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert diag["outcome"] == "CHECK_EQUIPMENT"
        doc = json.loads(diag["decision_json"])
        assert doc["hyp_status"] == "OK"
        assert len(doc["fault_hypotheses"]) >= 1
        assert doc["fault_hypotheses"][0]["code"] == "UNBALANCE"
        assert diag["fault_hypotheses_json"] is not None

        # 3) PROP-002 Trust Gate Invariant: untrusted sensor fault during unbalance -> 0 hypotheses
        now[0] = t0 + seq * 1280
        pipe.handle_message(
            "algaops/v1/nodes/pump-spec-01/telemetry",
            _make_v2_payload(
                seq=seq, t_end_ms=now[0] - 50,
                vib_rms_g=0.72, vib_p2p_g=[2.1, 1.9, 0.5],
                temp_c=31.2, current_a=1.84,
                spec=unbal_spec,
                self_test="fail",
                faults=["ACCEL_BUS"],
            ),
            now[0],
        )
        seq += 1
        untrusted_diag = db.writer.execute(
            "SELECT outcome, is_trusted, decision_json, fault_hypotheses_json FROM diagnostics "
            "WHERE node_id = 'pump-spec-01' ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert untrusted_diag["is_trusted"] == 0
        assert untrusted_diag["outcome"] == "CHECK_SENSOR"
        udoc = json.loads(untrusted_diag["decision_json"])
        assert udoc["hyp_status"] == "SKIPPED"
        assert udoc["fault_hypotheses"] == []
        assert untrusted_diag["fault_hypotheses_json"] is None

        # 4) Verify /api/fault-summary and /api/alerts/{id}/feedback with confirmed_fault_code
        cfg = GatewayConfig()
        ctx = AppContext(
            config=cfg, lib=lib, policy=policy, db=db, pipeline=pipe,
            events=pipe.events, started_ms=t0,
        )
        client = TestClient(create_app(ctx))
        # Use wide hours window because simulated clock t0 may differ from real wall clock
        from algaops_gateway.storage import repositories as repo
        fs = repo.fault_summary(db.reader(), since_ms=t0 - 10_000, node_id="pump-spec-01")
        assert fs["advisory_only"] is True
        assert fs["decisions_with_hypotheses"] >= 1
        assert fs["items"][0]["code"] == "UNBALANCE"

        r_api = client.get("/api/fault-summary?hours=24")
        assert r_api.status_code == 200
        assert r_api.json()["advisory_only"] is True

        alert_row = db.writer.execute(
            "SELECT id FROM alerts WHERE node_id = 'pump-spec-01' AND kind = 'CHECK_EQUIPMENT' "
            "ORDER BY id DESC LIMIT 1"
        ).fetchone()
        assert alert_row is not None
        r_fb = client.post(
            f"/api/alerts/{alert_row['id']}/feedback",
            json={
                "verdict": "true_alarm",
                "note": "Impeller had biofouling build-up on one blade",
                "technician": "AR",
                "confirmed_fault_code": "UNBALANCE",
            },
        )
        assert r_fb.status_code == 200
        assert r_fb.json()["confirmed_fault_code"] == "UNBALANCE"
        fb_row = db.writer.execute(
            "SELECT confirmed_fault_code FROM feedback WHERE alert_id = ? ORDER BY id DESC LIMIT 1",
            (alert_row["id"],),
        ).fetchone()
        assert fb_row["confirmed_fault_code"] == "UNBALANCE"
    finally:
        pipe.close()
        db.close()
