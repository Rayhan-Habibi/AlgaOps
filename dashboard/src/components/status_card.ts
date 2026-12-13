// Per-node diagnostic status card — Marine Blue-Teal Instrumentation layout.
// Features a high-visibility 3-stage Operating Mode Track (OFF -> STARTUP 20s -> STEADY)
// and an elevated, latched Equipment Fault Diagnosis placard so transient anomalies
// remain clearly readable to field operators.

import type { Decision, Mode, NodeSummary, Outcome } from "../api/types";
import { OUTCOME_LABEL, flagText, fmtPercent, fmtUnit, outcomeClass } from "../util/format";
import { fmtAgo, fmtDuration } from "../util/time";
import { h, s } from "../util/dom";
import { tablerIcon, type IconName } from "./icon";
import { componentLabel, faultCodeLabel, faultHypothesesCard } from "./fault_hypotheses_card";
import { trustBlock } from "./trust_score";

const STARTUP_HOLD_MS = 20_000;

export interface StatusCardExtra {
  latchedEquip?: Decision | null;
  onDismissLatched?: () => void;
  detailsOpen?: boolean;
  onToggleDetails?: (open: boolean) => void;
}

function outcomeIcon(outcome: Outcome): IconName {
  if (outcome === "NORMAL") return "circle-check";
  if (outcome === "CHECK_SENSOR") return "alert-triangle";
  if (outcome === "CHECK_EQUIPMENT") return "alert-octagon";
  return "help-circle";
}

function modePillText(mode: Mode, timMs: number): string {
  if (mode === "STARTUP") {
    const sec = Math.min(20, Math.max(0, Math.round(timMs / 1000)));
    return `STARTUP · ${sec}s / 20s`;
  }
  if (mode === "STEADY") return "STEADY · ACTIVE";
  if (mode === "OFF") return "OFF · STANDBY";
  return "MODE PAUSED";
}

function operatingModeTrack(d: Decision | null): HTMLElement {
  const mode: Mode = d?.mode ?? "UNKNOWN";
  const tim = Math.max(0, d?.time_in_mode_ms ?? 0);
  const startupPct = mode === "STARTUP"
    ? Math.min(100, Math.max(6, Math.round((tim / STARTUP_HOLD_MS) * 100)))
    : mode === "STEADY" ? 100 : 0;
  const startupSec = Math.min(20, (tim / 1000)).toFixed(1);

  const stages: { key: "OFF" | "STARTUP" | "STEADY"; title: string; sub: string }[] = [
    {
      key: "OFF",
      title: "OFF",
      sub: mode === "OFF" ? `Standby · ${fmtDuration(tim)}` : "Idle (< 0.05 g)",
    },
    {
      key: "STARTUP",
      title: "STARTUP",
      sub: mode === "STARTUP" ? `Warm-up ${startupSec}s / 20s` : "20 s transient hold",
    },
    {
      key: "STEADY",
      title: "STEADY",
      sub: mode === "STEADY" ? `Active · ${fmtDuration(tim)}` : "Full fault diagnosis",
    },
  ];

  return h("div", {
    class: `regime-box mode-${mode.toLowerCase()}`,
    "data-testid": "operating-mode-track",
    role: "group",
    "aria-label": `Operating mode: ${mode}`,
  },
    h("div", { class: "regime-head" },
      h("span", { class: "regime-lbl" },
        tablerIcon("activity", 16),
        h("span", {}, "Machine Operating State")),
      mode === "UNKNOWN"
        ? h("span", { class: "regime-state-note sensor" }, "Paused · waiting for trusted telemetry")
        : mode === "STARTUP"
          ? h("span", { class: "regime-state-note startup mono" },
              `Hold ${Math.max(0, Math.ceil((STARTUP_HOLD_MS - tim) / 1000))}s more for STEADY diagnosis`)
          : mode === "STEADY"
            ? h("span", { class: "regime-state-note steady" }, "Spectral fault diagnosis armed")
            : h("span", { class: "regime-state-note off" }, "Pump / blower stopped")),
    h("div", { class: "regime-steps" },
      ...stages.map((st, idx) => {
        const isActive = mode === st.key;
        const isPassed = (mode === "STARTUP" && st.key === "OFF")
          || (mode === "STEADY" && st.key !== "STEADY");
        return h("div", {
          class: `regime-step step-${st.key.toLowerCase()}${isActive ? " is-active" : ""}${isPassed ? " is-passed" : ""}`,
        },
          h("div", { class: "regime-step-top" },
            h("span", { class: "regime-step-idx mono" }, String(idx + 1)),
            h("strong", { class: "regime-step-name mono" }, st.title),
            isActive ? tablerIcon("circle-filled", 14, "regime-live-dot") : null),
          h("span", { class: "regime-step-sub mono" }, st.sub),
          st.key === "STARTUP"
            ? s("svg", { class: "regime-prog-svg", viewBox: "0 0 100 6", preserveAspectRatio: "none", "aria-hidden": "true" },
                s("rect", { class: "regime-prog-bg", x: 0, y: 0, width: 100, height: 6, rx: 3 }),
                s("rect", { class: "regime-prog-fill", x: 0, y: 0, width: startupPct, height: 6, rx: 3 }))
            : null);
      })));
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
      return `Inspect ${componentLabel(top.component)} — ${faultCodeLabel(top.code)} (${Math.round(top.confidence * 100)}%)`;
    }
    const vib = d.features["vib_rms_g"];
    if (typeof vib === "number" && Number.isFinite(vib)) {
      return `Vibration ${vib.toFixed(3)} g exceeds ${d.mode} limit · hold STEADY >20 s for part-level diagnosis`;
    }
    return "Trusted anomaly confirmed · inspect pump/blower";
  }
  if (d.outcome === "NORMAL") {
    return `Within ${d.mode.toLowerCase()} baseline · data trusted`;
  }
  return "Data trusted · record a STEADY baseline in Tools → Baselines (or exceed 1.0 g) to trigger equipment alerts";
}

