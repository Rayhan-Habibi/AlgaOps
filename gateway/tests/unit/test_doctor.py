"""Tests for operational self-health doctor (`doctor.py`, `/api/doctor`, `algaops-gateway doctor`)."""

from __future__ import annotations

import json
import pathlib
from dataclasses import replace

from fastapi.testclient import TestClient
from gwtest import feed

from algaops_gateway.api.server import AppContext, create_app
from algaops_gateway.cli import main as cli_main
from algaops_gateway.config import GatewayConfig, StorageConfig
from algaops_gateway.doctor import NIST_EMPTY_MSG_ASCON_HEX, run_doctor


def test_doctor_passes_healthy_subsystem_checks(lib, policy, pipeline, tmp_path: pathlib.Path, clock) -> None:
    feed(pipeline, clock, 15)
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<!doctype html><title>AlgaOps</title>", encoding="utf-8")

    cfg = GatewayConfig(
        base_dir=str(tmp_path),
        storage=replace(
            StorageConfig(),
            db_path=str(pipeline.db.path),
            checkpoint_file="checkpoints.jsonl",
        ),
    )
    rep = run_doctor(
        config=cfg,
        lib=lib,
        policy=policy,
        conn=pipeline.db.reader(),
        db_path=pipeline.db.path,
        dashboard_dir=dist,
    )
    assert rep["overall"] == "ok"
    by_name = {c["name"]: c for c in rep["checks"]}
    assert by_name["core_library"]["status"] == "ok"
    assert by_name["ascon_self_test"]["status"] == "ok"
    assert by_name["ascon_self_test"]["detail"]["observed"] == NIST_EMPTY_MSG_ASCON_HEX
    assert by_name["policy"]["detail"]["steady_method"] == "zscore"
    assert by_name["policy"]["detail"]["trust_score_threshold"] == 60
    assert by_name["database"]["status"] == "ok"
    assert by_name["database"]["detail"]["foreign_keys"] is True
    assert by_name["database"]["detail"]["missing_indexes"] == []
    assert by_name["audit_anchors"]["status"] == "ok"
    assert by_name["storage_footprint"]["detail"]["windows_stored"] == 15
    assert by_name["dashboard_bundle"]["status"] == "ok"
    assert by_name["safety_posture"]["detail"]["read_only_plant_posture"] is True


def test_doctor_detects_external_checkpoint_truncation_and_exposes_api_and_cli(
    lib, policy, pipeline, tmp_path: pathlib.Path, clock
) -> None:
    feed(pipeline, clock, 10)
    dist = tmp_path / "dist"
    dist.mkdir()
    (dist / "index.html").write_text("<!doctype html>", encoding="utf-8")

    cp_file = tmp_path / "checkpoints.jsonl"
    # Append a forged future checkpoint beyond the DB head to simulate DB rollback/truncation
    cp_file.write_text(
        json.dumps({"seq": 999999, "hash": "f" * 64, "ts_ms": 1700000000000}) + "\n",
        encoding="utf-8",
    )

    cfg = GatewayConfig(
        base_dir=str(tmp_path),
        storage=replace(
            StorageConfig(),
            db_path=str(pipeline.db.path),
            checkpoint_file=str(cp_file),
        ),
    )
    ctx = AppContext(
        config=cfg,
        lib=lib,
        policy=policy,
        db=pipeline.db,
        pipeline=pipeline,
        events=pipeline.events,
        dashboard_dir=dist,
    )
    with TestClient(create_app(ctx)) as client:
        r = client.get("/api/doctor")
        assert r.status_code == 200
        body = r.json()
        assert body["overall"] == "fail"
        anchors = next(c for c in body["checks"] if c["name"] == "audit_anchors")
        assert anchors["status"] == "fail"
        assert any("truncation" in x for x in anchors["detail"]["issues"])

    # CLI returns exit code 3 on fail
    cfg_toml = tmp_path / "gw.toml"
    cfg_toml.write_text(
        f'gateway_id = "gw-doc"\n[storage]\n'
        f'db_path = "{pipeline.db.path.resolve().as_posix()}"\n'
        f'checkpoint_file = "{cp_file.resolve().as_posix()}"\n',
        encoding="utf-8",
    )
    assert cli_main(["--config", str(cfg_toml), "doctor"]) == 3
