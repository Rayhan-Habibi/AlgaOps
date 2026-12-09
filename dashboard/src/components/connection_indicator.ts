// Gateway / live-stream / MQTT broker translucent header chips using Tabler Icons.

import type { AppState } from "../state/store";
import { fmtAgo } from "../util/time";
import { h } from "../util/dom";
import { tablerIcon, type IconName } from "./icon";

function statusDotIcon(state: "ok" | "warn" | "bad"): IconName {
  if (state === "ok") return "circle-check-filled";
  if (state === "warn") return "alert-triangle-filled";
  return "alert-octagon-filled";
}

function pill(iconName: IconName, label: string, state: "ok" | "warn" | "bad", title: string): HTMLElement {
  return h("span", { class: `pill ${state}`, title },
    tablerIcon(iconName, 16, "pill-svc"),
    h("span", { class: "pill-lbl" }, label),
    tablerIcon(statusDotIcon(state), 14, "pill-state"));
}

export function connectionIndicator(s: AppState): HTMLElement {
  const apiPill = s.apiOk
    ? pill("router", "Gateway", "ok", `API reachable, refreshed ${fmtAgo(s.lastRefreshMs)}`)
    : pill("router", "Gateway", "bad", s.apiError ?? "gateway unreachable");
  const livePill = s.stream === "open"
    ? pill("broadcast", "Live", "ok", "Event stream connected")
    : pill("broadcast", "Live", s.stream === "connecting" ? "warn" : "bad", `Event stream ${s.stream}`);
  const mq = s.status?.mqtt;
  const brokerPill = !mq
    ? pill("plug-connected-x", "MQTT", "warn", "MQTT ingest disabled")
    : mq.state === "connected"
      ? pill("plug-connected", "MQTT", "ok", `Broker ${mq.host}:${mq.port}`)
      : pill("plug-connected-x", "MQTT", "bad", `Broker ${mq.state}${mq.last_error ? ` (${mq.last_error})` : ""}`);
  return h("div", { class: "conn", "data-testid": "connection" }, apiPill, livePill, brokerPill);
}
