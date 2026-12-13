import { describe, expect, it } from "vitest";
import type { Decision } from "../../src/api/types";
import { faultHypothesesCard } from "../../src/components/fault_hypotheses_card";

function baseDecision(over: Partial<Decision> = {}): Decision {
  return {
    schema: "algaops.diagnostic_event.v1",
    kind: "window",
    node_id: "sim-pump-01",
    data_source: "simulator",
    boot_id: 1,
    seq: 99,
    timestamp_ms: 1793000000000,
    received_ms: 1793000000050,
    decided_ms: 1793000000060,
    trust: {
      score: 100,
      trusted: true,
      flag_bits: 0,
      flags: [],
      blocking: false,
      explanation: "ok",
    },
    outcome: "CHECK_EQUIPMENT",
    mode: "STEADY",
    mode_changed: false,
    time_in_mode_ms: 60000,
    method: "zscore",
    baseline_id: 1,
    features: { vib_rms_g: 0.72, temp_c: 31.2, current_a: 1.84 },
    methods: {},
    hyp_status: "OK",
    fault_hypotheses: [
      {
        code: "UNBALANCE",
        component: "ROTOR_IMPELLER",
        confidence: 0.87,
        evidence: { ratio_1x_overall: 0.82, ratio_2x_1x: 0.08 },
        action: "Inspect impeller for biofouling, deposit buildup, or mass imbalance.",
      },
      {
        code: "BEARING_SUSPECT",
        component: "BEARING",
        confidence: 0.45,
        evidence: { hf_baseline_ratio: 2.9, kurtosis: 5.4 },
        action: "Inspect motor/pump bearings; verify with high-frequency vibration instrument.",
      },
    ],
    alert: { event: "OPENED", kind: "CHECK_EQUIPMENT", prev_kind: null, consecutive: 3 },
    stream: { missing_count: 0, completeness: 1.0 },
    reason: "CHECK_EQUIPMENT (STEADY, zscore)",
    policy_hash: "abc123",
    engine_version: "2.1.0",
    window_digest: "deadbeef",
    ...over,
  };
}

describe("faultHypothesesCard", () => {
  it("never renders hypotheses on untrusted data (PROP-002)", () => {
    const d = baseDecision({
      trust: {
        score: 0,
        trusted: false,
        flag_bits: 1,
        flags: ["SELF_TEST_FAIL"],
        blocking: true,
        explanation: "self test failed",
      },
    });
    expect(faultHypothesesCard(d)).toBeNull();
  });

  it("renders ranked hypotheses, evidence chips, and PROP-009 disclaimer", () => {
    const el = faultHypothesesCard(baseDecision());
    expect(el).not.toBeNull();
    const txt = el!.textContent ?? "";
    expect(txt).toContain("Rotor / impeller unbalance");
    expect(txt).toContain("Pump Impeller / Blower Rotor");
    expect(txt).toContain("ROTOR_IMPELLER");
    expect(txt).toContain("87%");
    expect(txt).toContain("ratio_1x_overall=0.82");
    expect(txt).toContain("not a certified ISO");
    expect(txt).toContain("capped ≤50%");
    expect(el!.querySelector("[style]")).toBeNull();
  });
});
