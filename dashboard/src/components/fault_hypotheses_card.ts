// Ranked C11 fault-signature inspection hypotheses (PROP-002 & PROP-009 compliant).
// Never renders hypotheses when data is untrusted; always displays non-diagnostic disclaimer.

import type { Decision, FaultHypothesis } from "../api/types";
import { h } from "../util/dom";
import { tablerIcon } from "./icon";

export const FAULT_CODE_LABELS: Record<string, string> = {
  UNBALANCE: "Rotor / impeller unbalance",
  MISALIGNMENT: "Shaft / coupling misalignment",
  LOOSENESS: "Mechanical looseness",
  CAVITATION_AIRLOCK: "Pump cavitation / air-lock",
  IMPELLER_BPF: "Impeller blade-pass anomaly",
  ELECTRICAL_2LF: "Electrical 2× line-frequency",
  HYDRAULIC_OVERLOAD: "Hydraulic / sparger overload",
  COOLING_THERMAL: "Cooling / thermal rise",
  BEARING_SUSPECT: "Bearing suspect (800 Hz cap)",
  OTHER: "Other mechanical / process issue",
  NONE: "No fault found",
};

export const CONFIRMED_FAULT_OPTIONS: readonly { value: string; label: string }[] = [
  { value: "", label: "Confirmed fault (optional)" },
  { value: "UNBALANCE", label: "UNBALANCE — Rotor / impeller unbalance" },
  { value: "MISALIGNMENT", label: "MISALIGNMENT — Shaft / coupling" },
  { value: "LOOSENESS", label: "LOOSENESS — Base / mounting bolts" },
  { value: "CAVITATION_AIRLOCK", label: "CAVITATION_AIRLOCK — Suction / air-lock" },
  { value: "IMPELLER_BPF", label: "IMPELLER_BPF — Impeller blade obstruction" },
  { value: "ELECTRICAL_2LF", label: "ELECTRICAL_2LF — Motor electrical / stator" },
  { value: "HYDRAULIC_OVERLOAD", label: "HYDRAULIC_OVERLOAD — Sparger / head-loss" },
  { value: "COOLING_THERMAL", label: "COOLING_THERMAL — Shroud / ambient heat" },
  { value: "BEARING_SUSPECT", label: "BEARING_SUSPECT — Bearing wear" },
  { value: "OTHER", label: "OTHER — Different physical fault" },
  { value: "NONE", label: "NONE — Equipment inspected healthy" },
];

export function faultCodeLabel(code: string): string {
  return FAULT_CODE_LABELS[code] ?? code.replace(/_/g, " ");
}

function fmtEvidenceVal(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
}

function renderHypothesisRow(hyp: FaultHypothesis, rank: number, compact: boolean): HTMLElement {
  const pct = Math.max(0, Math.min(100, Math.round(hyp.confidence * 100)));
  const evEntries = Object.entries(hyp.evidence ?? {});
  const shownEv = compact ? evEntries.slice(0, 3) : evEntries;

  return h("li", { class: "hyp-item", "data-fault-code": hyp.code },
    h("div", { class: "hyp-row-head" },
      h("span", { class: "hyp-rank mono" }, `#${rank + 1}`),
      h("strong", { class: "hyp-title" }, faultCodeLabel(hyp.code)),
      h("span", { class: "chip info hyp-comp" }, hyp.component),
      h("span", { class: "hyp-conf mono" }, `${pct}%`)),
    h("div", { class: "hyp-bar", role: "progressbar", "aria-valuenow": pct, "aria-valuemin": 0, "aria-valuemax": 100 },
      h("span", { class: "hyp-bar-fill", style: `width:${pct}%` })),
    shownEv.length
      ? h("div", { class: "hyp-ev-chips" }, ...shownEv.map(([k, v]) =>
          h("span", { class: "hyp-ev mono" }, `${k}=${fmtEvidenceVal(v)}`)))
      : null,
    hyp.action
      ? h("p", { class: "hyp-action" }, hyp.action)
      : null);
}

export function faultHypothesesCard(
  d: Decision,
  opts: { compact?: boolean } = {},
): HTMLElement | null {
  // PROP-002 belt-and-suspenders guard: never display hypotheses on untrusted data
  if (!d.trust.trusted) return null;
  const hyps = d.fault_hypotheses ?? [];
  if (!hyps.length) return null;

  const compact = Boolean(opts.compact);
  const visible = compact ? hyps.slice(0, 2) : hyps;
  const hasBearing = visible.some((x) => x.code === "BEARING_SUSPECT");

  return h("div", {
    class: compact ? "hyp-box compact" : "hyp-box",
    "data-testid": "fault-hypotheses",
  },
    h("div", { class: "hyp-head" },
      h("span", { class: "hyp-head-title" },
        tablerIcon("engine", 20),
        h("strong", {}, "Inspection hypotheses")),
      h("span", { class: "chip info" }, "Advisory only")),
    h("ol", { class: "hyp-list" },
      ...visible.map((hyp, i) => renderHypothesisRow(hyp, i, compact))),
    h("p", { class: "hyp-disclaimer muted small" },
      hasBearing
        ? "Inspection hypothesis — not a certified ISO diagnosis. Bearing confidence is capped ≤50% due to 800 Hz ADXL345 bandwidth."
        : "Inspection hypothesis — not a certified ISO mechanical or bearing defect diagnosis."));
}
