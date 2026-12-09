// AlgaOps Assurance bootstrap: self-hosted variable fonts, Marine Blue-Teal
// daylight theme (no dark/light toggle), boxed feature navigation with Tools
// dropdown, route load transition sweep, SSE stream, and offline service worker.

import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import "./styles/tokens.css";
import "./styles/main.css";
import type { GatewayStatus, NodeSummary } from "./api/types";
import { ApiError, api, saveToken, storedToken } from "./api/client";
import { EventStream } from "./api/events";
import { store } from "./state/store";
import { PRIMARY_ROUTES, TOOL_ROUTES, Router } from "./router";
import { dataSourceBanner } from "./components/data_source_banner";
import { connectionIndicator } from "./components/connection_indicator";
import { tablerIcon } from "./components/icon";
import { h, replaceChildren } from "./util/dom";

const banner = h("div", { class: "banner-slot" });
const conn = h("div", { class: "conn-slot" });
const routeProgress = h("div", { class: "route-progress", "aria-hidden": "true" });

const toolsMenu = h("details", { class: "nav-more" },
  h("summary", { class: "nav-box nav-more-btn" },
    tablerIcon("adjustments", 20, "nav-ico"),
    h("span", {}, "Tools"),
    tablerIcon("chevron-down", 16, "nav-chev")),
  h("div", { class: "nav-dropdown", role: "menu" },
    ...TOOL_ROUTES.map((r) =>
      h("a", { href: `#/${r.path}`, class: "nav-drop-item", role: "menuitem" },
        tablerIcon(r.icon, 20, "nav-ico"),
        h("span", {}, r.label)))));

// Close Tools dropdown cleanly on outside click or Escape
document.addEventListener("click", (ev) => {
  if (toolsMenu.open && !toolsMenu.contains(ev.target as Node)) {
    toolsMenu.open = false;
  }
});
document.addEventListener("keydown", (ev) => {
  if (ev.key === "Escape" && toolsMenu.open) toolsMenu.open = false;
});

const nav = h("nav", { class: "nav", "aria-label": "sections" },
  h("div", { class: "nav-inner" },
    ...PRIMARY_ROUTES.map((r) =>
      h("a", { href: `#/${r.path}`, class: "nav-box" },
        tablerIcon(r.icon, 20, "nav-ico"),
        h("span", {}, r.label))),
    toolsMenu));

const main = h("main", { id: "main", tabindex: "-1" });
const staleNote = h("div", { class: "stale-note", role: "alert", hidden: true });

function settingsDialog(): HTMLDialogElement {
  const input = h("input", { type: "password", autocomplete: "off", value: storedToken() ?? "",
                             "aria-label": "API token" });
  const dlg = h("dialog", { class: "settings" },
    h("form", { method: "dialog" },
      h("h3", {}, "Gateway access"),
      h("p", { class: "muted" }, "Only needed when the gateway is exposed on the plant LAN with an API token. "
        + "The token is stored in this browser only."),
      h("label", { class: "field-label" }, "API token", input),
      h("menu", {},
        h("button", { value: "cancel", class: "btn" }, "Cancel"),
        h("button", { value: "save", class: "btn primary", onclick: () => saveToken(input.value.trim() || null) }, "Save"))));
  return dlg;
}

const readOnlyChip = h("span", { class: "tip-wrap appbar-ro-wrap" },
  h("button", {
    type: "button",
    class: "appbar-chip ro-chip",
    "aria-label": "Read-only plant posture details",
    "aria-describedby": "tip-readonly-posture",
  }, tablerIcon("eye", 16), h("span", {}, "Read-only")),
  h("span", { id: "tip-readonly-posture", class: "tip-bubble tip-down", role: "tooltip" },
    "Read-only · local network · zero pump, blower, or PBR control."));

const settingsBtn = h("span", { class: "tip-wrap" },
  h("button", {
    type: "button",
    class: "btn appbar-btn icon-btn",
    "aria-label": "settings",
    "aria-describedby": "tip-settings-btn",
    onclick: () => dialog.showModal(),
  }, tablerIcon("settings", 20)),
  h("span", { id: "tip-settings-btn", class: "tip-bubble tip-down tip-right", role: "tooltip" },
    "Gateway API token settings"));

const dialog = settingsDialog();
document.getElementById("app")!.append(
  h("a", { class: "skip-link", href: "#main" }, "Skip to main content"),
  h("header", { class: "top" },
    h("div", { class: "top-inner" },
      h("div", { class: "brand" },
        h("img", { src: "/icon.svg", alt: "", width: 42, height: 42 }),
        h("div", { class: "brand-copy" },
          h("strong", {}, "AlgaOps Assurance"),
          readOnlyChip)),
      conn,
      h("div", { class: "top-actions" },
        h("a", { class: "btn appbar-btn", href: "/3d/", "data-testid": "open-3d" },
          tablerIcon("cube-3d-sphere", 20),
          h("span", {}, "3D Rig"),
          tablerIcon("external-link", 16)),
        settingsBtn))),
  banner, staleNote, nav, routeProgress, main,
  h("footer", {},
    h("div", { class: "foot-inner" },
      h("span", {}, "Inspection warnings for technicians only — no pump, blower or PBR control."),
      h("span", { class: "muted" }, "Thresholds are preliminary and not validated for industrial diagnosis."))),
  dialog);

function renderChrome(): void {
  const sState = store.get();
  replaceChildren(banner, dataSourceBanner(sState.status?.data.label, sState.status?.data.sources ?? {}));
  replaceChildren(conn, connectionIndicator(sState));
  if (!sState.apiOk && sState.status) {
    staleNote.hidden = false;
    staleNote.textContent = `Gateway unreachable (${sState.apiError}). Showing the last data received — it may be outdated.`;
  } else {
    staleNote.hidden = true;
  }
}

let refreshing = false;
export async function refresh(): Promise<void> {
  if (refreshing) return;
  refreshing = true;
  try {
    const [status, nodes] = await Promise.all([
      api.get<GatewayStatus>("/api/status"),
      api.get<{ nodes: NodeSummary[] }>("/api/nodes"),
    ]);
    store.set({ status, nodes: nodes.nodes, apiOk: true, apiError: null, lastRefreshMs: Date.now() });
  } catch (e) {
    store.set({ apiOk: false, apiError: e instanceof ApiError ? e.message : "unknown error" });
  } finally {
    refreshing = false;
  }
}

let pending: ReturnType<typeof setTimeout> | null = null;
function scheduleRefresh(delay = 400): void {
  if (pending) return;
  pending = setTimeout(() => { pending = null; void refresh(); }, delay);
}

store.subscribe(renderChrome);
renderChrome();
void refresh();
setInterval(refresh, 5000);

new EventStream({
  onState: (stream) => {
    store.set({ stream });
    if (stream === "open") scheduleRefresh(0);
  },
  onEvent: (e) => {
    if (e.type === "heartbeat" || e.type === "hello") return;
    store.pushEvent(e.type, e.data);
    scheduleRefresh();
  },
}).start();

new Router(main, nav, routeProgress).start();

if (typeof window !== "undefined") {
  (window as unknown as Record<string, unknown>).__algaops_store = store;
}

if ("serviceWorker" in navigator && location.protocol !== "file:") {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("/sw.js").catch(() => undefined);
  });
}
