// Overview: compact Trust-Gated pipeline, system summary strip, shared-cause
// fleet banner (when all nodes share a fault), node cards with latched equipment
// fault diagnosis & persistent details toggle, open alerts, live log.

import type { Alert, Decision, NodeSummary } from "../api/types";
import { api } from "../api/client";
import { store } from "../state/store";
import { statusCard } from "../components/status_card";
import { eventLog } from "../components/event_log";
import { trustPipelineDiagram } from "../components/trust_pipeline_diagram";
import { tablerIcon } from "../components/icon";
import { OUTCOME_LABEL, outcomeClass, shortHash } from "../util/format";
import { fmtAgo, fmtDuration } from "../util/time";
import { h, replaceChildren, stateBox } from "../util/dom";

const LATCH_WINDOW_MS = 15 * 60_000; // keep recent equipment fault visible for 15 min unless cleared

interface DiagListRow {
  id: number;
  node_id: string;
  outcome: string;
  trusted: boolean;
  seq: number;
  decided_ms: number;
}

function sharedCauseBanner(nodes: NodeSummary[]): HTMLElement | null {
  if (nodes.length < 2) return null;
  const outcomes = new Set(nodes.map((n) => n.latest?.outcome ?? "NOT_EVALUATED"));
  if (outcomes.size !== 1) return null;
  const onlyOutcome = [...outcomes][0];
  if (onlyOutcome === "NORMAL" || onlyOutcome === "NOT_EVALUATED") return null;

  const primaryFlags = nodes.map((n) => n.latest?.trust.flags[0] ?? (n.liveness !== "live" ? "STREAM_TIMEOUT" : ""));
  const uniqueFlags = new Set(primaryFlags.filter(Boolean));
  if (onlyOutcome === "CHECK_SENSOR" && uniqueFlags.size === 1) {
    const flag = [...uniqueFlags][0];
    return h("div", { class: "fleet-banner sensor", role: "status" },
      tablerIcon("alert-triangle", 20),
      h("strong", {}, `${nodes.length}/${nodes.length} sensors · ${flag}`),
      h("span", { class: "muted" }, "Equipment health is not evaluated while data is untrusted."));
  }
  if (onlyOutcome === "CHECK_EQUIPMENT") {
    return h("div", { class: "fleet-banner equip", role: "status" },
      tablerIcon("alert-octagon", 20),
      h("strong", {}, `${nodes.length}/${nodes.length} assets · CHECK EQUIPMENT`),
      h("span", { class: "muted" }, "Inspect circulation pumps and aeration blowers."));
  }
  return null;
}