export function statusCard(
  n: NodeSummary,
  onOpen?: (n: NodeSummary) => void,
  extra: StatusCardExtra = {},
): HTMLElement {
  const d = n.latest;
  const outcome: Outcome = d?.outcome ?? "NOT_EVALUATED";
  const mode: Mode = d?.mode ?? "UNKNOWN";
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
      tablerIcon(mqttOnline ? "plug-connected" : "plug-connected-x", 16),
      h("span", { class: "meta-lbl" }, "MQTT link:"),
      h("strong", {}, n.connection ?? "—")),
    d?.method
      ? h("span", { class: "meta-item" },
          tablerIcon("adjustments", 16),
          h("span", { class: "meta-lbl" }, "Detector:"),
          h("strong", {}, d.method))
      : null,
    isStale
      ? h("span", { class: "meta-item stale-tag" },
          tablerIcon("clock", 16),
          h("span", {}, "Data stream: stale"))
      : null);

  // Show live hypotheses when currently CHECK_EQUIPMENT (or STEADY with active hypotheses
  // during an equipment alert); otherwise show latched equipment diagnosis while current
  // stream remains trusted (strictly honoring PROP-002!).
  let hypBanner: HTMLElement | null = null;
  if (d && d.trust.trusted && d.outcome === "CHECK_EQUIPMENT" && d.fault_hypotheses?.length) {
    hypBanner = faultHypothesesCard(d, { compact: false });
  } else if (d && d.trust.trusted && d.outcome === "CHECK_EQUIPMENT" && d.mode !== "STEADY") {
    hypBanner = h("div", { class: "hyp-startup-callout", role: "status" },
      tablerIcon("info-circle", 20),
      h("div", {},
        h("strong", {}, `Transient ${d.mode} vibration spike detected`),
        h("p", {}, "Part-level spectral diagnosis unlocks automatically once the pump or blower runs continuously for 20 s in STEADY mode.")));
  } else if (d && d.trust.trusted && extra.latchedEquip?.trust.trusted && extra.latchedEquip.fault_hypotheses?.length) {
    hypBanner = faultHypothesesCard(extra.latchedEquip, {
      compact: false,
      latched: true,
      onDismissLatched: extra.onDismissLatched,
    });
  }

  const detailsPanel = d
    ? h("details", {
        class: "card-details",
        open: Boolean(extra.detailsOpen),
        ontoggle: (ev: Event) => {
          extra.onToggleDetails?.((ev.currentTarget as HTMLDetailsElement).open);
        },
      },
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
      h("span", { class: `mode-pill mode-tag-${mode.toLowerCase()}` }, modePillText(mode, d?.time_in_mode_ms ?? 0))),

    h("header", { class: "status-head" },
      h("div", { class: "status-id" },
        h("h3", {}, n.node_id),
        h("span", { class: `src ${n.data_source}` },
          n.data_source === "hardware" ? "LIVE HARDWARE" : n.data_source.toUpperCase())),
      h("span", { class: "seen" },
        tablerIcon("clock", 16),
        h("span", {}, fmtAgo(n.last_seen_ms)))),

    h("p", { class: "summary-line", title: d?.reason ?? "" }, conciseSummary(d, n)),

    operatingModeTrack(d),

    hypBanner,

    metricsEl,
    metaStrip,

    d ? trustBlock(d.trust.score, d.trust.trusted, d.trust.flags) : null,

    n.open_alert ? h("div", { class: `alert-strip ${outcomeClass(n.open_alert.kind)}` },
      tablerIcon(outcomeIcon(n.open_alert.kind), 16),
      h("a", { class: "alert-strip-link", href: `#/events?alert=${n.open_alert.id}` },
        `Alert #${n.open_alert.id}: ${OUTCOME_LABEL[n.open_alert.kind]} · ${fmtAgo(n.open_alert.opened_ms)}`))
      : null,

    detailsPanel,

    onOpen ? h("div", { class: "card-foot" },
      h("button", { class: "link", onclick: () => onOpen(n) },
        h("span", {}, "Trends & details"),
        tablerIcon("arrow-right", 16))) : null);
}
