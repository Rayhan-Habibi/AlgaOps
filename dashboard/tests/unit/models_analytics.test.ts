import { describe, expect, it } from "vitest";
import type { FeedbackCalibration, FleetPbrAssurance, FleetPrognostics } from "../../src/api/types";
import { renderCalibrationNodes, renderPbrAssuranceNodes, renderPrognosticsNodes } from "../../src/pages/models";
import { h } from "../../src/util/dom";

describe("models page prognostics & calibration renderers", () => {
  it("renders trust-gated prognostics with quarantined untrusted window counts", () => {
    const rep: FleetPrognostics = {
      generated_ms: 1700000000000,
      read_only: true,
      advisory_only: true,
      trust_gated: true,
      data_label: "DEMO / SYNTHETIC",
      disclaimer: "READ-ONLY INSPECTION ADVISORY",
      node_count: 1,
      nodes: [
        {
          node_id: "sim-pump-01",
          data_label: "DEMO / SYNTHETIC",
          windows_analyzed: 50,
          trusted_steady_windows: 42,
          quarantined_untrusted_windows: 8,
          advisory_status: "watch_equipment_trend",
          confidence: "moderate",
          sensor_path: { status: "healthy", health_index: 96 },
          equipment_trend: {
            status: "watch_equipment_trend",
            baseline_shifts: { vib_rms_sigma_shift: 1.95 },
            vibration_rms_g: { mean: 0.42, slope_per_hour: 0.018, pearson_r: 0.88 },
          },
          inspection_notes: ["Sustained upward STEADY vibration drift detected."],
        },
      ],
    };
    const box = h("div", {}, ...renderPrognosticsNodes(rep));
    expect(box.textContent).toContain("sim-pump-01");
    expect(box.textContent).toContain("42 (8 quarantined)");
    expect(box.textContent).toContain("96/100");
    expect(box.textContent).toContain("Sustained upward STEADY vibration drift");
  });

  it("renders technician feedback calibration summary and shadow counterfactuals", () => {
    const cal: FeedbackCalibration = {
      policy_hash: "deadbeef",
      primary_steady_method: "zscore",
      min_labelled_alerts: 5,
      data_label: "DEMO / SYNTHETIC",
      advisory_only: true,
      auto_applied: false,
      disclaimer: "READ-ONLY CALIBRATION ADVISORY",
      totals: {
        alerts_total: 7,
        reviewed_alerts: 6,
        unreviewed_alerts: 1,
        true_alarm: 3,
        false_alarm: 3,
        unsure: 0,
        empirical_precision: 0.5,
        false_discovery_rate: 0.5,
      },
      shadow_counterfactuals: {
        zscore: {
          episodes_evaluated: 6,
          true_alarms_captured: 3,
          true_alarms_total: 3,
          false_alarms_triggered: 3,
          false_alarms_avoided: 0,
          false_alarms_total: 3,
          counterfactual_precision: 0.5,
          true_alarm_retention_rate: 1.0,
        },
        mahalanobis: {
          episodes_evaluated: 6,
          true_alarms_captured: 3,
          true_alarms_total: 3,
          false_alarms_triggered: 0,
          false_alarms_avoided: 3,
          false_alarms_total: 3,
          counterfactual_precision: 1.0,
          true_alarm_retention_rate: 1.0,
        },
      },
      threshold_advisories: {
        status: "ready",
        labelled_equipment_alerts: 6,
        required_minimum: 5,
        summary: "Evaluated 6 definitive CHECK_EQUIPMENT alerts.",
        recommendations: [
          {
            type: "shadow_method_outperforms_primary",
            policy_key: "health.steady_method",
            method: "mahalanobis",
            current_value: "zscore",
            suggested_review_value: "mahalanobis",
            rationale: "Shadow Mahalanobis avoided 3 reviewed false-alarm episodes.",
          },
        ],
      },
    };
    const box = h("div", {}, ...renderCalibrationNodes(cal));
    expect(box.textContent).toContain("disabled (read-only advisory)");
    expect(box.textContent).toContain("mahalanobis");
    expect(box.textContent).toContain("Shadow Mahalanobis avoided 3 reviewed false-alarm episodes.");
    expect(box.querySelector("a[download]")?.getAttribute("href")).toBe("/api/analytics/calibration/dataset");
  });

  it("renders PBR auxiliary regimes and Ascon-anchored Carbon-MRV uptime ledger", () => {
    const pbr: FleetPbrAssurance = {
      generated_ms: 1700000000000,
      read_only: true,
      advisory_only: true,
      trust_gated: true,
      co2_savings_claimed: false,
      data_label: "DEMO / SYNTHETIC",
      disclaimer: "READ-ONLY PBR AUXILIARY & MRV ASSURANCE",
      audit_chain_anchor: { seq: 42, hash: "abcd", algorithm: "Ascon-Hash256" },
      pbr_context_enabled: true,
      node_count: 1,
      nodes: [
        {
          node_id: "blower-01",
          data_label: "DEMO / SYNTHETIC",
          windows_analyzed: 120,
          mrv_ledger: {
            monitored_window_hours: 4.0,
            active_pumping_hours: 3.6,
            trusted_active_pumping_hours: 3.6,
            standby_off_hours: 0.4,
            duty_cycle_ratio: 0.9,
            trust_verified_uptime_ratio: 1.0,
          },
          energy_assurance: {
            status: "current_only_voltage_unconfigured",
            mean_active_current_a: 1.92,
            estimated_active_kwh: null,
            co2_savings_claimed: false,
          },
          pbr_regime: {
            hypothesis: "sparger_fouling_or_headloss_watch",
            confidence: "high",
            recommended_inspection: "Inspect PBR CO2 sparger/diffuser for biofilm.",
          },
        },
      ],
    };
    const box = h("div", {}, ...renderPbrAssuranceNodes(pbr));
    expect(box.textContent).toContain("Ascon-Hash256 #42");
    expect(box.textContent).toContain("blower-01");
    expect(box.textContent).toContain("sparger fouling or headloss watch");
    expect(box.textContent).toContain("1.92 A");
  });
});