export function mountOverview(root: HTMLElement): () => void {
  const flow = h("div", { class: "flow-slot" });
  const gw = h("section", { class: "strip", "data-testid": "gateway-strip" });
  const fleetBannerSlot = h("div", { class: "fleet-banner-slot" });
  const cards = h("section", { class: "grid cards" });
  const alerts = h("section", { class: "card" });
  const log = h("section", { class: "card" });

  const latchedEquipByNode = new Map<string, Decision>();
  const dismissedSeqByNode = new Map<string, number>();
  const openDetailsByNode = new Set<string>();
  const hydratedNodes = new Set<string>();

  root.append(
    h("div", { class: "page-head" },
      h("span", { class: "page-idx" }, "01"),
      h("h2", {}, "Overview")),
    flow,
    gw,
    fleetBannerSlot,
    cards,
    h("div", { class: "grid two" }, alerts, log),
  );

  let alertsData: Alert[] | null = null;
  let alertsErr: string | null = null;

  const hydrateRecentEquipmentFault = async (nodeId: string) => {
    if (hydratedNodes.has(nodeId)) return;
    hydratedNodes.add(nodeId);
    try {
      const list = await api.get<{ items: DiagListRow[] }>("/api/diagnostics", {
        node_id: nodeId,
        outcome: "CHECK_EQUIPMENT",
        limit: 8,
      });
      const now = Date.now();
      for (const row of list.items) {
        if (!row.trusted || now - row.decided_ms > LATCH_WINDOW_MS) continue;
        if (dismissedSeqByNode.get(nodeId) === row.seq) break;
        const det = await api.get<{ decision: Decision }>(`/api/diagnostics/${row.id}`);
        if (det.decision.trust.trusted && det.decision.fault_hypotheses?.length) {
          if (!latchedEquipByNode.has(nodeId)) {
            latchedEquipByNode.set(nodeId, det.decision);
            render();
          }
          break;
        }
      }
    } catch {
      /* optional UX hydration: ignore network/mock errors */
    }
  };

  const loadAlerts = async () => {
    try {
      alertsData = (await api.get<{ items: Alert[] }>("/api/alerts", { status: "open" })).items;
      alertsErr = null;
    } catch (e) {
      alertsErr = (e as Error).message;
    }
    render();
  };

  const render = () => {
    const s = store.get();
    const st = s.status;
    replaceChildren(flow, trustPipelineDiagram(st, s.nodes));

    for (const n of s.nodes) {
      const d = n.latest;
      if (d && d.outcome === "CHECK_EQUIPMENT" && d.trust.trusted && d.fault_hypotheses?.length) {
        if (dismissedSeqByNode.get(n.node_id) !== d.seq) {
          latchedEquipByNode.set(n.node_id, d);
        }
      } else if (!hydratedNodes.has(n.node_id)) {
        void hydrateRecentEquipmentFault(n.node_id);
      }
    }

    replaceChildren(gw, st
      ? h("dl", { class: "kv inline" },
          h("div", { class: "kv-item" }, h("dt", {}, "Gateway"), h("dd", { class: "mono" }, `${st.gateway_id} · ${st.site}`)),
          h("div", { class: "kv-item" }, h("dt", {}, "Uptime"), h("dd", { class: "mono" }, fmtDuration((st.uptime_s ?? 0) * 1000))),
          h("div", { class: "kv-item" }, h("dt", {}, "Policy"), h("dd", { class: "mono", title: st.policy.hash },
            `${st.policy.name ?? "?"} ${st.policy.version ?? ""} (${shortHash(st.policy.hash, 8)})`)),
          h("div", { class: "kv-item" }, h("dt", {}, "Accepted"), h("dd", { class: "mono" }, String(st.pipeline.accepted))),
          h("div", { class: "kv-item" }, h("dt", {}, "Rejected / Retry"),
            h("dd", { class: "mono" }, `${st.pipeline.rejected} / ${st.pipeline.duplicate_deliveries}`)),
          h("div", { class: "kv-item" }, h("dt", {}, "Latency p95"),
            h("dd", { class: "mono" }, st.pipeline.latency_ms.p95 !== null ? `${st.pipeline.latency_ms.p95} ms` : "—")),
          h("div", { class: "kv-item" }, h("dt", {}, "Audit head"), h("dd", { class: "mono" }, `#${st.audit.head_seq}`)),
          h("div", { class: "kv-item" }, h("dt", {}, "Verification"),
            h("dd", {}, st.audit.last_verification
              ? `${st.audit.last_verification.ok ? "OK" : "FAILED"}` : "Not run")),
          h("div", { class: "kv-item" }, h("dt", {}, "Posture"), h("dd", {}, "read-only · local LAN")))
      : (s.apiError ? stateBox("error", `Gateway unreachable: ${s.apiError}`)
        : stateBox("loading", "Connecting to gateway…")));

    const fb = sharedCauseBanner(s.nodes);
    replaceChildren(fleetBannerSlot, fb);

    if (!s.apiOk && !s.nodes.length) {
      replaceChildren(cards, s.apiError ? stateBox("error", "No data: the gateway API is not reachable.")
        : stateBox("loading", "Loading nodes…"));
    } else if (!s.nodes.length) {
      replaceChildren(cards, stateBox("empty", "No sensor node has reported yet. Start a node or run a Replay scenario."));
    } else {
      replaceChildren(cards, ...s.nodes.map((n) => {
        const latched = latchedEquipByNode.get(n.node_id) ?? null;
        return statusCard(n, (node) => {
          store.set({ selectedNode: node.node_id });
          location.hash = "#/trends";
        }, {
          latchedEquip: latched,
          onDismissLatched: latched ? () => {
            dismissedSeqByNode.set(n.node_id, latched.seq);
            latchedEquipByNode.delete(n.node_id);
            render();
          } : undefined,
          detailsOpen: openDetailsByNode.has(n.node_id),
          onToggleDetails: (isOpen) => {
            if (isOpen) openDetailsByNode.add(n.node_id);
            else openDetailsByNode.delete(n.node_id);
          },
        });
      }));
    }

    replaceChildren(alerts, h("h3", {}, "Open alerts"),
      alertsErr ? stateBox("error", alertsErr)
        : alertsData === null ? stateBox("loading", "Loading…")
          : !alertsData.length ? stateBox("empty", "No open alerts.")
            : h("ul", { class: "alert-list" }, ...alertsData.map((a) =>
              h("li", { class: outcomeClass(a.kind) },
                h("a", { href: `#/events?alert=${a.id}` }, `#${a.id} ${a.node_id}`),
                ` · ${OUTCOME_LABEL[a.kind]} · ${fmtAgo(a.opened_ms)}`))));
    replaceChildren(log, h("h3", {}, "Live events"), eventLog(s.liveEvents));
  };

  const unsub = store.subscribe((s) => {
    render();
    if (s.liveEvents[0]?.type === "alert") void loadAlerts();
  });
  render();
  void loadAlerts();
  const timer = setInterval(loadAlerts, 15_000);
  return () => {
    unsub();
    clearInterval(timer);
  };
}
