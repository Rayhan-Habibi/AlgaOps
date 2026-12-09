// Method comparison table (labelled synthetic evaluation) with zero-based
// horizontal SVG micro-bars beside each percentage for fast human scanning.

import type { ConfusionDict } from "../api/types";
import { fmtPercent } from "../util/format";
import { h, s } from "../util/dom";

function ratioBar(ratio: number | null | undefined, cls: string): HTMLElement {
  const pct = ratio !== null && ratio !== undefined && Number.isFinite(ratio)
    ? Math.max(0, Math.min(1, ratio))
    : null;
  const svg = s("svg", { viewBox: "0 0 64 8", class: "micro-bar", "aria-hidden": "true" });
  svg.append(s("rect", { x: 0, y: 1, width: 64, height: 6, rx: 2, class: "micro-track" }));
  if (pct !== null && pct > 0) {
    svg.append(s("rect", { x: 0, y: 1, width: Math.max(2, pct * 64), height: 6, rx: 2, class: `micro-fill ${cls}` }));
  }
  return h("span", { class: "metric-bar-cell" },
    h("span", { class: "num" }, fmtPercent(ratio, cls === "fpr" ? 2 : 1)),
    svg);
}

export function confusionRow(label: string, c: ConfusionDict): HTMLTableRowElement {
  return h("tr", {},
    h("th", { scope: "row" }, label),
    h("td", { class: "num-col" }, ratioBar(c.precision, "prec")),
    h("td", { class: "num-col" }, ratioBar(c.recall, "rec")),
    h("td", { class: "num-col" }, ratioBar(c.fpr, "fpr")),
    h("td", { class: "num-col" }, fmtPercent(c.f1, 1)),
    h("td", { class: "num-col mono" }, `${c.tp} / ${c.fp} / ${c.tn} / ${c.fn}`));
}

export function methodComparisonTable(rows: Record<string, ConfusionDict>, caption: string): HTMLElement {
  return h("div", { class: "table-wrap" },
    h("table", { class: "data", "data-testid": "method-table" },
      h("caption", {}, caption),
      h("thead", {}, h("tr", {},
        h("th", {}, "Method"),
        h("th", { class: "num-col" }, "Precision"),
        h("th", { class: "num-col" }, "Recall"),
        h("th", { class: "num-col" }, "False-positive rate"),
        h("th", { class: "num-col" }, "F1"),
        h("th", { class: "num-col" }, "TP / FP / TN / FN"))),
      h("tbody", {}, ...Object.entries(rows).map(([m, c]) => confusionRow(m, c)))));
}
