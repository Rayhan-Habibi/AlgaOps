"""Technician feedback analytics, shadow-method counterfactuals, and calibration dataset export.

Implements the offline/controlled calibration analytics workflow for PROP-011:
  "Teknisi menandai alarm 'benar/palsu' untuk kalibrasi ambang dan penyusunan dataset uji."

Design invariants:
  1. Strictly READ-ONLY and NON-MUTATING: never alters active policy thresholds,
     baselines, C11 engine state, or canonical evaluation artifacts.
  2. Uses the latest recorded technician verdict per alert while surfacing
     multi-reviewer disagreements transparently.
  3. Gates threshold advisories behind a minimum labelled sample size so small
     or one-sided samples never produce noisy threshold tuning suggestions.
"""

from __future__ import annotations

import json
import sqlite3
import time
from collections import Counter
from typing import Any

METHODS = ("fixed", "zscore", "mahalanobis")
ALERT_KINDS = ("CHECK_SENSOR", "CHECK_EQUIPMENT")
DATASET_SCHEMA = "algaops.calibration_dataset.v1"

DISCLAIMER = (
    "READ-ONLY CALIBRATION ADVISORY: computed from technician-reviewed alerts stored in "
    "SQLite. No policy thresholds or baselines are modified automatically; any policy.toml "
    "change requires human engineering review and produces a new policy_hash."
)


def _data_label_from_sources(sources: Counter[str]) -> str:
    synthetic = sources.get("simulator", 0) + sources.get("replay", 0)
    hardware = sources.get("hardware", 0)
    if synthetic and hardware:
        return "MIXED: DEMO/SYNTHETIC + LIVE HARDWARE"
    if synthetic:
        return "DEMO / SYNTHETIC"
    if hardware:
        return "LIVE HARDWARE"
    return "NO DATA"


def _rate_stats(tp: int, fp: int, unsure: int, unreviewed: int) -> dict[str, Any]:
    definitive = tp + fp
    return {
        "alerts_total": tp + fp + unsure + unreviewed,
        "reviewed_alerts": tp + fp + unsure,
        "definitive_alerts": definitive,
        "unreviewed_alerts": unreviewed,
        "true_alarm": tp,
        "false_alarm": fp,
        "unsure": unsure,
        "empirical_precision": round(tp / definitive, 4) if definitive else None,
        "false_discovery_rate": round(fp / definitive, 4) if definitive else None,
    }


def _alert_decisions(conn: sqlite3.Connection, alert: dict[str, Any], limit: int = 500) -> list[dict[str, Any]]:
    end_ms = alert["closed_ms"] if alert["closed_ms"] is not None else (1 << 62)
    rows = conn.execute(
        "SELECT id, window_id, audit_seq, decision_json FROM diagnostics "
        "WHERE node_id = ? AND decided_ms BETWEEN ? AND ? AND outcome = ? "
        "ORDER BY id LIMIT ?",
        (alert["node_id"], alert["opened_ms"], end_ms, alert["kind"], limit),
    ).fetchall()
    out = []
    for r in rows:
        d = json.loads(r["decision_json"])
        d["id"] = int(r["id"])
        d["window_id"] = r["window_id"]
        d["audit_seq"] = r["audit_seq"]
        out.append(d)
    return out


def _quantile(sorted_vals: list[float], q: float) -> float | None:
    if not sorted_vals:
        return None
    if len(sorted_vals) == 1:
        return round(sorted_vals[0], 4)
    pos = q * (len(sorted_vals) - 1)
    lo = int(pos)
    hi = min(len(sorted_vals) - 1, lo + 1)
    frac = pos - lo
    return round(sorted_vals[lo] * (1.0 - frac) + sorted_vals[hi] * frac, 4)


