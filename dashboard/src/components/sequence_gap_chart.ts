// Recent windows as a structured matrix of cells (one per received window) with
// gaps rendered explicitly, plus a concise summary strip for non-hover readers.

import { h, s } from "../util/dom";

export interface SeqItem { seq: number; boot_id: number; received_ms: number; flags: number; is_trusted: number }

const STALE = (1 << 10) | (1 << 11);

function cls(it: SeqItem): string {
  if (it.flags & (1 << 1)) return "dup";
  if (it.flags & (1 << 2)) return "ooo";
  if (it.flags & STALE) return "late";
  return it.is_trusted ? "valid" : "invalid";
}

export function sequenceGapChart(items: SeqItem[], maxCells = 240): HTMLElement {
  if (!items.length) return h("p", { class: "muted" }, "no windows in range");
  const recent = items.slice(-maxCells);
  const cells: { kind: string; label: string }[] = [];
  let lostCount = 0;
  let rebootCount = 0;

  for (let i = 0; i < recent.length; i++) {
    const it = recent[i];
    const prev = recent[i - 1];
    if (prev && prev.boot_id === it.boot_id && it.seq > prev.seq + 1) {
      const gap = it.seq - prev.seq - 1;
      lostCount += gap;
      for (let k = 0; k < Math.min(gap, 20); k++) {
        cells.push({ kind: "lost", label: `lost seq ${prev.seq + 1 + k}` });
      }
      if (gap > 20) cells.push({ kind: "lost", label: `… ${gap - 20} more lost` });
    }
    if (prev && prev.boot_id !== it.boot_id) {
      rebootCount++;
      cells.push({ kind: "reboot", label: "node reboot" });
    }
    cells.push({ kind: cls(it), label: `seq ${it.seq} (${cls(it)})` });
  }

  const size = 9;
  const gapPx = 2.5;
  const perRow = 48;
  const rows = Math.ceil(cells.length / perRow);
  const svg = s("svg", {
    viewBox: `0 0 ${perRow * (size + gapPx)} ${rows * (size + gapPx)}`,
    class: "seqchart",
    role: "img",
    "aria-label": `${recent.length} recent windows, ${lostCount} lost sequence gaps, ${rebootCount} reboots`,
  });
  cells.forEach((c, i) => {
    const r = s("rect", {
      x: (i % perRow) * (size + gapPx),
      y: Math.floor(i / perRow) * (size + gapPx),
      width: size,
      height: size,
      rx: 2,
      class: `sq ${c.kind}`,
    });
    r.append(s("title", {}, c.label));
    svg.append(r);
  });

  return h("div", { class: "seqwrap" },
    h("div", { class: "seq-meta muted small" },
      `Showing ${recent.length} windows · ${lostCount} lost sequence gaps · ${rebootCount} reboots`),
    svg);
}
