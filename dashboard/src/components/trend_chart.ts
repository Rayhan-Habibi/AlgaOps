// SVG trend chart: ColorSpace series ramp (purple -> blue -> cyan -> teal -> green),
// min-max envelope band, mean line, operating-mode bands, latest-value endpoint
// tag, and CHECK_SENSOR / CHECK_EQUIPMENT markers. All labels >= 12px.

import type { Trend } from "../api/types";
import { fmtTime } from "../util/time";
import { s } from "../util/dom";
import { modeBands } from "./mode_bands";

export interface ChartOptions {
  width?: number;
  height?: number;
  unit?: string;
  digits?: number;
  seriesClass?: "s1" | "s2" | "s3" | "s4" | "s5";
}

export function niceTicks(min: number, max: number, count = 5): number[] {
  if (!Number.isFinite(min) || !Number.isFinite(max)) return [];
  if (min === max) {
    const d = Math.abs(min) * 0.1 || 1;
    min -= d;
    max += d;
  }
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((st) => raw <= st) ?? 10 * mag;
  const start = Math.ceil(min / step) * step;
  const out: number[] = [];
  for (let v = start; v <= max + step * 1e-9; v += step) out.push(Number(v.toPrecision(12)));
  return out;
}

export function trendChart(t: Trend, opts: ChartOptions = {}): SVGSVGElement {
  const W = opts.width ?? 1200;
  const H = opts.height ?? 280;
  const digits = opts.digits ?? 3;
  const series = opts.seriesClass ?? "s1";
  const pad = { l: 68, r: 94, t: 30, b: 36 };
  const iw = Math.max(120, W - pad.l - pad.r);
  const ih = Math.max(120, H - pad.t - pad.b);
  const pts = t.points.filter((p) => p.mean !== null && p.min !== null && p.max !== null);

  const lastPt = pts.length ? pts[pts.length - 1] : null;
  const summary = lastPt
    ? `${t.metric} trend for ${t.node_id}, latest ${(lastPt.mean as number).toFixed(digits)} ${opts.unit ?? ""}`.trim()
    : `${t.metric} trend for ${t.node_id}, no data in selected range`;

  const svg = s("svg", {
    viewBox: `0 0 ${W} ${H}`,
    width: String(W),
    height: String(H),
    class: `trend ${series}`,
    role: "img",
    "aria-label": summary,
  });

  if (!pts.length) {
    svg.append(
      s("rect", { x: pad.l, y: pad.t, width: iw, height: ih, rx: 8, class: "empty-frame" }),
      s("text", { x: W / 2, y: H / 2, "text-anchor": "middle", class: "empty" },
        "no data in this time range"),
    );
    return svg;
  }

  let lo = Math.min(...pts.map((p) => p.min as number));
  let hi = Math.max(...pts.map((p) => p.max as number));
  if (lo === hi) { lo -= Math.abs(lo) * 0.05 || 0.5; hi += Math.abs(hi) * 0.05 || 0.5; }
  const span = hi - lo;
  lo -= span * 0.1;
  hi += span * 0.1;

  const x = (ms: number) => pad.l + ((ms - t.since_ms) / Math.max(1, t.until_ms - t.since_ms)) * iw;
  const y = (v: number) => pad.t + ih - ((v - lo) / (hi - lo)) * ih;

  svg.append(modeBands(t.modes, x, pad.t, ih));

  const grid = s("g", { class: "grid" });
  const yTicks = niceTicks(lo, hi, 4);
  for (const v of yTicks) {
    const yy = y(v);
    if (yy < pad.t - 2 || yy > pad.t + ih + 2) continue;
    grid.append(
      s("line", { x1: pad.l, x2: W - pad.r, y1: yy, y2: yy, class: "grid-h" }),
      s("text", { x: pad.l - 10, y: yy + 4, "text-anchor": "end", class: "axis-y" }, v.toFixed(digits)),
    );
  }
  grid.append(s("line", { x1: pad.l, x2: W - pad.r, y1: pad.t + ih, y2: pad.t + ih, class: "axis-base" }));

  const xTickCount = Math.max(3, Math.min(10, Math.floor(iw / 190)));
  for (let i = 0; i <= xTickCount; i++) {
    const ms = t.since_ms + ((t.until_ms - t.since_ms) * i) / xTickCount;
    const xx = x(ms);
    grid.append(
      s("line", { x1: xx, x2: xx, y1: pad.t + ih, y2: pad.t + ih + 4, class: "axis-tick" }),
      s("text", { x: xx, y: H - 10, "text-anchor": i === 0 ? "start" : i === xTickCount ? "end" : "middle", class: "axis-x" },
        fmtTime(ms)),
    );
  }
  svg.append(grid);

  const upper = pts.map((p) => `${x(p.t).toFixed(1)},${y(p.max as number).toFixed(1)}`);
  const lower = pts.slice().reverse().map((p) => `${x(p.t).toFixed(1)},${y(p.min as number).toFixed(1)}`);
  svg.append(s("polygon", { points: [...upper, ...lower].join(" "), class: "band" }));

  const d = pts.map((p, i) => `${i ? "L" : "M"}${x(p.t).toFixed(1)},${y(p.mean as number).toFixed(1)}`).join("");
  svg.append(s("path", { d, class: "line" }));

  if (lastPt) {
    const lx = x(lastPt.t);
    const ly = y(lastPt.mean as number);
    const valText = `${(lastPt.mean as number).toFixed(digits)}${opts.unit && opts.unit !== "score" ? ` ${opts.unit}` : ""}`;
    svg.append(
      s("circle", { cx: lx, cy: ly, r: 6, class: "last-halo" }),
      s("circle", { cx: lx, cy: ly, r: 3.5, class: "last-dot" }),
      s("text", { x: Math.min(W - 4, lx + 10), y: Math.max(pad.t + 12, Math.min(pad.t + ih - 4, ly + 4)),
                  "text-anchor": "start", class: "last-label" }, valText),
    );
  }

  const marks = s("g", { class: "markers" });
  for (const m of t.markers) {
    const r = s("rect", {
      x: x(m.since) - 1,
      y: pad.t - 16,
      width: Math.max(4, x(m.until) - x(m.since) + 2),
      height: 8,
      rx: 4,
      class: m.outcome === "CHECK_SENSOR" ? "mk-sensor" : "mk-equip",
    });
    r.append(s("title", {}, `${m.outcome} ${fmtTime(m.since)}–${fmtTime(m.until)}`));
    marks.append(r);
  }
  svg.append(marks);

  if (opts.unit) {
    svg.append(s("text", { x: pad.l - 10, y: 16, "text-anchor": "end", class: "unit" }, opts.unit));
  }
  return svg;
}