def analyze_feedback_calibration(
    conn: sqlite3.Connection,
    *,
    policy_hash: str,
    policy_effective: dict[str, Any] | None = None,
    node_id: str | None = None,
    min_labelled_alerts: int = 5,
) -> dict[str, Any]:
    """Aggregate technician alert verdicts, shadow counterfactuals, and threshold advisories."""
    policy_effective = policy_effective or {}
    consecutive_req = max(
        1,
        int(
            policy_effective.get(
                "alert.confirm_windows",
                policy_effective.get("alert.open_consecutive", 3),
            )
        ),
    )

    clauses, args = [], []
    if node_id:
        clauses.append("a.node_id = ?")
        args.append(node_id)
    where = (" WHERE " + " AND ".join(clauses)) if clauses else ""

    alerts = [
        dict(r)
        for r in conn.execute(
            f"SELECT a.* FROM alerts a{where} ORDER BY a.id ASC",
            args,
        ).fetchall()
    ]

    alert_ids = [a["id"] for a in alerts]
    fb_by_alert: dict[int, list[dict[str, Any]]] = {aid: [] for aid in alert_ids}
    if alert_ids:
        fb_clauses = "WHERE f.alert_id IN (" + ",".join("?" for _ in alert_ids) + ")"
        for r in conn.execute(
            f"SELECT f.* FROM feedback f {fb_clauses} ORDER BY f.id ASC",
            alert_ids,
        ):
            fb_by_alert[int(r["alert_id"])].append(dict(r))

    tp = fp = unsure = unreviewed = 0
    total_fb_entries = 0
    multi_review_alerts = 0
    reviewer_disagreements = 0

    kind_counts: dict[str, Counter[str]] = {k: Counter() for k in ALERT_KINDS}
    node_counts: dict[str, Counter[str]] = {}
    sources: Counter[str] = Counter()

    # Episode-level tracking for shadow counterfactuals and score distributions
    eq_episodes: list[dict[str, Any]] = []
    eq_top_features: dict[str, Counter[str]] = {"true_alarm": Counter(), "false_alarm": Counter()}
    sensor_flags: dict[str, Counter[str]] = {"true_alarm": Counter(), "false_alarm": Counter()}
    method_scores: dict[str, dict[str, list[float]]] = {
        m: {"true_alarm": [], "false_alarm": []} for m in METHODS
    }

    for a in alerts:
        aid = int(a["id"])
        kind = a["kind"]
        nid = a["node_id"]
        nc = node_counts.setdefault(nid, Counter())
        kc = kind_counts.setdefault(kind, Counter())

        fbs = fb_by_alert.get(aid, [])
        total_fb_entries += len(fbs)
        if len(fbs) > 1:
            multi_review_alerts += 1
            if len({f["verdict"] for f in fbs}) > 1:
                reviewer_disagreements += 1

        if not fbs:
            verdict = "unreviewed"
            unreviewed += 1
        else:
            verdict = fbs[-1]["verdict"]
            if verdict == "true_alarm":
                tp += 1
            elif verdict == "false_alarm":
                fp += 1
            else:
                unsure += 1

        kc[verdict] += 1
        nc[verdict] += 1

        if verdict not in ("true_alarm", "false_alarm"):
            continue

        decs = _alert_decisions(conn, a)
        for d in decs:
            ds = d.get("data_source")
            if ds:
                sources[ds] += 1

        if kind == "CHECK_SENSOR":
            for d in decs:
                for fl in d.get("trust", {}).get("flags", []):
                    sensor_flags[verdict][fl] += 1
        elif kind == "CHECK_EQUIPMENT":
            # Evaluate each method across the episode's trusted decisions
            trusted_decs = [d for d in decs if d.get("trust", {}).get("trusted")]
            ep_methods: dict[str, dict[str, Any]] = {}
            for m in METHODS:
                flagged_count = 0
                max_run = 0
                cur_run = 0
                scores_in_ep: list[float] = []
                evaluated_count = 0
                for d in trusted_decs:
                    mr = d.get("methods", {}).get(m, {})
                    if mr.get("status") == "ok":
                        evaluated_count += 1
                        sc = mr.get("score")
                        if isinstance(sc, (int, float)):
                            scores_in_ep.append(float(sc))
                        if mr.get("anomalous"):
                            flagged_count += 1
                            cur_run += 1
                            if cur_run > max_run:
                                max_run = cur_run
                            tf = mr.get("top_feature")
                            if tf and m == d.get("decided_by"):
                                eq_top_features[verdict][tf] += 1
                        else:
                            cur_run = 0
                    else:
                        cur_run = 0
                peak_score = max(scores_in_ep) if scores_in_ep else None
                if peak_score is not None:
                    method_scores[m][verdict].append(peak_score)
                # Would this shadow method have opened an alert during this episode?
                effective_req = min(consecutive_req, len(trusted_decs)) if trusted_decs else consecutive_req
                would_alert = max_run >= effective_req if evaluated_count > 0 else False
                ep_methods[m] = {
                    "evaluated_windows": evaluated_count,
                    "flagged_windows": flagged_count,
                    "max_consecutive": max_run,
                    "peak_score": round(peak_score, 4) if peak_score is not None else None,
                    "would_trigger_alert": would_alert,
                }
            eq_episodes.append({"alert_id": aid, "node_id": nid, "verdict": verdict, "methods": ep_methods})

    # Shadow counterfactual aggregation on reviewed CHECK_EQUIPMENT episodes
    eq_tp_total = sum(1 for e in eq_episodes if e["verdict"] == "true_alarm")
    eq_fp_total = sum(1 for e in eq_episodes if e["verdict"] == "false_alarm")
    shadow_counterfactuals: dict[str, Any] = {}
    for m in METHODS:
        m_tp = sum(
            1 for e in eq_episodes
            if e["verdict"] == "true_alarm" and e["methods"][m]["would_trigger_alert"]
        )
        m_fp = sum(
            1 for e in eq_episodes
            if e["verdict"] == "false_alarm" and e["methods"][m]["would_trigger_alert"]
        )
        m_eval = sum(1 for e in eq_episodes if e["methods"][m]["evaluated_windows"] > 0)
        denom = m_tp + m_fp
        shadow_counterfactuals[m] = {
            "episodes_evaluated": m_eval,
            "true_alarms_captured": m_tp,
            "true_alarms_total": eq_tp_total,
            "false_alarms_triggered": m_fp,
            "false_alarms_avoided": eq_fp_total - m_fp,
            "false_alarms_total": eq_fp_total,
            "counterfactual_precision": round(m_tp / denom, 4) if denom else None,
            "true_alarm_retention_rate": round(m_tp / eq_tp_total, 4) if eq_tp_total else None,
        }

    # Build read-only threshold advisories
    eq_definitive = eq_tp_total + eq_fp_total
    advisories = _build_threshold_advisories(
        eq_definitive=eq_definitive,
        eq_tp_total=eq_tp_total,
        eq_fp_total=eq_fp_total,
        min_labelled_alerts=min_labelled_alerts,
        method_scores=method_scores,
        shadow_counterfactuals=shadow_counterfactuals,
        policy_effective=policy_effective,
    )

    # Check node sources fallback if no reviewed decisions yet
    if not sources:
        for r in conn.execute("SELECT data_source, COUNT(*) FROM nodes GROUP BY data_source"):
            sources[r[0]] += int(r[1])

    totals = _rate_stats(tp, fp, unsure, unreviewed)
    totals.update({
        "total_feedback_entries": total_fb_entries,
        "multi_review_alerts": multi_review_alerts,
        "reviewer_disagreements": reviewer_disagreements,
    })

    return {
        "policy_hash": policy_hash,
        "primary_steady_method": policy_effective.get(
            "method.steady",
            policy_effective.get("health.steady_method", "zscore"),
        ),
        "alert_open_consecutive": consecutive_req,
        "min_labelled_alerts": min_labelled_alerts,
        "data_label": _data_label_from_sources(sources),
        "advisory_only": True,
        "auto_applied": False,
        "disclaimer": DISCLAIMER,
        "totals": totals,
        "by_kind": {
            k: _rate_stats(
                c["true_alarm"], c["false_alarm"], c["unsure"], c["unreviewed"]
            )
            for k, c in kind_counts.items()
        },
        "by_node": {
            nid: _rate_stats(
                c["true_alarm"], c["false_alarm"], c["unsure"], c["unreviewed"]
            )
            for nid, c in sorted(node_counts.items())
        },
        "shadow_counterfactuals": shadow_counterfactuals,
        "attribution_drivers": {
            "equipment_top_features": {
                "true_alarm": dict(eq_top_features["true_alarm"].most_common()),
                "false_alarm": dict(eq_top_features["false_alarm"].most_common()),
            },
            "sensor_trust_flags": {
                "true_alarm": dict(sensor_flags["true_alarm"].most_common()),
                "false_alarm": dict(sensor_flags["false_alarm"].most_common()),
            },
        },
        "threshold_advisories": advisories,
    }


