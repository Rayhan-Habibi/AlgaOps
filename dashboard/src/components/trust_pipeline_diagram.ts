// Compact 4-stage Trust-Gated Assurance Pipeline (progressive disclosure).
// Stage color identity: 01 #0081CF, 02 #0089BA, 03 #008E9B, 04 #845EC2.
// Stage explanations live in keyboard-accessible info-circle tooltips.

import type { GatewayStatus, NodeSummary } from "../api/types";
import { h } from "../util/dom";
import { tablerIcon, type IconName } from "./icon";
import { infoTooltip } from "./tooltip";

interface StageSpec {
  id: string;
  index: string;
  label: string;
  icon: IconName;
  metric: string;
  tip: string;
  fault: "ok" | "sensor" | "equip" | "neutral";
}

export function trustPipelineDiagram(
  status: GatewayStatus | null,
  nodes: NodeSummary[],
): HTMLElement {
  const liveCount = nodes.filter((n) => n.liveness === "live").length;
  const trustedCount = nodes.filter((n) => n.latest?.trust.trusted === true).length;
  const sensorCount = nodes.filter((n) => n.latest?.outcome === "CHECK_SENSOR").length;
  const equipCount = nodes.filter((n) => n.latest?.outcome === "CHECK_EQUIPMENT").length;
  const normalCount = nodes.filter((n) => n.latest?.outcome === "NORMAL").length;

  const s1Fault: StageSpec["fault"] = !nodes.length ? "neutral" : liveCount > 0 ? "ok" : "sensor";
  const s2Fault: StageSpec["fault"] = !nodes.length ? "neutral" : sensorCount > 0 ? "sensor" : "ok";
  const s3Fault: StageSpec["fault"] = !nodes.length ? "neutral" : equipCount > 0 ? "equip" : normalCount > 0 ? "ok" : "neutral";
  const lv = status?.audit.last_verification;
  const s4Fault: StageSpec["fault"] = !status ? "neutral" : lv ? (lv.ok ? "ok" : "equip") : "ok";

  const stages: StageSpec[] = [
    {
      id: "s1",
      index: "01",
      label: "Field Nodes",
      icon: "access-point",
      metric: nodes.length ? `${liveCount}/${nodes.length} live` : "0 nodes",
      tip: "Read-only vibration (800 Hz ADXL345), casing temperature (DS18B20), and optional clamp CT.",
      fault: s1Fault,
    },
    {
      id: "s2",
      index: "02",
      label: "TrustGuard",
      icon: "shield-lock",
      metric: sensorCount > 0 ? `${sensorCount} gate locked` : nodes.length ? `${trustedCount}/${nodes.length} trusted` : "Standby",
      tip: "Layer 1 checks 22 data integrity rules before diagnosis. Untrusted data stops here and never triggers CHECK EQUIPMENT.",
      fault: s2Fault,
    },
    {
      id: "s3",
      index: "03",
      label: "Equipment Health",
      icon: "engine",
      metric: equipCount > 0 ? `${equipCount} inspect` : normalCount > 0 ? `${normalCount} normal` : "Not evaluated",
      tip: "Layer 2 runs mode-aware fixed limits, Z-score, and Mahalanobis only on trusted windows.",
      fault: s3Fault,
    },
    {
      id: "s4",
      index: "04",
      label: "Audit Chain",
      icon: "link",
      metric: status ? `Chain #${status.audit.head_seq}` : "Offline",
      tip: "Tamper-evident Ascon-Hash256 (NIST SP 800-232) chain stored atomically in SQLite WAL with external checkpoints.",
      fault: s4Fault,
    },
  ];

  return h("section", { class: "pipeline-flow", "aria-label": "Trust-gated assurance pipeline" },
    h("div", { class: "pipeline-head" },
      h("h3", { class: "section-title" }, "Assurance pipeline"),
      infoTooltip(
        "Untrusted sensor windows stop at Stage 02 (TrustGuard) and never trigger CHECK EQUIPMENT.",
        "How the trust-gated pipeline works",
      )),
    h("ol", { class: "pipeline-grid" },
      ...stages.map((st) =>
        h("li", { class: `stage ${st.id} fault-${st.fault}` },
          h("div", { class: "stage-top" },
            h("span", { class: `stage-badge ${st.id}` }, st.index),
            tablerIcon(st.icon, 16, "stage-ico"),
            h("span", { class: "stage-label" }, st.label),
            infoTooltip(st.tip, `About ${st.label}`)),
          h("div", { class: "stage-metric" }, st.metric)))));
}
