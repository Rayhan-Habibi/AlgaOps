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

  it("renders the 3-stage operating mode track and latches equipment faults only while trusted", () => {
    const latchedEquip = {
      outcome: "CHECK_EQUIPMENT", received_ms: 1000, decided_ms: 1000, seq: 42,
      features: { vib_rms_g: 1.2 }, mode: "STEADY", reason: "fault",
      trust: { score: 100, trusted: true, flags: [] },
      fault_hypotheses: [{
        code: "CAVITATION_AIRLOCK", component: "HYDRAULIC", confidence: 0.95,
        evidence: { kurtosis: 12.4 }, action: "Inspect suction strainer.",
      }],
    };
    const startupLatest = {
      outcome: "NORMAL", received_ms: 2000, time_in_mode_ms: 8000,
      features: { vib_rms_g: 0.18 }, mode: "STARTUP", reason: "ok",
      trust: { score: 100, trusted: true, flags: [] },
    };
    const card = statusCard({ ...node, latest: startupLatest } as unknown as NodeSummary, undefined, {
      latchedEquip: latchedEquip as never,
    });
    const track = card.querySelector('[data-testid="operating-mode-track"]');
    expect(track?.textContent).toContain("Warm-up 8.0s / 20s");
    expect(card.querySelector('[data-testid="fault-hypotheses"]')?.textContent)
      .toContain("Suction Line & Impeller Chamber");

    // PROP-002: latched equipment hypotheses MUST hide if current telemetry becomes untrusted
    const untrustedLatest = {
      outcome: "CHECK_SENSOR", received_ms: 3000, time_in_mode_ms: 0,
      features: {}, mode: "UNKNOWN", reason: "untrusted",
      trust: { score: 20, trusted: false, flags: ["VIB_STUCK"] },
    };
    const untrustedCard = statusCard({ ...node, latest: untrustedLatest } as unknown as NodeSummary, undefined, {
      latchedEquip: latchedEquip as never,
    });
    expect(untrustedCard.querySelector('[data-testid="fault-hypotheses"]')).toBeNull();
  });
});