def _build_threshold_advisories(
    *,
    eq_definitive: int,
    eq_tp_total: int,
    eq_fp_total: int,
    min_labelled_alerts: int,
    method_scores: dict[str, dict[str, list[float]]],
    shadow_counterfactuals: dict[str, Any],
    policy_effective: dict[str, Any],
) -> dict[str, Any]:
    if eq_definitive < min_labelled_alerts:
        return {
            "status": "insufficient_labelled_alerts",
            "labelled_equipment_alerts": eq_definitive,
            "required_minimum": min_labelled_alerts,
            "recommendations": [],
            "summary": (
                f"Need at least {min_labelled_alerts} definitive technician-labelled CHECK_EQUIPMENT "
                f"alerts before generating threshold calibration advisories (currently {eq_definitive})."
            ),
        }

    method_distributions: dict[str, Any] = {}
    recommendations: list[dict[str, Any]] = []

    maha_raw = float(
        policy_effective.get(
            "health.maha_threshold",
            policy_effective.get("health.mahalanobis_threshold", 0.0),
        )
    )
    threshold_keys = {
        "zscore": ("health.z_threshold", float(policy_effective.get("health.z_threshold", 3.0))),
        "mahalanobis": (
            "health.maha_threshold",
            maha_raw if maha_raw > 0.0 else 3.5,
        ),
    }

    for m in METHODS:
        tp_s = sorted(method_scores[m]["true_alarm"])
        fp_s = sorted(method_scores[m]["false_alarm"])
        method_distributions[m] = {
            "true_alarm_episodes": len(tp_s),
            "false_alarm_episodes": len(fp_s),
            "true_alarm_peak_min": _quantile(tp_s, 0.0),
            "true_alarm_peak_median": _quantile(tp_s, 0.5),
            "false_alarm_peak_median": _quantile(fp_s, 0.5),
            "false_alarm_peak_p90": _quantile(fp_s, 0.9),
            "false_alarm_peak_max": _quantile(fp_s, 1.0),
        }

        if m in threshold_keys and fp_s:
            key_name, cur_thr = threshold_keys[m]
            fp_p90 = _quantile(fp_s, 0.9)
            fp_max = fp_s[-1]
            tp_min = tp_s[0] if tp_s else None

            if tp_min is not None and fp_max < tp_min and fp_max >= cur_thr:
                suggested = round((fp_max + tp_min) / 2.0, 3)
                recommendations.append({
                    "type": "threshold_separation_available",
                    "policy_key": key_name,
                    "method": m,
                    "current_value": cur_thr,
                    "suggested_review_value": suggested,
                    "rationale": (
                        f"All {len(fp_s)} reviewed false-alarm episodes for '{m}' peaked at <= {fp_max:.3f}, "
                        f"below the lowest reviewed true-alarm peak ({tp_min:.3f}). Reviewing {key_name} "
                        f"near {suggested:.3f} in policy.toml could suppress observed false alarms without "
                        "dropping reviewed true alarms."
                    ),
                })
            elif tp_min is not None and fp_p90 is not None and fp_max >= tp_min:
                recommendations.append({
                    "type": "overlapping_score_distributions",
                    "policy_key": key_name,
                    "method": m,
                    "current_value": cur_thr,
                    "suggested_review_value": None,
                    "rationale": (
                        f"False-alarm peak scores for '{m}' (max {fp_max:.3f}) overlap with true-alarm "
                        f"peaks (min {tp_min:.3f}). Raising {key_name} alone risks missing real anomalies; "
                        "prefer recapturing clean per-mode baselines or comparing multivariate Mahalanobis."
                    ),
                })
            elif tp_min is None and fp_max >= cur_thr:
                suggested = round(fp_max * 1.05, 3)
                recommendations.append({
                    "type": "false_alarm_only_sample",
                    "policy_key": key_name,
                    "method": m,
                    "current_value": cur_thr,
                    "suggested_review_value": suggested,
                    "rationale": (
                        f"Observed {len(fp_s)} false-alarm episodes for '{m}' (max peak {fp_max:.3f}) with "
                        f"0 labelled true alarms yet. Validate recall on injected fault scenarios before "
                        f"raising {key_name} toward {suggested:.3f}."
                    ),
                })

    # Shadow method comparison advisory (zscore vs mahalanobis)
    primary = str(
        policy_effective.get(
            "method.steady",
            policy_effective.get("health.steady_method", "zscore"),
        )
    )
    z_cf = shadow_counterfactuals.get("zscore", {})
    m_cf = shadow_counterfactuals.get("mahalanobis", {})
    if (
        primary == "zscore"
        and eq_fp_total > 0
        and m_cf.get("false_alarms_triggered", 0) < z_cf.get("false_alarms_triggered", 0)
        and m_cf.get("true_alarms_captured", 0) >= z_cf.get("true_alarms_captured", 0)
    ):
        avoided = z_cf["false_alarms_triggered"] - m_cf["false_alarms_triggered"]
        recommendations.append({
            "type": "shadow_method_outperforms_primary",
            "policy_key": "method.steady",
            "method": "mahalanobis",
            "current_value": primary,
            "suggested_review_value": "mahalanobis",
            "rationale": (
                f"Shadow Mahalanobis avoided {avoided} reviewed false-alarm episode(s) compared with "
                f"Z-score while retaining {m_cf['true_alarms_captured']}/{eq_tp_total} reviewed true "
                "alarms. Consider PO evaluation under DEC-003."
            ),
        })

    status = "ready" if recommendations else "within_expected_bounds"
    summary = (
        f"Evaluated {eq_definitive} definitive CHECK_EQUIPMENT alerts "
        f"({eq_tp_total} true_alarm, {eq_fp_total} false_alarm); "
        f"{len(recommendations)} advisory item(s) generated."
    )
    return {
        "status": status,
        "labelled_equipment_alerts": eq_definitive,
        "required_minimum": min_labelled_alerts,
        "method_score_distributions": method_distributions,
        "recommendations": recommendations,
        "summary": summary,
    }


