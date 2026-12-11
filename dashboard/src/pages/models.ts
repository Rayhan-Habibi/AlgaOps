// Analytic method comparison: flag rates on live data (unlabelled), trust-gated
// edge prognostics, technician feedback calibration (PROP-011), and labelled
// SYNTHETIC evaluation (precision / recall / FPR / latency).

import type {
  EvaluationReport,
  FaultSummaryResponse,
  FeedbackCalibration,
  FleetPbrAssurance,
  FleetPrognostics,
  MethodComparison,
} from "../api/types";
import { ApiError, api } from "../api/client";
import { faultCodeLabel } from "../components/fault_hypotheses_card";
import { methodComparisonTable } from "../components/method_comparison_table";
import { fmtNumber, fmtPercent } from "../util/format";
import { fmtDateTime } from "../util/time";
import { h, replaceChildren, stateBox } from "../util/dom";
import { infoTooltip } from "../components/tooltip";

function advisoryChip(status: string): HTMLElement {
  const cls = status === "healthy" || status === "stable" ? "chip ok"
    : status.includes("sensor") || status.includes("equipment") || status.includes("degraded") ? "chip block"
    : "chip info";
  return h("span", { class: cls }, status.replace(/_/g, " "));
}

export function renderPrognosticsNodes(rep: FleetPrognostics): HTMLElement[] {
  const head: HTMLElement[] = [
    h("h3", {}, "Trust-gated edge prognostics & sensor-path forensics"),
    h("p", { class: "muted" }, rep.disclaimer),
  ];
  if (!rep.nodes.length) {
    return [...head, stateBox("empty", "No nodes recorded yet.")];
  }
  return [
    ...head,
    h("div", { class: "table-wrap" }, h("table", { class: "data", "data-testid": "prognostics-table" },
      h("thead", {}, h("tr", {},
        h("th", {}, "Node"),
        h("th", {}, "Advisory"),
        h("th", {}, "Sensor path"),
        h("th", {}, "Trusted STEADY"),
        h("th", {}, "Vib slope (g/h)"),
        h("th", {}, "Baseline shift (σ)"),
        h("th", {}, "Inspection note"))),
      h("tbody", {}, ...rep.nodes.map((n) => {
        const slope = n.equipment_trend.vibration_rms_g?.slope_per_hour ?? null;
        const sigma = n.equipment_trend.baseline_shifts?.["vib_rms_sigma_shift"] ?? null;
        const sensorIdx = n.sensor_path.health_index !== null ? `${n.sensor_path.health_index}/100` : "—";
        return h("tr", {},
          h("td", {}, n.node_id),
          h("td", {}, advisoryChip(n.advisory_status)),
          h("td", {}, `${sensorIdx} (${n.sensor_path.status.replace(/_/g, " ")})`),
          h("td", {}, `${n.trusted_steady_windows} (${n.quarantined_untrusted_windows} quarantined)`),
          h("td", {}, fmtNumber(slope, 4)),
          h("td", {}, fmtNumber(sigma, 2)),
          h("td", {}, n.inspection_notes[0] ?? "—"));
      })))),
  ];
}

