import { describe, expect, it } from "vitest";
import type { NodeSummary } from "../../src/api/types";
import { statusCard } from "../../src/components/status_card";

const node = {
  node_id: "n1", data_source: "simulator", liveness: "live", connection: "online",
  last_seen_ms: Date.now(), completeness_10min: 1, open_alert: null,
} as unknown as NodeSummary;

describe("status card latency attribute", () => {
  it("carries the receive time of the decision it shows", () => {
    const latest = { outcome: "NORMAL", received_ms: 1234, features: {}, mode: "STEADY", reason: "ok",
                     trust: { score: 100, trusted: true, flags: [] } };
    const card = statusCard({ ...node, latest } as unknown as NodeSummary);
    expect(card.getAttribute("data-received-ms")).toBe("1234");
  });

  it("has no receive time before the first decision", () => {
    const card = statusCard({ ...node, latest: null });
    expect(card.hasAttribute("data-received-ms")).toBe(false);
  });
});