def build_calibration_dataset(
    conn: sqlite3.Connection,
    *,
    gateway_id: str,
    engine_version: str,
    policy_hash: str,
    node_id: str | None = None,
) -> dict[str, Any]:
    """Export technician-labelled alert episodes and constituent window decisions as a dataset."""
    clauses = ["EXISTS (SELECT 1 FROM feedback f WHERE f.alert_id = a.id)"]
    args: list[Any] = []
    if node_id:
        clauses.append("a.node_id = ?")
        args.append(node_id)
    where = " WHERE " + " AND ".join(clauses)

    alerts = [
        dict(r)
        for r in conn.execute(
            f"SELECT a.* FROM alerts a{where} ORDER BY a.id ASC",
            args,
        ).fetchall()
    ]

    head = conn.execute("SELECT seq, hash FROM audit_events ORDER BY seq DESC LIMIT 1").fetchone()
    sources: Counter[str] = Counter()
    episodes: list[dict[str, Any]] = []

    for a in alerts:
        aid = int(a["id"])
        fbs = [
            {
                "id": int(r["id"]),
                "verdict": r["verdict"],
                "technician": r["technician"],
                "note": r["note"],
                "created_ms": int(r["created_ms"]),
            }
            for r in conn.execute(
                "SELECT * FROM feedback WHERE alert_id = ? ORDER BY id ASC",
                (aid,),
            )
        ]
        decs = _alert_decisions(conn, a)
        windows_out = []
        for d in decs:
            ds = d.get("data_source")
            if ds:
                sources[ds] += 1
            windows_out.append({
                "diag_id": d["id"],
                "window_id": d["window_id"],
                "audit_seq": d["audit_seq"],
                "seq": d.get("seq"),
                "boot_id": d.get("boot_id"),
                "timestamp_ms": d.get("timestamp_ms"),
                "decided_ms": d.get("decided_ms"),
                "data_source": ds,
                "mode": d.get("mode"),
                "outcome": d.get("outcome"),
                "method": d.get("method"),
                "decided_by": d.get("decided_by"),
                "baseline_id": d.get("baseline_id"),
                "trust": d.get("trust"),
                "features": d.get("features"),
                "methods": d.get("methods"),
                "reason": d.get("reason"),
            })
        episodes.append({
            "alert_id": aid,
            "node_id": a["node_id"],
            "kind": a["kind"],
            "status": a["status"],
            "opened_ms": int(a["opened_ms"]),
            "closed_ms": int(a["closed_ms"]) if a["closed_ms"] is not None else None,
            "summary": a["summary"],
            "last_reason": a["last_reason"],
            "consensus_verdict": fbs[-1]["verdict"] if fbs else None,
            "feedback_history": fbs,
            "window_count": len(windows_out),
            "windows": windows_out,
        })

    if not sources:
        for r in conn.execute("SELECT data_source, COUNT(*) FROM nodes GROUP BY data_source"):
            sources[r[0]] += int(r[1])

    return {
        "schema": DATASET_SCHEMA,
        "generated_ms": time.time_ns() // 1_000_000,
        "gateway_id": gateway_id,
        "engine_version": engine_version,
        "policy_hash": policy_hash,
        "data_label": _data_label_from_sources(sources),
        "disclaimer": DISCLAIMER,
        "audit_anchor": {"seq": int(head["seq"]), "hash": head["hash"]} if head else None,
        "episode_count": len(episodes),
        "episodes": episodes,
    }
