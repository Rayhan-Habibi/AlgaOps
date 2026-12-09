// Hash router: #/overview, #/trends, ...
// Streamlined navigation: 5 prominent primary feature boxes + Tools dropdown,
// while preserving all 9 hash routes for deep links and automated tests.
// Triggers a non-blocking top load progress sweep + GPU view entrance animation.

import type { IconName } from "./components/icon";
import { mountAudit } from "./pages/audit";
import { mountBaselines } from "./pages/baselines";
import { mountEvents } from "./pages/events";
import { mountExport } from "./pages/export";
import { mountIntegrity } from "./pages/integrity";
import { mountModels } from "./pages/models";
import { mountOverview } from "./pages/overview";
import { mountReplay } from "./pages/replay";
import { mountTrends } from "./pages/trends";
import { h } from "./util/dom";

export type Mount = (root: HTMLElement) => () => void;

export interface RouteDef {
  path: string;
  label: string;
  icon: IconName;
  mount: Mount;
  group: "primary" | "tools";
}

export const PRIMARY_ROUTES: RouteDef[] = [
  { path: "overview", label: "Overview", icon: "layout-dashboard", mount: mountOverview, group: "primary" },
  { path: "trends", label: "Trends", icon: "chart-line", mount: mountTrends, group: "primary" },
  { path: "events", label: "Alerts & history", icon: "bell", mount: mountEvents, group: "primary" },
  { path: "integrity", label: "Data integrity", icon: "shield-check", mount: mountIntegrity, group: "primary" },
  { path: "audit", label: "Audit & Export", icon: "file-certificate", mount: mountAudit, group: "primary" },
];

export const TOOL_ROUTES: RouteDef[] = [
  { path: "export", label: "Evidence export", icon: "download", mount: mountExport, group: "tools" },
  { path: "baselines", label: "Baselines", icon: "target", mount: mountBaselines, group: "tools" },
  { path: "models", label: "Methods & PBR", icon: "book", mount: mountModels, group: "tools" },
  { path: "replay", label: "Scenario replay", icon: "player-play", mount: mountReplay, group: "tools" },
];

export const ROUTES: RouteDef[] = [...PRIMARY_ROUTES, ...TOOL_ROUTES];

export function currentPath(hash = location.hash): string {
  const p = hash.replace(/^#\/?/, "").split("?")[0];
  return ROUTES.some((r) => r.path === p) ? p : "overview";
}

export class Router {
  private cleanup: (() => void) | null = null;
  private current = "";
  private loaderTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(
    private readonly main: HTMLElement,
    private readonly nav: HTMLElement,
    private readonly progressBar?: HTMLElement,
  ) {}

  start(): void {
    window.addEventListener("hashchange", () => this.render());
    this.render();
  }

  private triggerProgress(): void {
    const bar = this.progressBar;
    if (!bar) return;
    if (this.loaderTimer) clearTimeout(this.loaderTimer);
    bar.classList.remove("is-loading");
    // Force reflow so rapid route clicks replay the sweep cleanly
    void bar.offsetWidth;
    bar.classList.add("is-loading");
    this.loaderTimer = setTimeout(() => {
      bar.classList.remove("is-loading");
      this.loaderTimer = null;
    }, 420);
  }

  render(force = false): void {
    const path = currentPath();
    const sameRoute = path === this.current;
    if (sameRoute && !force && !location.hash.includes("?")) return;

    this.cleanup?.();
    this.cleanup = null;
    const isTransition = this.current !== "";
    this.current = path;

    while (this.main.firstChild) this.main.removeChild(this.main.firstChild);

    for (const a of Array.from(this.nav.querySelectorAll("a"))) {
      const active = a.getAttribute("href") === `#/${path}`;
      a.classList.toggle("active", active);
      if (active) a.setAttribute("aria-current", "page");
      else a.removeAttribute("aria-current");
    }

    const isToolRoute = TOOL_ROUTES.some((r) => r.path === path);
    const toolsMenu = this.nav.querySelector<HTMLDetailsElement>("details.nav-more");
    if (toolsMenu) {
      toolsMenu.classList.toggle("active", isToolRoute);
      toolsMenu.open = false;
    }

    const stage = h("div", { class: isTransition ? "view-stage view-enter" : "view-stage" });
    this.main.append(stage);

    if (isTransition) this.triggerProgress();

    const route = ROUTES.find((r) => r.path === path) ?? ROUTES[0];
    this.cleanup = route.mount(stage);
    this.main.focus({ preventScroll: true });
  }
}
