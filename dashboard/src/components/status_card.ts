// Per-node diagnostic status card — Deep Ocean / progressive disclosure layout.
// One concise status line on the face; full backend reason & sequence metadata
// tucked inside a keyboard-operable "Details" disclosure panel.

import type { Decision, NodeSummary, Outcome } from "../api/types";
import { OUTCOME_LABEL, flagText, fmtPercent, fmtUnit, outcomeClass } from "../util/format";
import { fmtAgo } from "../util/time";
import { h } from "../util/dom";
import { tablerIcon, type IconName } from "./icon";
import { faultCodeLabel, faultHypothesesCard } from "./fault_hypotheses_card";
import { trustBlock } from "./trust_score";

function outcomeIcon(outcome: Outcome): IconName {
  if (outcome === "NORMAL") return "circle-check";
  if (outcome === "CHECK_SENSOR") return "alert-triangle";
  if (outcome === "CHECK_EQUIPMENT") return "alert-octagon";
  return "help-circle";
}

function conciseSummary(d: Decision | null, n: NodeSummary): string {
  if (!d) return "Awaiting first telemetry window · equipment not judged";
  if (d.outcome === "CHECK_SENSOR") {
    const staleMatch = /for\s+([\d.]+\s*s)/i.exec(d.reason);
    if (d.trust.flags.includes("STREAM_TIMEOUT") || staleMatch) {
      const dur = staleMatch ? staleMatch[1] : fmtAgo(n.last_seen_ms);
      return `No data for ${dur} · equipment not judged`;
    }
    const primary = d.trust.flags[0];
    return primary
      ? `${primary} detected · equipment not judged`
      : "Untrusted telemetry · equipment not judged";
  }
  if (d.outcome === "CHECK_EQUIPMENT") {
    const top = d.trust.trusted && d.fault_hypotheses?.length ? d.fault_hypotheses[0] : null;
    if (top) {
      return `Top hypothesis: ${faultCodeLabel(top.code)} (${Math.round(top.confidence * 100)}%)`;
    }
    const vib = d.features["vib_rms_g"];
    if (typeof vib === "number" && Number.isFinite(vib)) {
      return `Vibration ${vib.toFixed(3)} g deviation · inspect pump/blower`;
    }
    return "Trusted anomaly confirmed · inspect pump/blower";
  }
  if (d.outcome === "NORMAL") {
    return `Within ${d.mode.toLowerCase()} baseline · data trusted`;
  }
  return "Data trusted · baseline required to evaluate equipment";
}

