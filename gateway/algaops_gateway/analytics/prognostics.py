"""Trust-gated edge prognostics and pre-failure sensor/transport path forensics.

Design invariants:
  1. TRUST GATE INVARIANT (PROP-002): Mechanical trend metrics (vibration drift slope,
     baseline sigma shift, crest ratio, tri-axial balance, temperature/current drift)
     are computed EXCLUSIVELY on windows marked trusted by C11 TrustGuard in STEADY
     operating mode (`d.is_trusted = 1 AND d.mode = 'STEADY'`). Untrusted windows are
     quarantined into the sensor-path forensics track so sensor glitches never pollute
     mechanical degradation estimates.
  2. SAFETY & NON-DIAGNOSTIC BOUNDARY (PROP-009): Outputs are strictly read-only
     early-inspection advisories for technicians (`healthy`, `watch_sensor_path`,
     `watch_equipment_trend`, `insufficient_data`) — never certified bearing fault
     diagnoses, safety interlocks, or automated PBR controls.
"""

from __future__ import annotations

import json
import math
import sqlite3
import time
from collections import Counter
from typing import Any

AXIS_NAMES = ("x", "y", "z")
STD_FLOORS = {"vib_rms_g": 1e-4, "temp_c": 0.05, "current_a": 1e-3}

