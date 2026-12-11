"""Analytics: method comparison on live data, labelled synthetic evaluation."""

from __future__ import annotations

import json
import logging
import threading
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel

from ..analytics.compare_methods import compare_methods
from ..analytics.feedback_calibration import (
    analyze_feedback_calibration,
    build_calibration_dataset,
)
from ..analytics.pbr_assurance import analyze_fleet_pbr_assurance
from ..analytics.prognostics import analyze_fleet_prognostics
from ..storage import repositories as repo
from ..storage.database import now_ms
from .server import AppContext, get_ctx, require_token

log = logging.getLogger(__name__)
router = APIRouter(tags=["analytics"])


class EvaluationManager:
    def __init__(self, ctx: AppContext) -> None:
        self.ctx = ctx
        self.state = "idle"
        self.error: str | None = None
        self._lock = threading.Lock()

    @property
    def path(self) -> Path:
        return self.ctx.config.resolve("var/evaluation/latest.json")

    def latest(self) -> dict | None:
        p = self.path
        return json.loads(p.read_text(encoding="utf-8")) if p.is_file() else None

    def start(self, full: bool, durable: bool = False) -> None:
        with self._lock:
            if self.state == "running":
                raise HTTPException(409, "an evaluation is already running")
            self.state, self.error = "running", None

        def run() -> None:
            try:
                from ..analytics.evaluate import FULL, QUICK, evaluate
                rep = evaluate(self.ctx.lib, self.ctx.policy, FULL if full else QUICK, durable=durable)
                self.path.parent.mkdir(parents=True, exist_ok=True)
                tmp = self.path.with_suffix(".part")
                tmp.write_text(json.dumps(rep, indent=1), encoding="utf-8")
                tmp.replace(self.path)
                self.state = "done"
            except Exception as exc:
                log.exception("evaluation failed")
                self.state, self.error = "failed", str(exc)
        threading.Thread(target=run, name="evaluation", daemon=True).start()


class EvaluationIn(BaseModel):
    full: bool = False
    durable: bool = False


def _mgr(ctx: AppContext) -> EvaluationManager:
    if ctx.evaluation is None:
        ctx.evaluation = EvaluationManager(ctx)
    return ctx.evaluation


@router.get("/analytics/methods")
def methods(ctx: AppContext = Depends(get_ctx), node_id: str | None = None,
            since_ms: int | None = None, until_ms: int | None = None) -> dict:
    return compare_methods(ctx.db.reader(), node_id, since_ms, until_ms)


@router.get("/analytics/evaluation")
def evaluation(ctx: AppContext = Depends(get_ctx)) -> dict:
    m = _mgr(ctx)
    return {"state": m.state, "error": m.error, "report": m.latest()}


@router.post("/analytics/evaluation", dependencies=[Depends(require_token)])
def run_evaluation(body: EvaluationIn, ctx: AppContext = Depends(get_ctx)) -> dict:
    try:
        import algaops_sim  # noqa: F401
    except ImportError:
        raise HTTPException(501, "simulator package not installed") from None
    _mgr(ctx).start(body.full, durable=body.durable)
    return {"state": "running", "full": body.full, "durable": body.durable}


@router.get("/analytics/calibration")
def calibration(
    ctx: AppContext = Depends(get_ctx),
    node_id: str | None = None,
    min_labelled_alerts: int = Query(5, ge=1, le=1000),
) -> dict:
    return analyze_feedback_calibration(
        ctx.db.reader(),
        policy_hash=ctx.policy.hash,
        policy_effective=ctx.policy.effective,
        node_id=node_id,
        min_labelled_alerts=min_labelled_alerts,
    )


@router.get("/analytics/calibration/dataset")
def calibration_dataset(
    ctx: AppContext = Depends(get_ctx),
    node_id: str | None = None,
) -> dict:
    return build_calibration_dataset(
        ctx.db.reader(),
        gateway_id=ctx.config.gateway_id,
        engine_version=ctx.lib.version,
        policy_hash=ctx.policy.hash,
        node_id=node_id,
    )


@router.get("/analytics/prognostics")
def prognostics(
    ctx: AppContext = Depends(get_ctx),
    node_id: str | None = None,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = Query(5000, ge=10, le=50000),
    min_steady_windows: int = Query(20, ge=5, le=5000),
) -> dict:
    return analyze_fleet_prognostics(
        ctx.db.reader(),
        node_id=node_id,
        since_ms=since_ms,
        until_ms=until_ms,
        max_windows=max_windows,
        min_steady_windows=min_steady_windows,
    )


@router.get("/analytics/pbr-assurance")
def pbr_assurance(
    ctx: AppContext = Depends(get_ctx),
    node_id: str | None = None,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = Query(10000, ge=10, le=50000),
    min_steady_windows: int = Query(10, ge=3, le=5000),
    nominal_voltage_v: float | None = Query(None, gt=0.0, le=1000.0),
    power_factor: float = Query(0.85, ge=0.1, le=1.0),
) -> dict:
    pbr_snap = ctx.pbr.snapshot() if ctx.pbr is not None else None
    return analyze_fleet_pbr_assurance(
        ctx.db.reader(),
        node_id=node_id,
        since_ms=since_ms,
        until_ms=until_ms,
        max_windows=max_windows,
        min_steady_windows=min_steady_windows,
        nominal_voltage_v=nominal_voltage_v,
        power_factor=power_factor,
        pbr_snapshot=pbr_snap,
    )


@router.get("/fault-summary")
def fault_summary(
    ctx: AppContext = Depends(get_ctx),
    hours: int = Query(24, ge=1, le=720),
    node_id: str | None = None,
) -> dict:
    since_ms = now_ms() - int(hours) * 3_600_000
    return repo.fault_summary(ctx.db.reader(), since_ms=since_ms, node_id=node_id)
