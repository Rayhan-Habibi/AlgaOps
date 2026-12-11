"""PBR Process-Auxiliary & Carbon-MRV Operational Assurance Engine.

Tailored to outdoor/industrial microalgae Photobioreactor (PBR) operations (such
as PT. Algatek Karbon Nusantara CCU installations) while upholding every core
AlgaOps invariant:

  1. TRUST GATE INVARIANT (PROP-002): Bivariate hydraulic/pneumatic pattern
     hypotheses and parasitic electrical energy figures use ONLY windows marked
     trusted (`d.is_trusted = 1`) by the C11 TrustGuard core.
  2. READ-ONLY & PERMISSION-GATED PBR CONTEXT (PROP-001 / PROP-016): Optional PBR
     process snapshots (`PbrReadonlyCsvSource`) are consumed strictly read-only
     for photoperiod/aeration cross-context and never alter C11 decisions.
  3. CONDITIONAL ENERGY & ZERO UNVERIFIED CO2 CLAIMS (Proposal p. 4-5, PROP-009):
     Apparent power / kWh estimates are computed ONLY when trusted CT `current_a`
     is present AND `nominal_voltage_v` is explicitly supplied. Zero energy or
     CO2 capture savings are ever claimed without verified reference data.
  4. TAMPER-EVIDENT MRV ANCHOR (PROP-010): Every operational uptime and duty-cycle
     ledger is anchored to the current Ascon-Hash256 `audit_events` chain head.
"""

from __future__ import annotations

import json
import math
import sqlite3
import time
from collections import Counter
from typing import Any

DEFAULT_WINDOW_MS = 1280
PHOTOPERIOD_KEYS = ("par", "par_umol", "light_lux", "lux", "solar_w_m2", "co2_flow", "co2_in_lpm")

PBR_ASSURANCE_DISCLAIMER = (
    "READ-ONLY PBR AUXILIARY & MRV ASSURANCE: hydraulic/pneumatic regime hypotheses guide "
    "technician inspection of spargers, suction lines, and outdoor enclosures. Not an "
    "automated PBR controller or certified fault diagnosis; no CO2 or energy savings claimed."
)


def _data_label(sources: Counter[str]) -> str:
    synthetic = sources.get("simulator", 0) + sources.get("replay", 0)
    hardware = sources.get("hardware", 0)
    if synthetic and hardware:
        return "MIXED: DEMO/SYNTHETIC + LIVE HARDWARE"
    if synthetic:
        return "DEMO / SYNTHETIC"
    if hardware:
        return "LIVE HARDWARE"
    return "NO DATA"


def _active_steady_baseline(conn: sqlite3.Connection, node_id: str) -> dict[str, Any] | None:
    row = conn.execute(
        "SELECT id, n, stats_json FROM baselines "
        "WHERE node_id = ? AND mode = 'STEADY' AND status = 'active' "
        "ORDER BY id DESC LIMIT 1",
        (node_id,),
    ).fetchone()
    if row is None:
        return None
    return {"id": int(row["id"]), "n": int(row["n"]), "stats": json.loads(row["stats_json"])}


def _extract_pbr_photoperiod_active(pbr_snapshot: dict[str, Any] | None) -> tuple[bool, dict[str, float]]:
    """Inspect optional read-only PBR CSV snapshot for active light or CO2 dosing."""
    if not pbr_snapshot or not pbr_snapshot.get("latest"):
        return False, {}
    latest = pbr_snapshot["latest"][-1]
    if not isinstance(latest, dict):
        return False, {}
    indicators: dict[str, float] = {}
    for k, v in latest.items():
        kl = str(k).strip().lower()
        if any(kl == pk or kl.startswith(pk + "_") for pk in PHOTOPERIOD_KEYS):
            if isinstance(v, (int, float)) and math.isfinite(v):
                indicators[str(k)] = float(v)
    active = any(val > 0.0 for val in indicators.values())
    return active, indicators


