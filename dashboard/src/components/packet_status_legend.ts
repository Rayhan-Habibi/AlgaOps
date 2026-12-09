// Packet status classes with a zero-based proportional stacked distribution bar
// above the itemized count list (strict CSP compliant, SVG attributes only).

import type { PacketCounts } from "../api/types";
import { h, s } from "../util/dom";

const ROWS: { key: keyof PacketCounts; label: string; cls: string; hint: string }[] = [
  { key: "valid", label: "valid", cls: "valid", hint: "trusted windows" },
  { key: "late_stale", label: "late / stale", cls: "late", hint: "delivered after the staleness limit" },
  { key: "duplicate", label: "duplicate", cls: "dup", hint: "same sequence id, different content" },
  { key: "out_of_order", label: "out of order", cls: "ooo", hint: "older sequence id or superseded session" },
  { key: "invalid", label: "invalid content", cls: "invalid", hint: "range, stuck, self-test, fault flags…" },
  { key: "lost", label: "lost · logged, never valid", cls: "lost", hint: "sequence gaps" },
  { key: "malformed", label: "malformed", cls: "invalid", hint: "rejected before decoding" },
  { key: "duplicate_delivery", label: "MQTT redelivery (dropped)", cls: "muted", hint: "exact retries, idempotent" },
];

export function packetStatusLegend(c: PacketCounts | null | undefined): HTMLElement {
  const total = c ? ROWS.reduce((acc, r) => acc + Math.max(0, Number(c[r.key] ?? 0)), 0) : 0;
  const barW = 400;
  const bar = s("svg", {
    viewBox: `0 0 ${barW} 12`,
    preserveAspectRatio: "none",
    class: "pkt-bar",
    role: "img",
    "aria-label": total > 0 ? `Packet breakdown across ${total} windows` : "No packets recorded",
  });
  bar.append(s("rect", { x: 0, y: 0, width: barW, height: 12, rx: 3, class: "pkt-bar-bg" }));
  if (c && total > 0) {
    let cursor = 0;
    for (const r of ROWS) {
      const val = Math.max(0, Number(c[r.key] ?? 0));
      if (!val) continue;
      const w = Math.max(2, (val / total) * barW);
      const seg = s("rect", {
        x: cursor,
        y: 0,
        width: Math.min(w, barW - cursor),
        height: 12,
        class: `sq ${r.cls}`,
      });
      seg.append(s("title", {}, `${r.label}: ${val} (${((val / total) * 100).toFixed(1)}%)`));
      bar.append(seg);
      cursor += w;
      if (cursor >= barW) break;
    }
  }

  return h("div", { class: "pkt-panel" },
    bar,
    h("ul", { class: "packet-legend", "data-testid": "packet-legend" }, ...ROWS.map((r) => {
      const val = c ? Number(c[r.key] ?? 0) : null;
      const pct = val !== null && total > 0 ? `${((val / total) * 100).toFixed(0)}%` : "—";
      return h("li", { title: r.hint },
        h("span", { class: `sw ${r.cls}` }),
        h("span", { class: "pkt-lbl" }, r.label),
        h("span", { class: "pkt-pct muted small" }, pct),
        h("strong", { class: "pkt-num" }, val !== null ? String(val) : "—"));
    })));
}