export function renderCalibrationNodes(cal: FeedbackCalibration): HTMLElement[] {
  const t = cal.totals;
  const cfEntries = Object.entries(cal.shadow_counterfactuals);
  const recs = cal.threshold_advisories.recommendations;
  const items: (HTMLElement | null)[] = [
    h("h3", {}, "Technician feedback calibration & shadow counterfactuals"),
    h("p", { class: "muted" }, cal.disclaimer),
    h("dl", { class: "kv inline", "data-testid": "calibration-summary" },
      h("div", { class: "kv-item" }, h("dt", {}, "Alerts total / reviewed"), h("dd", {}, `${t.alerts_total} / ${t.reviewed_alerts}`)),
      h("div", { class: "kv-item" }, h("dt", {}, "True / false / unsure"), h("dd", {}, `${t.true_alarm} / ${t.false_alarm} / ${t.unsure}`)),
      h("div", { class: "kv-item" }, h("dt", {}, "Empirical precision"), h("dd", {}, fmtPercent(t.empirical_precision, 1))),
      h("div", { class: "kv-item" }, h("dt", {}, "False discovery rate"), h("dd", {}, fmtPercent(t.false_discovery_rate, 1))),
      h("div", { class: "kv-item" }, h("dt", {}, "Primary STEADY"), h("dd", {}, cal.primary_steady_method)),
      h("div", { class: "kv-item" }, h("dt", {}, "Auto-retuning"), h("dd", {}, "disabled (read-only advisory)"))),
    cfEntries.length ? h("div", { class: "table-wrap" }, h("table", { class: "data", "data-testid": "calibration-shadow-table" },
      h("caption", {}, "Shadow method counterfactuals on technician-reviewed CHECK_EQUIPMENT alerts"),
      h("thead", {}, h("tr", {},
        h("th", {}, "Method"),
        h("th", {}, "Episodes"),
        h("th", {}, "True alarms retained"),
        h("th", {}, "False alarms triggered"),
        h("th", {}, "False alarms avoided"),
        h("th", {}, "Counterfactual precision"))),
      h("tbody", {}, ...cfEntries.map(([m, v]) => h("tr", {},
        h("td", {}, m + (m === cal.primary_steady_method ? " (primary)" : "")),
        h("td", {}, String(v.episodes_evaluated)),
        h("td", {}, `${v.true_alarms_captured}/${v.true_alarms_total}`),
        h("td", {}, String(v.false_alarms_triggered)),
        h("td", {}, String(v.false_alarms_avoided)),
        h("td", {}, fmtPercent(v.counterfactual_precision, 1))))))) : null,
    h("p", { class: "small muted" }, cal.threshold_advisories.summary),
    recs.length ? h("ul", { class: "mini", "data-testid": "calibration-advisories" },
      ...recs.map((rc) => h("li", {},
        h("code", {}, rc.policy_key), ` (${rc.method}): ${rc.rationale}`))) : null,
    h("div", { class: "toolbar" },
      h("a", {
        class: "btn",
        href: "/api/analytics/calibration/dataset",
        download: "algaops-calibration-dataset.json",
      }, "Download labelled calibration dataset (JSON)")),
  ];
  return items.filter((x): x is HTMLElement => x !== null);
}

export function renderPbrAssuranceNodes(rep: FleetPbrAssurance): HTMLElement[] {
  const anchor = rep.audit_chain_anchor ? `Ascon-Hash256 #${rep.audit_chain_anchor.seq}` : "unanchored";
  const head: HTMLElement[] = [
    h("h3", {}, "PBR auxiliary regimes & Carbon-MRV operational ledger"),
    h("p", { class: "muted" }, `${rep.disclaimer} (Audit anchor: ${anchor})`),
  ];
  if (!rep.nodes.length) {
    return [...head, stateBox("empty", "No PBR auxiliary nodes recorded yet.")];
  }
  return [
    ...head,
    h("div", { class: "table-wrap" }, h("table", { class: "data", "data-testid": "pbr-assurance-table" },
      h("thead", {}, h("tr", {},
        h("th", {}, "Node"),
        h("th", {}, "Hydraulic / pneumatic regime"),
        h("th", {}, "Active / monitored (h)"),
        h("th", {}, "Duty cycle"),
        h("th", {}, "Trust-verified uptime"),
        h("th", {}, "Mean CT current"),
        h("th", {}, "Inspection guidance"))),
      h("tbody", {}, ...rep.nodes.map((n) => h("tr", {},
        h("td", {}, n.node_id),
        h("td", {}, advisoryChip(n.pbr_regime.hypothesis === "nominal_pbr_auxiliary" ? "healthy" : n.pbr_regime.hypothesis)),
        h("td", {}, `${fmtNumber(n.mrv_ledger.active_pumping_hours, 2)} / ${fmtNumber(n.mrv_ledger.monitored_window_hours, 2)}`),
        h("td", {}, fmtPercent(n.mrv_ledger.duty_cycle_ratio, 1)),
        h("td", {}, fmtPercent(n.mrv_ledger.trust_verified_uptime_ratio, 1)),
        h("td", {}, n.energy_assurance.mean_active_current_a != null ? `${fmtNumber(n.energy_assurance.mean_active_current_a, 2)} A` : "—"),
        h("td", {}, n.pbr_regime.recommended_inspection)))))),
  ];
}

