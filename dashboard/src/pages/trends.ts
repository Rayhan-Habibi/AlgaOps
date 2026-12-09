// Trends: vibration / temperature / current / TrustScore over time with
// Marine Blue-Teal series ramp, mode bands, 5 min..7 d range selector,
// and ResizeObserver 1:1 CSS-pixel SVG sizing so text stays crisp on zoom.

import type { Trend } from "../api/types";
import { ApiError, api } from "../api/client";
import { store } from "../state/store";
import { trendChart, type ChartOptions } from "../components/trend_chart";
import { modeLegend } from "../components/mode_bands";
import { infoTooltip } from "../components/tooltip";
import { h, replaceChildren, s, stateBox } from "../util/dom";

const METRICS: Record<string, { label: string; unit: string; digits: number; series: ChartOptions["seriesClass"] }> = {
  vib_rms_g: { label: "Vibration RMS", unit: "g", digits: 3, series: "s1" },
  temp_c: { label: "Casing temperature", unit: "°C", digits: 1, series: "s2" },
  current_a: { label: "Motor current", unit: "A", digits: 2, series: "s3" },
  trust_score: { label: "TrustScore", unit: "score", digits: 0, series: "s5" },
};
const RANGES: Record<string, number> = {
  "5 min": 5 * 60e3,
  "15 min": 15 * 60e3,
  "1 h": 3600e3,
  "6 h": 6 * 3600e3,
  "24 h": 24 * 3600e3,
  "7 d": 7 * 24 * 3600e3,
};

function trendSummaryStrip(t: Trend, unit: string, digits: number): HTMLElement {
  const pts = t.points.filter((p) => p.mean !== null && p.min !== null && p.max !== null);
  if (!pts.length) {
    return h("div", { class: "chart-stats muted" }, "No readings in selected window");
  }
  const latest = pts[pts.length - 1].mean as number;
  const min = Math.min(...pts.map((p) => p.min as number));
  const max = Math.max(...pts.map((p) => p.max as number));
  const mean = pts.reduce((a, p) => a + (p.mean as number), 0) / pts.length;
  const suffix = unit === "score" ? "" : ` ${unit}`;
  return h("div", { class: "chart-stats" },
    h("span", { class: "cs-item" }, h("span", { class: "muted" }, "Latest "), h("strong", {}, `${latest.toFixed(digits)}${suffix}`)),
    h("span", { class: "cs-item" }, h("span", { class: "muted" }, "Mean "), h("strong", {}, `${mean.toFixed(digits)}${suffix}`)),
    h("span", { class: "cs-item" }, h("span", { class: "muted" }, "Range "), h("strong", {}, `${min.toFixed(digits)}–${max.toFixed(digits)}${suffix}`)),
    h("span", { class: "cs-item" }, h("span", { class: "muted" }, "Buckets "), h("strong", {}, String(pts.length))));
}

export function nodeSelect(onChange: () => void): HTMLSelectElement {
  const sel = h("select", { "aria-label": "sensor node" });
  let signature = "";
  const fill = (): boolean => {
    const st = store.get();
    const cur = store.selectedNode()?.node_id ?? "";
    const sig = `${cur}|${st.nodes.map((n) => n.node_id).join(",")}`;
    if (sig === signature) return false;
    const first = signature === "" || signature.startsWith("|");
    signature = sig;
    replaceChildren(sel, ...st.nodes.map((n) =>
      h("option", { value: n.node_id, selected: n.node_id === cur }, `${n.node_id} (${n.data_source})`)));
    return first && st.nodes.length > 0;
  };
  sel.addEventListener("change", () => {
    store.set({ selectedNode: sel.value });
    onChange();
  });
  fill();
  const unsub = store.subscribe(() => {
    if (!sel.isConnected && signature !== "") {
      unsub();
      return;
    }
    if (fill()) onChange();
  });
  return sel;
}

