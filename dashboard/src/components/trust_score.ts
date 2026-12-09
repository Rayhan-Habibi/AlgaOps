// Enlarged TrustScore radial gauge (58px) and unified Gate status chip using Tabler Icons.

import { INFORMATIONAL_FLAGS, flagText } from "../util/format";
import { h, s } from "../util/dom";
import { tablerIcon } from "./icon";

export function trustGauge(score: number | null | undefined, trusted: boolean | undefined): SVGElement {
  const v = Math.max(0, Math.min(100, score ?? 0));
  const r = 24;
  const c = 2 * Math.PI * r;
  const svg = s("svg", {
    viewBox: "0 0 60 60",
    class: "gauge",
    role: "img",
    "aria-label": `TrustScore ${v} of 100`,
  });
  svg.append(
    s("circle", { cx: 30, cy: 30, r, class: "gauge-bg" }),
    s("circle", {
      cx: 30,
      cy: 30,
      r,
      class: `gauge-fg ${trusted ? "ok" : "bad"}`,
      "stroke-dasharray": `${(c * v) / 100} ${c}`,
      transform: "rotate(-90 30 30)",
    }),
    s("text", { x: 30, y: 35, "text-anchor": "middle", class: "gauge-text" }, String(v)),
  );
  return svg;
}

export function flagChips(flags: string[]): HTMLElement {
  if (!flags.length) {
    return h("span", { class: "chip ok" }, tablerIcon("circle-check", 16), h("span", {}, "Gate open"));
  }
  return h("span", { class: "chips" }, ...flags.map((f) =>
    h("span", { class: `chip ${INFORMATIONAL_FLAGS.has(f) ? "info" : "block"}`, title: flagText(f) },
      tablerIcon(INFORMATIONAL_FLAGS.has(f) ? "clock" : "lock", 16),
      h("span", {}, f))));
}

export function trustBlock(score: number | undefined, trusted: boolean | undefined,
                           flags: string[]): HTMLElement {
  const blocking = flags.filter((f) => !INFORMATIONAL_FLAGS.has(f));
  const infoOnly = flags.filter((f) => INFORMATIONAL_FLAGS.has(f));
  let gateEl: HTMLElement;

  if (!trusted) {
    const primaryFlag = blocking[0] ?? flags[0];
    const label = primaryFlag ? `Gate locked · ${primaryFlag}` : "Gate locked";
    const extraCount = flags.length > 1 ? ` (+${flags.length - 1})` : "";
    gateEl = h("span", { class: "chip block", title: primaryFlag ? flagText(primaryFlag) : "Data NOT trusted" },
      tablerIcon("lock", 16),
      h("span", {}, `${label}${extraCount}`));
  } else if (infoOnly.length) {
    gateEl = h("span", { class: "chips" },
      h("span", { class: "chip ok" }, tablerIcon("circle-check", 16), h("span", {}, "Gate open")),
      ...infoOnly.map((f) =>
        h("span", { class: "chip info", title: flagText(f) }, tablerIcon("clock", 16), h("span", {}, f))));
  } else {
    gateEl = h("span", { class: "chip ok" }, tablerIcon("circle-check", 16), h("span", {}, "Gate open · Trusted"));
  }

  return h("div", { class: "trust" },
    trustGauge(score, trusted),
    h("div", { class: "trust-meta" },
      h("span", { class: "trust-lbl" }, "TrustScore"),
      gateEl));
}