export function renderFaultSummaryNodes(rep: FaultSummaryResponse): HTMLElement[] {
  const head: HTMLElement[] = [
    h("h3", {}, "Fault-signature inspection summary (last 24 h)"),
    h("p", { class: "muted" },
      `${rep.disclaimer} (${rep.decisions_with_hypotheses}/${rep.total_equipment_decisions} trusted CHECK_EQUIPMENT decisions with hypotheses)`),
  ];
  if (!rep.items.length) {
    return [...head, stateBox("empty", "No fault-signature hypotheses emitted in the last 24 hours.")];
  }
  return [
    ...head,
    h("div", { class: "table-wrap" }, h("table", { class: "data", "data-testid": "fault-summary-table" },
      h("thead", {}, h("tr", {},
        h("th", {}, "Hypothesis"),
        h("th", {}, "Component"),
        h("th", {}, "Top-1 count"),
        h("th", {}, "Total hits"),
        h("th", {}, "Mean / max conf"),
        h("th", {}, "Recommended inspection"))),
      h("tbody", {}, ...rep.items.map((it) => h("tr", {},
        h("td", {}, h("strong", {}, faultCodeLabel(it.code)), " ", h("code", {}, it.code)),
        h("td", {}, h("span", { class: "chip info" }, it.component)),
        h("td", { class: "mono" }, String(it.top1_count)),
        h("td", { class: "mono" }, String(it.occurrences)),
        h("td", { class: "mono" }, `${Math.round(it.mean_confidence * 100)}% / ${Math.round(it.max_confidence * 100)}%`),
        h("td", {}, it.action || "—")))))),
  ];
}

