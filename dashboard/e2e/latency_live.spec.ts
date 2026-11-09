// Real display latency: MQTT -> gateway -> SQLite -> SSE and REST -> status card (DEC-002).
// Runs only through tools/measure_dashboard_latency.py, which starts the live stack.

import { writeFileSync } from "node:fs";
import { expect, test } from "@playwright/test";

const packets = Number(process.env.ALGAOPS_LATENCY_PACKETS ?? 0);
const timeoutMs = Number(process.env.ALGAOPS_LATENCY_TIMEOUT_MS ?? 60_000);
const out = process.env.ALGAOPS_LATENCY_OUT;

type LatencyWindow = Window & { __latencySamples: number[] };

function percentile(sorted: number[], p: number): number {
  return sorted[Math.ceil(p * sorted.length) - 1];
}

test("status cards show a received packet within 2 s at p95", async ({ page }) => {
  test.skip(!packets, "run through tools/measure_dashboard_latency.py");
  test.setTimeout(timeoutMs + 60_000);

  await page.goto("/#/overview");
  await expect(page.getByTestId("node-card").first()).toBeVisible();

  await page.evaluate(() => {
    const from = Date.now();
    const seen = new Set<string>();
    const samples: number[] = [];
    (window as unknown as LatencyWindow).__latencySamples = samples;
    const scan = () => {
      for (const card of document.querySelectorAll<HTMLElement>('[data-testid="node-card"][data-received-ms]')) {
        const received = Number(card.dataset.receivedMs);
        const key = `${card.dataset.node}:${received}`;
        if (received < from || seen.has(key)) continue;
        seen.add(key);
        // After the frame in which the new value is painted.
        requestAnimationFrame(() => samples.push(Date.now() - received));
      }
    };
    new MutationObserver(scan).observe(document.getElementById("main")!, { childList: true, subtree: true });
  });

  await expect.poll(
    () => page.evaluate(() => (window as unknown as LatencyWindow).__latencySamples.length),
    { timeout: timeoutMs, intervals: [2000] },
  ).toBeGreaterThanOrEqual(packets);

  const sorted = (await page.evaluate(() => (window as unknown as LatencyWindow).__latencySamples))
    .sort((a, b) => a - b);
  const report = {
    samples: sorted.length, min_ms: sorted[0], p50_ms: percentile(sorted, 0.5),
    p95_ms: percentile(sorted, 0.95), p99_ms: percentile(sorted, 0.99), max_ms: sorted[sorted.length - 1],
  };
  if (out) writeFileSync(out, JSON.stringify(report));
  expect(report.min_ms).toBeGreaterThanOrEqual(0);
  expect(report.p95_ms).toBeLessThanOrEqual(2000);
});