def analyze_node_pbr_assurance(
    conn: sqlite3.Connection,
    node_id: str,
    *,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = 10000,
    min_steady_windows: int = 10,
    nominal_voltage_v: float | None = None,
    power_factor: float = 0.85,
    pbr_snapshot: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Compute PBR operational MRV duty ledger, conditional energy, and hydraulic hypotheses."""
    now = time.time_ns() // 1_000_000
    until = until_ms if until_ms is not None else now
    clauses = ["w.node_id = ?", "w.received_ms <= ?"]
    args: list[Any] = [node_id, until]
    if since_ms is not None:
        clauses.append("w.received_ms >= ?")
        args.append(since_ms)

    rows = conn.execute(
        "SELECT w.id, w.received_ms, w.t_end_ms, w.data_source, w.vib_rms_g, w.temp_c, "
        "w.current_a, w.record_json, d.is_trusted, d.mode, d.decision_json "
        f"FROM windows w JOIN diagnostics d ON d.window_id = w.id "
        f"WHERE {' AND '.join(clauses)} "
        "ORDER BY w.id DESC LIMIT ?",
        (*args, max_windows),
    ).fetchall()
    rows = list(reversed(rows))

    sources: Counter[str] = Counter()
    if not rows:
        nrow = conn.execute("SELECT data_source FROM nodes WHERE node_id = ?", (node_id,)).fetchone()
        if nrow:
            sources[nrow[0]] += 1
        return {
            "node_id": node_id,
            "data_label": _data_label(sources),
            "windows_analyzed": 0,
            "mrv_ledger": {
                "monitored_window_hours": 0.0,
                "active_pumping_hours": 0.0,
                "trusted_active_pumping_hours": 0.0,
                "standby_off_hours": 0.0,
                "duty_cycle_ratio": None,
                "trust_verified_uptime_ratio": None,
            },
            "energy_assurance": {
                "status": "no_telemetry",
                "estimated_active_kwh": None,
                "co2_savings_claimed": False,
            },
            "pbr_regime": {
                "hypothesis": "insufficient_data",
                "confidence": "insufficient_data",
                "recommended_inspection": "Collect trusted telemetry windows before evaluating PBR auxiliary regime.",
            },
        }

    total_ms = 0
    active_ms = 0
    trusted_active_ms = 0
    off_ms = 0
    untrusted_windows = 0

    # Trusted active energy accumulators
    amp_ms_sum = 0.0
    active_currents: list[float] = []

    # Trusted STEADY accumulators for bivariate hydraulic/pneumatic signatures
    steady_vibs: list[float] = []
    steady_curs: list[float] = []
    steady_temps: list[float] = []
    steady_crests: list[float] = []
    steady_c11_hyps: list[list[dict[str, Any]]] = []

    latest_trusted_mode: str | None = None

    for r in rows:
        sources[r["data_source"]] += 1
        rec = json.loads(r["record_json"])
        w_ms = int(rec.get("window_ms") or DEFAULT_WINDOW_MS)
        if w_ms <= 0 or w_ms > 3_600_000:
            w_ms = DEFAULT_WINDOW_MS
        total_ms += w_ms

        is_trusted = bool(r["is_trusted"])
        mode = str(r["mode"])
        if not is_trusted:
            untrusted_windows += 1
        else:
            latest_trusted_mode = mode

        if mode in ("STARTUP", "STEADY"):
            active_ms += w_ms
            if is_trusted:
                trusted_active_ms += w_ms
                c_a = r["current_a"]
                if isinstance(c_a, (int, float)) and math.isfinite(c_a) and c_a >= 0.0:
                    active_currents.append(float(c_a))
                    amp_ms_sum += float(c_a) * w_ms
        elif mode == "OFF":
            off_ms += w_ms

        # STRICT TRUST GATE: only trusted STEADY windows enter hydraulic/pneumatic feature lists
        if is_trusted and mode == "STEADY":
            v = r["vib_rms_g"]
            if isinstance(v, (int, float)) and math.isfinite(v):
                steady_vibs.append(float(v))
                p2p = rec.get("vib_p2p_g")
                if isinstance(p2p, list) and p2p and v > 1e-6:
                    fp2p = [float(x) for x in p2p if isinstance(x, (int, float)) and math.isfinite(x)]
                    if fp2p:
                        steady_crests.append(max(fp2p) / float(v))
            c = r["current_a"]
            if isinstance(c, (int, float)) and math.isfinite(c):
                steady_curs.append(float(c))
            t = r["temp_c"]
            if isinstance(t, (int, float)) and math.isfinite(t):
                steady_temps.append(float(t))
            try:
                dec = json.loads(r["decision_json"])
                hyps = dec.get("fault_hypotheses") or []
                if isinstance(hyps, list):
                    steady_c11_hyps.append(hyps)
            except Exception:
                pass

    monitored_h = total_ms / 3_600_000.0
    active_h = active_ms / 3_600_000.0
    trusted_active_h = trusted_active_ms / 3_600_000.0
    off_h = off_ms / 3_600_000.0

    mrv_ledger = {
        "monitored_window_hours": round(monitored_h, 4),
        "active_pumping_hours": round(active_h, 4),
        "trusted_active_pumping_hours": round(trusted_active_h, 4),
        "standby_off_hours": round(off_h, 4),
        "untrusted_windows_excluded": untrusted_windows,
        "duty_cycle_ratio": round(active_ms / total_ms, 4) if total_ms > 0 else None,
        "trust_verified_uptime_ratio": round(trusted_active_ms / active_ms, 4) if active_ms > 0 else None,
    }

    # Conditional Parasitic Electrical Energy Assurance (Proposal p. 4)
    if not active_currents:
        energy_assurance: dict[str, Any] = {
            "status": "current_sensor_not_present",
            "mean_active_current_a": None,
            "peak_active_current_a": None,
            "amp_hours_active": None,
            "nominal_voltage_v": nominal_voltage_v,
            "estimated_active_kwh": None,
            "specific_wh_per_active_hour": None,
            "co2_savings_claimed": False,
        }
    else:
        mean_cur = sum(active_currents) / len(active_currents)
        peak_cur = max(active_currents)
        amp_hours = amp_ms_sum / 3_600_000.0
        if nominal_voltage_v is not None and nominal_voltage_v > 0.0:
            pf = max(0.1, min(1.0, float(power_factor)))
            est_kwh = (amp_hours * float(nominal_voltage_v) * pf) / 1000.0
            mean_va = mean_cur * float(nominal_voltage_v)
            spec_wh = (est_kwh * 1000.0 / trusted_active_h) if trusted_active_h > 0 else None
            energy_assurance = {
                "status": "estimated_from_ct_and_nominal_voltage",
                "mean_active_current_a": round(mean_cur, 3),
                "peak_active_current_a": round(peak_cur, 3),
                "amp_hours_active": round(amp_hours, 4),
                "nominal_voltage_v": float(nominal_voltage_v),
                "assumed_power_factor": round(pf, 2),
                "mean_apparent_power_va": round(mean_va, 2),
                "estimated_active_kwh": round(est_kwh, 5),
                "specific_wh_per_active_hour": round(spec_wh, 2) if spec_wh is not None else None,
                "co2_savings_claimed": False,
            }
        else:
            energy_assurance = {
                "status": "current_only_voltage_unconfigured",
                "mean_active_current_a": round(mean_cur, 3),
                "peak_active_current_a": round(peak_cur, 3),
                "amp_hours_active": round(amp_hours, 4),
                "nominal_voltage_v": None,
                "estimated_active_kwh": None,
                "specific_wh_per_active_hour": None,
                "co2_savings_claimed": False,
            }

    # PBR-Specific Bivariate Auxiliary Regime Hypothesis
    photo_active, photo_indicators = _extract_pbr_photoperiod_active(pbr_snapshot)
    bl = _active_steady_baseline(conn, node_id)

    pbr_regime = _classify_pbr_regime(
        latest_trusted_mode=latest_trusted_mode,
        photo_active=photo_active,
        photo_indicators=photo_indicators,
        steady_vibs=steady_vibs,
        steady_curs=steady_curs,
        steady_temps=steady_temps,
        steady_crests=steady_crests,
        steady_c11_hyps=steady_c11_hyps,
        min_steady_windows=min_steady_windows,
        baseline=bl,
    )

    return {
        "node_id": node_id,
        "data_label": _data_label(sources),
        "windows_analyzed": len(rows),
        "mrv_ledger": mrv_ledger,
        "energy_assurance": energy_assurance,
        "pbr_regime": pbr_regime,
    }


def _classify_pbr_regime(
    *,
    latest_trusted_mode: str | None,
    photo_active: bool,
    photo_indicators: dict[str, float],
    steady_vibs: list[float],
    steady_curs: list[float],
    steady_temps: list[float],
    steady_crests: list[float],
    steady_c11_hyps: list[list[dict[str, Any]]] | None = None,
    min_steady_windows: int,
    baseline: dict[str, Any] | None,
) -> dict[str, Any]:
    # 1. Check active photoperiod aeration/circulation interruption first
    if latest_trusted_mode == "OFF" and photo_active:
        ind_txt = ", ".join(f"{k}={v}" for k, v in photo_indicators.items())
        return {
            "hypothesis": "aeration_interruption_during_photoperiod_watch",
            "confidence": "high",
            "latest_trusted_mode": "OFF",
            "pbr_photoperiod_indicators": photo_indicators,
            "indicators": {},
            "recommended_inspection": (
                f"Auxiliary pump/blower is OFF while read-only PBR context shows active photoperiod/"
                f"dosing ({ind_txt}). Inspect power feed or schedule immediately to prevent culture "
                "stratification or O2 inhibition."
            ),
        }

    steady_n = len(steady_vibs)
    if steady_n < min_steady_windows:
        return {
            "hypothesis": "insufficient_steady_data",
            "confidence": "low" if latest_trusted_mode == "OFF" else "insufficient_data",
            "latest_trusted_mode": latest_trusted_mode,
            "trusted_steady_windows": steady_n,
            "required_minimum": min_steady_windows,
            "indicators": {},
            "recommended_inspection": (
                "Pump/blower is currently in standby OFF mode."
                if latest_trusted_mode == "OFF"
                else f"Need at least {min_steady_windows} trusted STEADY windows for bivariate PBR regime check (have {steady_n})."
            ),
        }

    tail_n = max(5, steady_n // 4)
    recent_vib = sum(steady_vibs[-tail_n:]) / tail_n
    recent_cur = (
        sum(steady_curs[-min(tail_n, len(steady_curs)):]) / min(tail_n, len(steady_curs))
        if steady_curs
        else None
    )
    recent_temp = (
        sum(steady_temps[-min(tail_n, len(steady_temps)):]) / min(tail_n, len(steady_temps))
        if steady_temps
        else None
    )
    early_temp = (
        sum(steady_temps[: min(tail_n, len(steady_temps))]) / min(tail_n, len(steady_temps))
        if steady_temps
        else None
    )
    recent_crest = (
        sum(steady_crests[-min(tail_n, len(steady_crests)):]) / min(tail_n, len(steady_crests))
        if steady_crests
        else None
    )

    vib_z: float | None = None
    cur_z: float | None = None
    if baseline:
        means = baseline["stats"].get("mean", {})
        stds = baseline["stats"].get("std", {})
        if "vib_rms_g" in means and "vib_rms_g" in stds:
            vib_z = (recent_vib - float(means["vib_rms_g"])) / max(float(stds["vib_rms_g"]), 1e-4)
        if recent_cur is not None and "current_a" in means and "current_a" in stds:
            cur_z = (recent_cur - float(means["current_a"])) / max(float(stds["current_a"]), 1e-3)

    temp_delta = (
        (recent_temp - early_temp)
        if (recent_temp is not None and early_temp is not None)
        else None
    )

    indicators = {
        "recent_vib_rms_g": round(recent_vib, 5),
        "recent_current_a": round(recent_cur, 3) if recent_cur is not None else None,
        "recent_temp_c": round(recent_temp, 2) if recent_temp is not None else None,
        "temp_delta_c": round(temp_delta, 2) if temp_delta is not None else None,
        "recent_crest_p2p_over_rms": round(recent_crest, 3) if recent_crest is not None else None,
        "vib_sigma_shift": round(vib_z, 3) if vib_z is not None else None,
        "current_sigma_shift": round(cur_z, 3) if cur_z is not None else None,
        "active_baseline_id": baseline["id"] if baseline else None,
    }

    conf = "high" if (steady_n >= 40 and baseline is not None) else "moderate"

    # Prefer authoritative C11 fault-signature hypotheses when present in recent trusted STEADY tail
    if steady_c11_hyps:
        tail_hyps = steady_c11_hyps[-tail_n:]
        code_hits: Counter[str] = Counter()
        latest_by_code: dict[str, dict[str, Any]] = {}
        for hlist in tail_hyps:
            if hlist:
                top = hlist[0]
                code = str(top.get("code", ""))
                if code:
                    code_hits[code] += 1
                    latest_by_code[code] = top
        if code_hits:
            dom_code, dom_n = code_hits.most_common(1)[0]
            if dom_n >= max(2, len(tail_hyps) // 3):
                h_ref = latest_by_code[dom_code]
                c11_to_pbr = {
                    "CAVITATION_AIRLOCK": "unloaded_cavitation_or_airlock_watch",
                    "HYDRAULIC_OVERLOAD": "sparger_fouling_or_headloss_watch",
                    "COOLING_THERMAL": "ambient_or_cooling_thermal_watch",
                }
                if dom_code in c11_to_pbr:
                    return {
                        "hypothesis": c11_to_pbr[dom_code],
                        "confidence": conf,
                        "source": "c11_fault_signature",
                        "c11_top_code": dom_code,
                        "c11_top_confidence": h_ref.get("confidence"),
                        "latest_trusted_mode": latest_trusted_mode,
                        "indicators": indicators,
                        "recommended_inspection": str(h_ref.get("action") or h_ref.get("label")),
                    }

    # Pattern A: Unloaded impeller / Cavitation / Air-Lock (Vib or Crest UP + Motor Current DOWN)
    if (
        cur_z is not None
        and cur_z <= -1.5
        and ((vib_z is not None and vib_z >= 1.8) or (recent_crest is not None and recent_crest >= 5.0))
    ):
        return {
            "hypothesis": "unloaded_cavitation_or_airlock_watch",
            "confidence": conf,
            "latest_trusted_mode": latest_trusted_mode,
            "indicators": indicators,
            "recommended_inspection": (
                f"Vibration/crest elevated (vib shift {vib_z:+.2f}σ) while motor current dropped "
                f"({cur_z:+.2f}σ). Inspect PBR suction strainer, trapped air-lock, gas entrainment, "
                "or low culture reservoir level."
                if vib_z is not None
                else "Impulsive crest elevated while motor current dropped; inspect suction line for air-lock or cavitation."
            ),
        }

    # Pattern B: Sparger Biofouling / Line Clogging / Head-Loss (Current UP, optional thermal rise)
    if cur_z is not None and cur_z >= 1.8:
        return {
            "hypothesis": "sparger_fouling_or_headloss_watch",
            "confidence": conf,
            "latest_trusted_mode": latest_trusted_mode,
            "indicators": indicators,
            "recommended_inspection": (
                f"Motor current increased ({cur_z:+.2f}σ above STEADY baseline). Inspect PBR CO2 "
                "sparger/diffuser for biofilm or mineral scaling, check discharge valves, and verify "
                "impeller drag."
            ),
        }

    # Pattern C: Outdoor Diurnal Solar / Cooling Stress (Temp elevated while Vib & Current normal)
    vib_normal = vib_z is None or abs(vib_z) <= 1.2
    cur_normal = cur_z is None or abs(cur_z) <= 1.2
    if (
        recent_temp is not None
        and (recent_temp >= 40.0 or (temp_delta is not None and temp_delta >= 3.0))
        and vib_normal
        and cur_normal
    ):
        return {
            "hypothesis": "ambient_or_cooling_thermal_watch",
            "confidence": conf,
            "latest_trusted_mode": latest_trusted_mode,
            "indicators": indicators,
            "recommended_inspection": (
                f"Casing temperature elevated ({recent_temp:.1f} °C) while vibration and motor current "
                "remain near STEADY baseline. Check outdoor solar shading, motor fan shroud, and "
                "ambient ventilation before assuming internal motor overload."
            ),
        }

    # Pattern D: General Mechanical Deviation (Vibration UP without unloaded current drop)
    if vib_z is not None and vib_z >= 1.8:
        return {
            "hypothesis": "mechanical_deviation_watch",
            "confidence": conf,
            "latest_trusted_mode": latest_trusted_mode,
            "indicators": indicators,
            "recommended_inspection": (
                f"Trusted STEADY vibration shifted ({vib_z:+.2f}σ above baseline) without current drop. "
                "Inspect pump mounting bolts, coupling alignment, and rotating assembly."
            ),
        }

    return {
        "hypothesis": "nominal_pbr_auxiliary",
        "confidence": conf,
        "latest_trusted_mode": latest_trusted_mode,
        "indicators": indicators,
        "recommended_inspection": "Trusted STEADY auxiliary circulation/aeration indicators are within nominal bounds.",
    }


def analyze_fleet_pbr_assurance(
    conn: sqlite3.Connection,
    *,
    node_id: str | None = None,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = 10000,
    min_steady_windows: int = 10,
    nominal_voltage_v: float | None = None,
    power_factor: float = 0.85,
    pbr_snapshot: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """Run PBR Process-Auxiliary & Carbon-MRV Operational Assurance across one or all nodes."""
    if node_id is not None:
        node_ids = [node_id]
    else:
        node_ids = [
            r[0] for r in conn.execute("SELECT node_id FROM nodes ORDER BY node_id ASC").fetchall()
        ]

    head = conn.execute("SELECT seq, hash FROM audit_events ORDER BY seq DESC LIMIT 1").fetchone()
    fleet_sources: Counter[str] = Counter()
    for r in conn.execute("SELECT data_source, COUNT(*) FROM nodes GROUP BY data_source"):
        fleet_sources[r[0]] += int(r[1])

    reports = [
        analyze_node_pbr_assurance(
            conn,
            nid,
            since_ms=since_ms,
            until_ms=until_ms,
            max_windows=max_windows,
            min_steady_windows=min_steady_windows,
            nominal_voltage_v=nominal_voltage_v,
            power_factor=power_factor,
            pbr_snapshot=pbr_snapshot,
        )
        for nid in node_ids
    ]

    return {
        "generated_ms": time.time_ns() // 1_000_000,
        "read_only": True,
        "advisory_only": True,
        "trust_gated": True,
        "co2_savings_claimed": False,
        "data_label": _data_label(fleet_sources),
        "disclaimer": PBR_ASSURANCE_DISCLAIMER,
        "audit_chain_anchor": (
            {"seq": int(head["seq"]), "hash": str(head["hash"]), "algorithm": "Ascon-Hash256"}
            if head
            else None
        ),
        "pbr_context_enabled": pbr_snapshot is not None,
        "node_count": len(reports),
        "nodes": reports,
    }