export function statusCard(n: NodeSummary, onOpen?: (n: NodeSummary) => void): HTMLElement {
  const d = n.latest;
  const outcome: Outcome = d?.outcome ?? "NOT_EVALUATED";
  const f = d?.features ?? {};
  const cls = outcomeClass(outcome);
  const isStale = n.liveness !== "live";
  const hasTelemetry = f["vib_rms_g"] != null || f["temp_c"] != null || f["current_a"] != null;
  const mqttOnline = n.connection === "online";

  const metricsEl = hasTelemetry
    ? h("dl", { class: "kv metrics-grid" },
        h("div", { class: "m-cell" },
          h("dt", {}, tablerIcon("wave-sine", 16), h("span", {}, "Vibration")),
          h("dd", {}, fmtUnit(f["vib_rms_g"], "g", 3))),
        h("div", { class: "m-cell" },
          h("dt", {}, tablerIcon("temperature", 16), h("span", {}, "Temperature")),
          h("dd", {}, fmtUnit(f["temp_c"], "°C", 1))),
        h("div", { class: "m-cell" },
          h("dt", {}, tablerIcon("bolt", 16), h("span", {}, "Current")),
          h("dd", {}, fmtUnit(f["current_a"], "A", 2))),
        h("div", { class: "m-cell" },
          h("dt", {}, tablerIcon("percentage", 16), h("span", {}, "Completeness")),
          h("dd", {}, fmtPercent(n.completeness_10min, 1))))
    : h("div", { class: "no-metrics-row" },
        tablerIcon("activity", 16),
        h("span", {}, "No data yet"));

  const metaStrip = h("div", { class: "node-meta-strip" },
    h("span", { class: "meta-item" },
      tablerIcon("adjustments", 16),
      h("span", { class: "meta-lbl" }, "Mode:"),
      h("strong", {}, d?.mode ?? "UNKNOWN")),
    h("span", { class: "meta-item" },
      tablerIcon(mqttOnline ? "plug-connected" : "plug-connected-x", 16),
      h("span", { class: "meta-lbl" }, "MQTT link:"),
      h("strong", {}, n.connection ?? "—")),
    isStale
      ? h("span", { class: "meta-item stale-tag" },
          tablerIcon("clock", 16),
          h("span", {}, "Data stream: stale"))
      : null);

  const detailsPanel = d
    ? h("details", { class: "card-details" },
        h("summary", {},
          h("span", {}, "Details"),
          tablerIcon("chevron-down", 16, "chev")),
        h("div", { class: "details-body" },
          h("p", { class: "details-reason" }, d.reason),
          d.trust.explanation ? h("p", { class: "muted small" }, `TrustGuard: ${d.trust.explanation}`) : null,
          h("dl", { class: "kv compact" },
            h("dt", {}, "Sequence ID"), h("dd", { class: "mono" }, String(d.seq)),
            h("dt", {}, "Boot ID"), h("dd", { class: "mono" }, String(d.boot_id)),
            h("dt", {}, "Method"), h("dd", {}, d.method ?? "—"),
            d.trust.flags.length
              ? h("dt", {}, "Flags") : null,
            d.trust.flags.length
              ? h("dd", {}, d.trust.flags.map((fl) => `${fl} (${flagText(fl)})`).join("; ")) : null)))
    : null;

  return h("article", {
    class: `card status ${cls}`,
    "data-testid": "node-card",
    "data-node": n.node_id,
    "data-received-ms": d?.received_ms,
  },
    h("div", { class: `status-strip ${cls}` },
      h("span", { class: "outcome-wrap" },
        tablerIcon(outcomeIcon(outcome), 20),
        h("span", { class: "outcome", "data-testid": "outcome" }, OUTCOME_LABEL[outcome])),
      h("span", { class: `mode-pill ${d?.mode ? "known" : "unknown"}` }, d?.mode ?? "UNKNOWN")),

    h("header", { class: "status-head" },
      h("div", { class: "status-id" },
        h("h3", {}, n.node_id),
        h("span", { class: `src ${n.data_source}` },
          n.data_source === "hardware" ? "LIVE HARDWARE" : n.data_source.toUpperCase())),
      h("span", { class: "seen" },
        tablerIcon("clock", 16),
        h("span", {}, fmtAgo(n.last_seen_ms)))),

    h("p", { class: "summary-line", title: d?.reason ?? "" }, conciseSummary(d, n)),

    metricsEl,
    metaStrip,

    d ? trustBlock(d.trust.score, d.trust.trusted, d.trust.flags) : null,

    d && d.outcome === "CHECK_EQUIPMENT" ? faultHypothesesCard(d, { compact: true }) : null,

    n.open_alert ? h("div", { class: `alert-strip ${outcomeClass(n.open_alert.kind)}` },
      tablerIcon(outcomeIcon(n.open_alert.kind), 16),
      h("span", {}, `Alert #${n.open_alert.id}: ${OUTCOME_LABEL[n.open_alert.kind]} · ${fmtAgo(n.open_alert.opened_ms)}`))
      : null,

    detailsPanel,

    onOpen ? h("div", { class: "card-foot" },
      h("button", { class: "link", onclick: () => onOpen(n) },
        h("span", {}, "Trends & details"),
        tablerIcon("arrow-right", 16))) : null);
}
