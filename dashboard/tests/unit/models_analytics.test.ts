import { describe, expect, it } from "vitest";
import type { FeedbackCalibration, FleetPrognostics } from "../../src/api/types";
import { renderCalibrationNodes, renderPrognosticsNodes } from "../../src/pages/models";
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
});
