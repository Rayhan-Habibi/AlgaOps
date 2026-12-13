// Ranked C11 fault-signature inspection hypotheses (PROP-002 & PROP-009 compliant).
// Never renders hypotheses when data is untrusted; always displays non-diagnostic disclaimer.
// Strict-CSP compliant: uses SVG geometry instead of inline style="" attributes.

import type { Decision, FaultHypothesis } from "../api/types";
import { h, s } from "../util/dom";
import { fmtAgo } from "../util/time";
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

export const COMPONENT_LABELS: Record<string, string> = {
  ROTOR_IMPELLER: "Pump Impeller / Blower Rotor",
  COUPLING: "Motor–Shaft Coupling",
  MOUNTING: "Baseplate & Mounting Bolts",
  HYDRAULIC: "Suction Line & Impeller Chamber",
  IMPELLER_BLADES: "Impeller Vanes / Blade Pass",
  MOTOR_ELECTRICAL: "Motor Stator / Electrical Supply",
  COOLING: "Motor Cooling Shroud / Fan",
  BEARING: "Shaft Bearing Housing",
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

export function componentLabel(comp: string): string {
  return COMPONENT_LABELS[comp] ?? comp.replace(/_/g, " ");
}

function fmtEvidenceVal(v: number | null): string {
  if (v === null || !Number.isFinite(v)) return "—";
  return Math.abs(v) >= 10 ? v.toFixed(1) : v.toFixed(2);
}

function confidenceBarSvg(pct: number): SVGSVGElement {
  return s("svg", {
    class: "hyp-bar-svg",
    viewBox: "0 0 100 10",
    preserveAspectRatio: "none",
    role: "progressbar",
    "aria-label": "Hypothesis confidence",
    "aria-valuenow": pct,
    "aria-valuemin": 0,
    "aria-valuemax": 100,
  },
    s("rect", { class: "hyp-bar-track", x: 0, y: 0, width: 100, height: 10, rx: 5 }),
    s("rect", { class: "hyp-bar-fill", x: 0, y: 0, width: Math.max(pct, 2), height: 10, rx: 5 }));
}

function renderHypothesisRow(hyp: FaultHypothesis, rank: number, compact: boolean): HTMLElement {
  const pct = Math.max(0, Math.min(100, Math.round(hyp.confidence * 100)));
  const evEntries = Object.entries(hyp.evidence ?? {});
  const shownEv = compact ? evEntries.slice(0, 4) : evEntries;
  const humanPart = componentLabel(hyp.component);

  return h("li", { class: `hyp-item ${rank === 0 ? "top-hyp" : ""}`, "data-fault-code": hyp.code },
    h("div", { class: "hyp-row-head" },
      h("span", { class: "hyp-rank mono" }, `#${rank + 1}`),
      h("strong", { class: "hyp-title" }, faultCodeLabel(hyp.code)),
      h("span", { class: "hyp-conf mono" }, `${pct}%`)),

    h("div", { class: "hyp-target-row" },
      tablerIcon("target", 16),
      h("span", { class: "hyp-target-lbl" }, "Inspect part:"),
      h("strong", { class: "hyp-target-part" }, humanPart),
      h("span", { class: "chip info hyp-comp mono" }, hyp.component)),

    confidenceBarSvg(pct),

    hyp.action
      ? h("div", { class: "hyp-action-box" },
          tablerIcon("circle-check", 16),
          h("p", { class: "hyp-action" }, hyp.action))
      : null,

    shownEv.length
      ? h("div", { class: "hyp-ev-chips" }, ...shownEv.map(([k, v]) =>
          h("span", { class: "hyp-ev mono" }, `${k}=${fmtEvidenceVal(v)}`)))
      : null);
}

export interface FaultCardOptions {
  compact?: boolean;
  latched?: boolean;
  onDismissLatched?: () => void;
}

export function faultHypothesesCard(
  d: Decision,
  opts: FaultCardOptions = {},
): HTMLElement | null {
  // PROP-002 belt-and-suspenders guard: never display hypotheses on untrusted data
  if (!d.trust.trusted) return null;
  const hyps = d.fault_hypotheses ?? [];
  if (!hyps.length) return null;

  const compact = Boolean(opts.compact);
  const latched = Boolean(opts.latched);
  const visible = compact ? hyps.slice(0, 3) : hyps;
  const hasBearing = visible.some((x) => x.code === "BEARING_SUSPECT");

  return h("section", {
    class: `${compact ? "hyp-box compact" : "hyp-box"}${latched ? " latched" : " active-fault"}`,
    "data-testid": "fault-hypotheses",
    "aria-label": "Equipment inspection hypotheses",
  },
    h("div", { class: "hyp-head" },
      h("div", { class: "hyp-head-left" },
        tablerIcon("engine", 20),
        h("div", { class: "hyp-head-titles" },
          h("strong", { class: "hyp-banner-title" },
            latched ? "Last detected equipment fault (latched)" : "Equipment fault · specific parts to inspect"),
          latched
            ? h("span", { class: "hyp-latched-sub mono" }, `Captured at seq #${d.seq} · ${fmtAgo(d.decided_ms)}`)
            : h("span", { class: "hyp-latched-sub" }, `Evaluated in STEADY mode · ranked by spectral evidence`))),
      h("div", { class: "hyp-head-actions" },
        h("span", { class: "chip info" }, "Advisory only"),
        latched && opts.onDismissLatched
          ? h("button", { type: "button", class: "btn hyp-dismiss-btn", onclick: opts.onDismissLatched }, "Clear")
          : null)),
    h("ol", { class: "hyp-list" },
      ...visible.map((hyp, i) => renderHypothesisRow(hyp, i, compact))),
    h("p", { class: "hyp-disclaimer muted small" },
      hasBearing
        ? "Inspection hypothesis — not a certified ISO diagnosis. Bearing confidence is capped ≤50% due to 800 Hz ADXL345 bandwidth."
        : "Inspection hypothesis — not a certified ISO mechanical or bearing defect diagnosis."));
}