PROGNOSTICS_DISCLAIMER = (
    "READ-ONLY INSPECTION ADVISORY: trend indicators assist technicians in spotting gradual "
    "sensor-path or pump/blower drift early. Not a certified mechanical/bearing diagnosis, "
    "safety system, or automated control output."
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


def _ols_trend(points: list[tuple[int, float]]) -> dict[str, float | int | None]:
    """Return OLS slope per hour, Pearson r, mean, min, and max for (timestamp_ms, value)."""
    n = len(points)
    if n == 0:
        return {
            "samples": 0,
            "mean": None,
            "min": None,
            "max": None,
            "slope_per_hour": None,
            "pearson_r": None,
        }
    vals = [v for _, v in points]
    v_mean = sum(vals) / n
    v_min = min(vals)
    v_max = max(vals)
    if n < 3:
        return {
            "samples": n,
            "mean": round(v_mean, 5),
            "min": round(v_min, 5),
            "max": round(v_max, 5),
            "slope_per_hour": None,
            "pearson_r": None,
        }

    t0 = points[0][0]
    ts_hr = [(t - t0) / 3_600_000.0 for t, _ in points]
    span_hr = ts_hr[-1] - ts_hr[0]
    if span_hr <= 1e-6:
        return {
            "samples": n,
            "mean": round(v_mean, 5),
            "min": round(v_min, 5),
            "max": round(v_max, 5),
            "slope_per_hour": 0.0,
            "pearson_r": 0.0,
        }

    t_mean = sum(ts_hr) / n
    s_tt = 0.0
    s_vv = 0.0
    s_tv = 0.0
    for th, v in zip(ts_hr, vals):
        dt = th - t_mean
        dv = v - v_mean
        s_tt += dt * dt
        s_vv += dv * dv
        s_tv += dt * dv

    slope = (s_tv / s_tt) if s_tt > 0.0 else 0.0
    denom = math.sqrt(s_tt * s_vv)
    r = (s_tv / denom) if denom > 1e-12 else 0.0
    return {
        "samples": n,
        "mean": round(v_mean, 5),
        "min": round(v_min, 5),
        "max": round(v_max, 5),
        "slope_per_hour": round(slope, 5),
        "pearson_r": round(max(-1.0, min(1.0, r)), 4),
    }


def _counter_delta(series: list[int]) -> int:
    """Compute monotonic counter increments across windows (handling node reboots cleanly)."""
    if len(series) < 2:
        return series[0] if series else 0
    total = 0
    prev = series[0]
    for cur in series[1:]:
        if cur >= prev:
            total += cur - prev
        else:
            # Counter reset after reboot
            total += cur
        prev = cur
    return total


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


def analyze_node_prognostics(
    conn: sqlite3.Connection,
    node_id: str,
    *,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = 5000,
    min_steady_windows: int = 20,
) -> dict[str, Any]:
    """Compute trust-gated mechanical drift and sensor-path health forensics for one node."""
    now = time.time_ns() // 1_000_000
    until = until_ms if until_ms is not None else now
    clauses = ["w.node_id = ?", "w.received_ms <= ?"]
    args: list[Any] = [node_id, until]
    if since_ms is not None:
        clauses.append("w.received_ms >= ?")
        args.append(since_ms)

    rows = conn.execute(
        "SELECT w.id, w.received_ms, w.t_end_ms, w.data_source, w.vib_rms_g, w.temp_c, "
        "w.current_a, w.record_json, d.is_trusted, d.trust_score, d.outcome, d.mode, "
        "d.decision_json "
        f"FROM windows w JOIN diagnostics d ON d.window_id = w.id "
        f"WHERE {' AND '.join(clauses)} "
        "ORDER BY w.id DESC LIMIT ?",
        (*args, max_windows),
    ).fetchall()
    rows = list(reversed(rows))

    sources: Counter[str] = Counter()
    if not rows:
        node_row = conn.execute(
            "SELECT data_source FROM nodes WHERE node_id = ?", (node_id,)
        ).fetchone()
        if node_row:
            sources[node_row["data_source"]] += 1
        return {
            "node_id": node_id,
            "data_label": _data_label(sources),
            "advisory_status": "insufficient_data",
            "confidence": "insufficient_data",
            "windows_analyzed": 0,
            "trusted_steady_windows": 0,
            "quarantined_untrusted_windows": 0,
            "sensor_path": {"status": "no_data", "health_index": None},
            "equipment_trend": {"status": "insufficient_steady_data"},
            "inspection_notes": ["No stored telemetry windows in the requested interval."],
        }

    window_start_ms = int(rows[0]["received_ms"])
    window_end_ms = int(rows[-1]["received_ms"])

    gap_clauses = ["node_id = ?", "detected_ms <= ?", "detected_ms >= ?"]
    gap_row = conn.execute(
        f"SELECT COUNT(*), COALESCE(SUM(missing), 0) FROM gaps WHERE {' AND '.join(gap_clauses)}",
        (node_id, window_end_ms, window_start_ms),
    ).fetchone()
    gap_episodes = int(gap_row[0])
    missing_packets = int(gap_row[1])

    # Trackers for Sensor & Transport Path Forensics (all windows)
    untrusted_count = 0
    trust_scores: list[int] = []
    flag_counts: Counter[str] = Counter()
    i2c_series: list[int] = []
    ow_series: list[int] = []
    fifo_series: list[int] = []
    drop_series: list[int] = []
    reconn_series: list[int] = []
    rssi_vals: list[int] = []

    # Trackers for TRUST-GATED Mechanical Trend (ONLY is_trusted == 1 AND mode == 'STEADY')
    vib_pts: list[tuple[int, float]] = []
    temp_pts: list[tuple[int, float]] = []
    cur_pts: list[tuple[int, float]] = []
    crest_ratios: list[float] = []
    axis_sums = [0.0, 0.0, 0.0]
    axis_count = 0

    for r in rows:
        sources[r["data_source"]] += 1
        is_trusted = bool(r["is_trusted"])
        trust_scores.append(int(r["trust_score"]))
        rec = json.loads(r["record_json"])
        dec = json.loads(r["decision_json"])

        for fl in dec.get("trust", {}).get("flags", []):
            flag_counts[fl] += 1

        health = rec.get("health")
        if isinstance(health, dict):
            if isinstance(health.get("i2c_errors"), int):
                i2c_series.append(health["i2c_errors"])
            if isinstance(health.get("ow_crc_errors"), int):
                ow_series.append(health["ow_crc_errors"])
            if isinstance(health.get("fifo_overruns"), int):
                fifo_series.append(health["fifo_overruns"])
            if isinstance(health.get("dropped_windows"), int):
                drop_series.append(health["dropped_windows"])
            if isinstance(health.get("reconnects"), int):
                reconn_series.append(health["reconnects"])
            if isinstance(health.get("rssi_dbm"), int):
                rssi_vals.append(health["rssi_dbm"])

        if not is_trusted:
            untrusted_count += 1
            # STRICT TRUST GATE: never feed untrusted windows into equipment trend trackers
            continue

        if r["mode"] != "STEADY":
            continue

        t_ms = int(r["t_end_ms"] or r["received_ms"])
        v_rms = r["vib_rms_g"]
        if isinstance(v_rms, (int, float)) and math.isfinite(v_rms):
            vib_pts.append((t_ms, float(v_rms)))
            p2p = rec.get("vib_p2p_g")
            if isinstance(p2p, list) and p2p and v_rms > 1e-6:
                finite_p2p = [float(x) for x in p2p if isinstance(x, (int, float)) and math.isfinite(x)]
                if finite_p2p:
                    crest_ratios.append(max(finite_p2p) / float(v_rms))
            axes = rec.get("vib_rms_axis_g")
            if isinstance(axes, list) and len(axes) == 3:
                if all(isinstance(x, (int, float)) and math.isfinite(x) for x in axes):
                    for idx in range(3):
                        axis_sums[idx] += float(axes[idx])
                    axis_count += 1

        t_c = r["temp_c"]
        if isinstance(t_c, (int, float)) and math.isfinite(t_c):
            temp_pts.append((t_ms, float(t_c)))

        c_a = r["current_a"]
        if isinstance(c_a, (int, float)) and math.isfinite(c_a):
            cur_pts.append((t_ms, float(c_a)))

    total_w = len(rows)
    expected_packets = total_w + missing_packets
    completeness = round(total_w / expected_packets, 4) if expected_packets > 0 else 1.0
    untrusted_rate = round(untrusted_count / total_w, 4)

    i2c_delta = _counter_delta(i2c_series)
    ow_delta = _counter_delta(ow_series)
    fifo_delta = _counter_delta(fifo_series)
    drop_delta = _counter_delta(drop_series)
    reconn_delta = _counter_delta(reconn_series)
    rssi_min = min(rssi_vals) if rssi_vals else None
    rssi_mean = round(sum(rssi_vals) / len(rssi_vals), 1) if rssi_vals else None

    # Compute transparent Sensor Path Health Index (0..100)
    bus_errors_total = i2c_delta + ow_delta + fifo_delta + drop_delta
    penalty = 0.0
    penalty += min(45.0, untrusted_rate * 100.0 * 1.5)
    penalty += min(25.0, (1.0 - completeness) * 100.0 * 2.0)
    penalty += min(20.0, bus_errors_total * 2.5)
    if rssi_mean is not None and rssi_mean < -80.0:
        penalty += min(10.0, (-80.0 - rssi_mean) * 1.0)
    health_idx = max(0, min(100, int(round(100.0 - penalty))))

    sensor_notes: list[str] = []
    if untrusted_count > 0:
        top_fl = ", ".join(f"{k} ({v})" for k, v in flag_counts.most_common(3))
        sensor_notes.append(
            f"TrustGuard quarantined {untrusted_count}/{total_w} window(s) from mechanical trending"
            + (f" [{top_fl}]." if top_fl else ".")
        )
    if i2c_delta > 0:
        sensor_notes.append(
            f"ADXL345 I2C bus errors increased by +{i2c_delta}; inspect I2C wiring/pull-ups."
        )
    if ow_delta > 0:
        sensor_notes.append(
            f"DS18B20 1-Wire CRC errors increased by +{ow_delta}; inspect probe connector/pull-up."
        )
    if fifo_delta > 0 or drop_delta > 0:
        sensor_notes.append(
            f"Node sample buffering reported +{fifo_delta} FIFO overrun(s) and +{drop_delta} dropped window(s)."
        )
    if completeness < 0.98:
        sensor_notes.append(
            f"Transport completeness is {completeness*100:.1f}% ({missing_packets} missing sequence(s) across {gap_episodes} gap(s))."
        )
    if rssi_mean is not None and rssi_mean < -80.0:
        sensor_notes.append(
            f"Weak Wi-Fi signal margin (mean RSSI {rssi_mean} dBm, min {rssi_min} dBm)."
        )

    if health_idx < 70 or untrusted_rate >= 0.10:
        sensor_status = "degraded_sensor_path"
    elif health_idx < 92 or bus_errors_total > 0 or completeness < 0.98 or (rssi_mean is not None and rssi_mean < -80.0):
        sensor_status = "watch_sensor_path"
    else:
        sensor_status = "healthy"

    sensor_path = {
        "status": sensor_status,
        "health_index": health_idx,
        "mean_trust_score": round(sum(trust_scores) / len(trust_scores), 1),
        "untrusted_rate": untrusted_rate,
        "completeness": completeness,
        "missing_packets": missing_packets,
        "gap_episodes": gap_episodes,
        "trust_flag_counts": dict(flag_counts.most_common()),
        "bus_and_link_counters": {
            "i2c_errors_delta": i2c_delta,
            "ow_crc_errors_delta": ow_delta,
            "fifo_overruns_delta": fifo_delta,
            "dropped_windows_delta": drop_delta,
            "reconnects_delta": reconn_delta,
            "rssi_mean_dbm": rssi_mean,
            "rssi_min_dbm": rssi_min,
        },
    }

    # Equipment Trend on Trusted STEADY Windows Only
    steady_n = len(vib_pts)
    bl = _active_steady_baseline(conn, node_id)
    eq_notes: list[str] = []

    if steady_n < min_steady_windows:
        eq_trend: dict[str, Any] = {
            "status": "insufficient_steady_data",
            "trusted_steady_windows": steady_n,
            "required_minimum": min_steady_windows,
            "active_baseline_id": bl["id"] if bl else None,
        }
    else:
        vib_tr = _ols_trend(vib_pts)
        temp_tr = _ols_trend(temp_pts)
        cur_tr = _ols_trend(cur_pts)

        # Recent slice (last 25%, at least 5 windows) vs active STEADY baseline
        tail_n = max(5, steady_n // 4)
        recent_vib_mean = sum(v for _, v in vib_pts[-tail_n:]) / tail_n
        early_vib_mean = sum(v for _, v in vib_pts[:tail_n]) / tail_n

        baseline_shifts: dict[str, float | None] = {}
        if bl:
            means = bl["stats"].get("mean", {})
            stds = bl["stats"].get("std", {})
            if "vib_rms_g" in means and "vib_rms_g" in stds:
                s = max(float(stds["vib_rms_g"]), STD_FLOORS["vib_rms_g"])
                baseline_shifts["vib_rms_sigma_shift"] = round(
                    (recent_vib_mean - float(means["vib_rms_g"])) / s, 3
                )
            if cur_pts and "current_a" in means and "current_a" in stds:
                rc = sum(v for _, v in cur_pts[-min(tail_n, len(cur_pts)):]) / min(tail_n, len(cur_pts))
                s = max(float(stds["current_a"]), STD_FLOORS["current_a"])
                baseline_shifts["current_sigma_shift"] = round(
                    (rc - float(means["current_a"])) / s, 3
                )

        # Crest ratio (p2p / rms) & tri-axial dominance
        crest_summary = None
        if crest_ratios:
            c_tail = max(3, len(crest_ratios) // 4)
            c_early = sum(crest_ratios[:c_tail]) / c_tail
            c_recent = sum(crest_ratios[-c_tail:]) / c_tail
            c_sorted = sorted(crest_ratios)
            crest_summary = {
                "mean": round(sum(crest_ratios) / len(crest_ratios), 3),
                "p95": round(c_sorted[min(len(c_sorted) - 1, int(0.95 * len(c_sorted)))], 3),
                "recent_vs_early_delta": round(c_recent - c_early, 3),
            }

        axis_summary = None
        if axis_count > 0:
            mean_axes = [x / axis_count for x in axis_sums]
            vec_mag = math.sqrt(sum(x * x for x in mean_axes))
            dom_idx = max(range(3), key=lambda i: mean_axes[i])
            axis_summary = {
                "mean_axis_rms_g": {AXIS_NAMES[i]: round(mean_axes[i], 5) for i in range(3)},
                "dominant_axis": AXIS_NAMES[dom_idx],
                "dominance_ratio": round(mean_axes[dom_idx] / vec_mag, 4) if vec_mag > 1e-9 else None,
            }

        # Determine early equipment drift watch (sub-threshold or sustained monotonic rise)
        vib_sigma_shift = baseline_shifts.get("vib_rms_sigma_shift")
        rel_vib_growth = (
            (recent_vib_mean - early_vib_mean) / max(early_vib_mean, 1e-4)
        )
        vib_r = float(vib_tr["pearson_r"] or 0.0)
        temp_r = float(temp_tr["pearson_r"] or 0.0)
        temp_delta = (
            (sum(v for _, v in temp_pts[-min(tail_n, len(temp_pts)):]) / min(tail_n, len(temp_pts)))
            - (sum(v for _, v in temp_pts[:min(tail_n, len(temp_pts))]) / min(tail_n, len(temp_pts)))
            if len(temp_pts) >= 10
            else 0.0
        )

        watch_eq = False
        if vib_sigma_shift is not None and abs(vib_sigma_shift) >= 1.5:
            watch_eq = True
            eq_notes.append(
                f"Recent trusted STEADY vibration mean shifted by {vib_sigma_shift:+.2f} sigma "
                "relative to active baseline; schedule physical pump/mounting inspection."
            )
        if vib_r >= 0.65 and rel_vib_growth >= 0.12:
            watch_eq = True
            eq_notes.append(
                f"Sustained upward STEADY vibration drift detected (+{rel_vib_growth*100:.1f}%, "
                f"r={vib_r:.2f}, slope={vib_tr['slope_per_hour']} g/h)."
            )
        if temp_r >= 0.75 and temp_delta >= 3.0:
            watch_eq = True
            eq_notes.append(
                f"Sustained casing temperature rise on trusted STEADY windows (+{temp_delta:.2f} C, "
                f"r={temp_r:.2f}); check pump load, airflow, or cooling."
            )
        if crest_summary and crest_summary["recent_vs_early_delta"] >= 1.0:
            watch_eq = True
            eq_notes.append(
                f"Peak-to-peak / RMS ratio increased by +{crest_summary['recent_vs_early_delta']:.2f}; "
                "inspect pump mounting and rotating assembly for intermittent mechanical impacts."
            )

        eq_trend = {
            "status": "watch_equipment_trend" if watch_eq else "stable",
            "trusted_steady_windows": steady_n,
            "active_baseline_id": bl["id"] if bl else None,
            "baseline_shifts": baseline_shifts,
            "vibration_rms_g": vib_tr,
            "temperature_c": temp_tr,
            "current_a": cur_tr if cur_pts else None,
            "crest_ratio_p2p_over_rms": crest_summary,
            "tri_axial_balance": axis_summary,
        }

    # Overall node advisory prioritization (Sensor path first, honoring Trust-Gated philosophy!)
    notes = sensor_notes + eq_notes
    if sensor_status in ("degraded_sensor_path", "watch_sensor_path") and eq_trend.get("status") == "watch_equipment_trend":
        advisory = "watch_sensor_and_equipment"
    elif sensor_status in ("degraded_sensor_path", "watch_sensor_path"):
        advisory = "watch_sensor_path"
    elif eq_trend.get("status") == "watch_equipment_trend":
        advisory = "watch_equipment_trend"
    elif steady_n < min_steady_windows:
        advisory = "insufficient_data"
        if not notes:
            notes.append(
                f"Collected {steady_n}/{min_steady_windows} trusted STEADY windows needed for mechanical trend estimation."
            )
    else:
        advisory = "healthy"
        if not notes:
            notes.append("Sensor path integrity and trusted STEADY mechanical trends are stable.")

    if steady_n >= 100 and completeness >= 0.98:
        confidence = "high"
    elif steady_n >= min_steady_windows:
        confidence = "moderate"
    elif total_w >= 10:
        confidence = "low"
    else:
        confidence = "insufficient_data"

    return {
        "node_id": node_id,
        "data_label": _data_label(sources),
        "window_span_ms": {"since_ms": window_start_ms, "until_ms": window_end_ms},
        "windows_analyzed": total_w,
        "trusted_steady_windows": steady_n,
        "quarantined_untrusted_windows": untrusted_count,
        "advisory_status": advisory,
        "confidence": confidence,
        "sensor_path": sensor_path,
        "equipment_trend": eq_trend,
        "inspection_notes": notes,
    }


def analyze_fleet_prognostics(
    conn: sqlite3.Connection,
    *,
    node_id: str | None = None,
    since_ms: int | None = None,
    until_ms: int | None = None,
    max_windows: int = 5000,
    min_steady_windows: int = 20,
) -> dict[str, Any]:
    """Run trust-gated prognostics across one node or all known nodes."""
    if node_id is not None:
        exists = conn.execute("SELECT 1 FROM nodes WHERE node_id = ?", (node_id,)).fetchone()
        node_ids = [node_id] if exists else [node_id]
    else:
        node_ids = [
            r[0] for r in conn.execute("SELECT node_id FROM nodes ORDER BY node_id ASC").fetchall()
        ]

    reports = [
        analyze_node_prognostics(
            conn,
            nid,
            since_ms=since_ms,
            until_ms=until_ms,
            max_windows=max_windows,
            min_steady_windows=min_steady_windows,
        )
        for nid in node_ids
    ]

    fleet_sources: Counter[str] = Counter()
    for r in conn.execute("SELECT data_source, COUNT(*) FROM nodes GROUP BY data_source"):
        fleet_sources[r[0]] += int(r[1])

    return {
        "generated_ms": time.time_ns() // 1_000_000,
        "read_only": True,
        "advisory_only": True,
        "trust_gated": True,
        "data_label": _data_label(fleet_sources),
        "disclaimer": PROGNOSTICS_DISCLAIMER,
        "node_count": len(reports),
        "nodes": reports,
    }