export function mountModels(root: HTMLElement): () => void {
  const live = h("section", { class: "card" });
  const faultBox = h("section", { class: "card" });
  const pbrBox = h("section", { class: "card" });
  const progBox = h("section", { class: "card" });
  const calBox = h("section", { class: "card" });
  const evalBox = h("section", { class: "card" });
  root.append(
    h("div", { class: "page-head" },
      h("span", { class: "page-idx" }, "06"),
      h("h2", {}, "Analytic methods"),
      infoTooltip("Shadow method comparison, fault-signature summary, PBR & Carbon-MRV assurance, trust-gated prognostics, and calibration.", "About analytic methods")),
    live, faultBox, pbrBox, progBox, calBox, evalBox);

  const loadLive = async () => {
    try {
      const r = await api.get<MethodComparison>("/api/analytics/methods");
      const modes = Object.entries(r.per_mode);
      replaceChildren(live, h("h3", {}, "Live data: how often each method flags trusted windows"),
        h("p", { class: "muted" }, r.note + " Only the primary method of a mode decides; the others are logged for comparison."),
        !modes.length ? stateBox("empty", "No trusted windows yet.")
          : h("div", { class: "table-wrap" }, h("table", { class: "data" }, h("thead", {}, h("tr", {}, h("th", {}, "Mode"), h("th", {}, "Method"),
            h("th", {}, "Evaluated"), h("th", {}, "Unavailable"), h("th", {}, "Flagged"), h("th", {}, "Flag rate"))),
            h("tbody", {}, ...modes.flatMap(([mode, ms]) => Object.entries(ms).map(([m, v]) => h("tr", {},
              h("td", {}, mode), h("td", {}, m), h("td", {}, String(v.evaluated)), h("td", {}, String(v.unavailable)),
              h("td", {}, String(v.flagged)), h("td", {}, fmtPercent(v.flag_rate, 2)))))))));
    } catch (e) {
      replaceChildren(live, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };

  const loadPrognostics = async () => {
    try {
      const rep = await api.get<FleetPrognostics>("/api/analytics/prognostics");
      replaceChildren(progBox, ...renderPrognosticsNodes(rep));
    } catch (e) {
      replaceChildren(progBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };

  const loadCalibration = async () => {
    try {
      const cal = await api.get<FeedbackCalibration>("/api/analytics/calibration");
      replaceChildren(calBox, ...renderCalibrationNodes(cal));
    } catch (e) {
      replaceChildren(calBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };

  const loadPbrAssurance = async () => {
    try {
      const rep = await api.get<FleetPbrAssurance>("/api/analytics/pbr-assurance");
      replaceChildren(pbrBox, ...renderPbrAssuranceNodes(rep));
    } catch (e) {
      replaceChildren(pbrBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };

  const runBtn = h("button", { class: "btn primary", "data-testid": "run-eval" }, "Run labelled evaluation");
  runBtn.addEventListener("click", async () => {
    try {
      await api.post("/api/analytics/evaluation", { full: false });
      void loadEval();
    } catch (e) {
      replaceChildren(evalBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  });
  const loadEval = async () => {
    try {
      const r = await api.get<{ state: string; error: string | null; report: EvaluationReport | null }>("/api/analytics/evaluation");
      const rep = r.report;
      const head = [h("h3", {}, "Labelled evaluation on synthetic scenarios"),
        h("p", { class: "disclaimer" }, rep?.disclaimer ?? "Runs every simulator scenario through the real pipeline "
          + "with ground truth kept outside the payloads. Results are synthetic, not field performance."),
        h("div", { class: "toolbar" }, runBtn, h("span", { class: "muted" }, `state: ${r.state}${r.error ? ` (${r.error})` : ""}`))];
      if (!rep) {
        replaceChildren(evalBox, ...head, stateBox("empty", "No evaluation report yet."));
      } else {
        const o = rep.overall;
        replaceChildren(evalBox, ...head,
          h("p", {}, `Generated ${fmtDateTime(rep.generated_ms)} · engine ${rep.engine_version} · `
            + `${rep.scenarios.length} scenarios · ${rep.wall_time_s} s`),
          methodComparisonTable({ "TrustGuard (CHECK_SENSOR on sensor/transport faults)": o.trust_detection,
                                  "System CHECK_EQUIPMENT on equipment faults": o.equipment_detection },
                                "Trust gate and attribution (all scenarios, per message)"),
          methodComparisonTable(o.methods_steady, "Equipment methods on trusted STEADY windows (shadow comparison)"),
          h("p", {}, `CHECK_EQUIPMENT raised on sensor/transport faults: ${o.attribution_errors} · `
            + `on untrusted data: ${o.untrusted_check_equipment}`),
          h("div", { class: "table-wrap" }, h("table", { class: "data" }, h("thead", {}, h("tr", {}, h("th", {}, "Scenario"), h("th", {}, "Messages"),
            h("th", {}, "Match expected"), h("th", {}, "Fault events detected"), h("th", {}, "Latency (s)"),
            h("th", {}, "Alerts"))),
            h("tbody", {}, ...rep.scenarios.map((sc) => h("tr", {}, h("td", { title: sc.description }, sc.name),
              h("td", {}, String(sc.messages)), h("td", {}, fmtPercent(sc.expected_match_rate, 1)),
              h("td", {}, `${sc.fault_events.filter((e) => e.detected).length}/${sc.fault_events.length}`),
              h("td", {}, sc.fault_events.map((e) => e.latency_s ?? "—").join(", ") || "—"),
              h("td", {}, Object.entries(sc.alerts_opened).map(([k, v]) => `${k}:${v}`).join(" ") || "—")))))));
      }
      if (r.state === "running") setTimeout(loadEval, 2000);
    } catch (e) {
      replaceChildren(evalBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };
  const loadFaultSummary = async () => {
    try {
      const rep = await api.get<FaultSummaryResponse>("/api/fault-summary", { hours: 24 });
      replaceChildren(faultBox, ...renderFaultSummaryNodes(rep));
    } catch (e) {
      replaceChildren(faultBox, stateBox("error", e instanceof ApiError ? e.message : "failed"));
    }
  };

  void loadLive();
  void loadFaultSummary();
  void loadPbrAssurance();
  void loadPrognostics();
  void loadCalibration();
  void loadEval();
  return () => undefined;
}