export function mountTrends(root: HTMLElement): () => void {
  const charts = h("div", { class: "charts" });
  let range = "1 h";
  const rangeSel = h("select", { "aria-label": "time range" },
    ...Object.keys(RANGES).map((r) => h("option", { value: r, selected: r === range }, r)));
  rangeSel.addEventListener("change", () => { range = rangeSel.value; void load(); });
  const sel = nodeSelect(() => void load());
  root.append(
    h("div", { class: "page-head" },
      h("span", { class: "page-idx" }, "02"),
      h("h2", {}, "Trends"),
      infoTooltip("Shaded bands show min–max envelopes and operating modes; top bars mark CHECK SENSOR and CHECK EQUIPMENT.", "About trend charts")),
    h("div", { class: "toolbar" },
      h("label", {}, "Node ", sel),
      h("label", {}, "Range ", rangeSel),
      s("svg", { viewBox: "0 0 280 16", class: "legend-svg" }, modeLegend()),
      h("span", { class: "legend-mk" },
        h("span", { class: "sw mk-sensor" }), "CHECK SENSOR",
        h("span", { class: "sw mk-equip" }), "CHECK EQUIPMENT")),
    charts);

  let latestResults: Trend[] = [];
  let lastRenderWidth = 0;

  const measurePlotWidth = (): number => {
    const w = charts.clientWidth || root.clientWidth || window.innerWidth || 1200;
    return Math.max(320, Math.round(w - 52));
  };

  const renderCharts = (): void => {
    if (!latestResults.length) return;
    const plotW = measurePlotWidth();
    lastRenderWidth = plotW;
    replaceChildren(charts, ...latestResults.map((t) => {
      const meta = METRICS[t.metric];
      return h("section", { class: "card chart", "data-testid": `chart-${t.metric}` },
        h("div", { class: "chart-head" },
          h("h3", {}, `${meta.label} (${meta.unit})`),
          trendSummaryStrip(t, meta.unit, meta.digits)),
        trendChart(t, { width: plotW, height: 280, unit: meta.unit, digits: meta.digits, seriesClass: meta.series }));
    }));
  };

  // Keep SVG text at exact 1:1 CSS pixels when zooming in/out or resizing window
  let resizeRaf: number | null = null;
  const scheduleResize = (): void => {
    if (resizeRaf !== null) return;
    resizeRaf = requestAnimationFrame(() => {
      resizeRaf = null;
      const w = measurePlotWidth();
      if (latestResults.length && Math.abs(w - lastRenderWidth) >= 12) {
        renderCharts();
      }
    });
  };
  let ro: ResizeObserver | null = null;
  if (typeof ResizeObserver !== "undefined") {
    ro = new ResizeObserver(scheduleResize);
    ro.observe(charts);
  }
  window.addEventListener("resize", scheduleResize);

  let busy = false;
  let again = false;
  const load = async (): Promise<void> => {
    const node = store.selectedNode()?.node_id;
    if (!node) {
      latestResults = [];
      replaceChildren(charts, stateBox("empty", "No node selected."));
      return;
    }
    if (busy) {
      again = true;
      return;
    }
    busy = true;
    const until = Date.now();
    const since = until - RANGES[range];
    if (!charts.childElementCount) replaceChildren(charts, stateBox("loading", "Loading trends…"));
    try {
      latestResults = await Promise.all(Object.keys(METRICS).map((m) =>
        api.get<Trend>("/api/history/trend", {
          node_id: node, metric: m, since_ms: since, until_ms: until, max_points: 400,
        })));
      renderCharts();
    } catch (e) {
      latestResults = [];
      replaceChildren(charts, stateBox("error", e instanceof ApiError ? e.message : "failed to load"));
    } finally {
      busy = false;
    }
    if (again) {
      again = false;
      await load();
    }
  };
  void load();
  const timer = setInterval(load, 10_000);
  return () => {
    clearInterval(timer);
    if (resizeRaf !== null) cancelAnimationFrame(resizeRaf);
    ro?.disconnect();
    window.removeEventListener("resize", scheduleResize);
  };
}
