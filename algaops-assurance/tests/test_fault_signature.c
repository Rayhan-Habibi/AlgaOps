/*
 * test_fault_signature.c — unit tests for deterministic physics-based
 * fault-signature hypotheses (9 positive + 9 negative + tie-break + spec baseline).
 */

#include "test_harness.h"
#include "../include/fault_signature.h"
#include "../include/algaops_engine.h"

#include <math.h>
#include <string.h>

static AlgaWindow base_window(void)
{
    AlgaWindow w;
    memset(&w, 0, sizeof(w));
    w.boot_id = 1u;
    w.sequence_id = 1u;
    w.timestamp_ms = 1700000000000ull;
    w.received_ms = w.timestamp_ms + 100ull;
    w.samples_expected = 1024u;
    w.samples_valid = 1024u;
    w.vibration_rms_g = 0.42;
    w.temperature_c = 32.0;
    w.current_a = 1.80;
    w.presence = ALGA_HAS_CURRENT | ALGA_HAS_SPECTRAL;
    w.spec.f1_hz = 48.3;
    w.spec.a1x_g[0] = 0.06;  /* axial X */
    w.spec.a1x_g[1] = 0.14;  /* radial Y */
    w.spec.a1x_g[2] = 0.14;  /* radial Z */
    w.spec.a2x_g[0] = 0.02;
    w.spec.a2x_g[1] = 0.03;
    w.spec.a2x_g[2] = 0.03;
    w.spec.a3x_g = 0.02;
    w.spec.aharm_g = 0.02;
    w.spec.asub_g = 0.01;
    w.spec.a2lf_g = 0.02;
    w.spec.abpf_g = (double)NAN;
    w.spec.hf_g = 0.04;
    w.spec.nonsync_ratio = 0.15;
    w.spec.kurtosis = 3.0;
    w.spec.crest = 3.1;
    w.spec.flags = ALGA_SPEC_F1_VALID;
    return w;
}

static AlgaBaseline make_steady_bl(void)
{
    AlgaBaseline bl;
    memset(&bl, 0, sizeof(bl));
    bl.id = 1u;
    bl.mode = ALGA_MODE_STEADY;
    bl.n = 60u;
    bl.valid = 1;
    bl.feature_mask = ALGA_DEFAULT_FEATURE_MASK;
    bl.mean[ALGA_F_VIB_RMS] = 0.42; bl.std[ALGA_F_VIB_RMS] = 0.03;
    bl.mean[ALGA_F_TEMP]    = 32.0; bl.std[ALGA_F_TEMP]    = 0.8;
    bl.mean[ALGA_F_CURRENT] = 1.80; bl.std[ALGA_F_CURRENT] = 0.06;
    return bl;
}

static AlgaSpecBaseline make_spec_bl(void)
{
    AlgaSpecBaseline sb;
    memset(&sb, 0, sizeof(sb));
    sb.n = 60u;
    sb.valid = 1;
    sb.feature_mask = (1u << ALGA_SPEC_BASE_N) - 1u;
    sb.mean[ALGA_SB_V1]       = 0.20; sb.std[ALGA_SB_V1]       = 0.02;
    sb.mean[ALGA_SB_V2]       = 0.05; sb.std[ALGA_SB_V2]       = 0.01;
    sb.mean[ALGA_SB_A2LF]     = 0.02; sb.std[ALGA_SB_A2LF]     = 0.005;
    sb.mean[ALGA_SB_ABPF]     = 0.03; sb.std[ALGA_SB_ABPF]     = 0.005;
    sb.mean[ALGA_SB_HF]       = 0.04; sb.std[ALGA_SB_HF]       = 0.008;
    sb.mean[ALGA_SB_KURTOSIS] = 3.00; sb.std[ALGA_SB_KURTOSIS] = 0.25;
    sb.mean[ALGA_SB_NONSYNC]  = 0.15; sb.std[ALGA_SB_NONSYNC]  = 0.03;
    return sb;
}

static int find_hyp(const AlgaFaultHypothesis *h, int32_t n, int code)
{
    for (int32_t i = 0; i < n; i++) {
        if (h[i].code == code) return (int)i;
    }
    return -1;
}

static void run_eval(const AlgaWindow *w, AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES],
                     int32_t *n, int32_t *st)
{
    AlgaSpectralConfig scfg = alga_spectral_default_config();
    scfg.enabled = true;
    scfg.axial_axis = 0;
    FaultConfig fcfg = fault_signature_default_config();
    fcfg.enabled = true;
    HealthMethodsConfig hcfg = health_methods_default_config();
    AlgaBaseline bl = make_steady_bl();
    AlgaSpecBaseline sb = make_spec_bl();
    fault_signature_evaluate(w, 1, ALGA_MODE_STEADY, &scfg, &fcfg, &hcfg, &bl, &sb, h, n, st);
}

static int test_normal_produces_no_hypotheses(void)
{
    AlgaWindow w = base_window();
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(st == ALGA_HYP_OK, "status OK");
    ASSERT(n == 0, "healthy STEADY window produces 0 hypotheses");
    return 0;
}

static int test_unbalance_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.vibration_rms_g = 0.85;
    w.spec.a1x_g[0] = 0.10;
    w.spec.a1x_g[1] = 0.56;
    w.spec.a1x_g[2] = 0.56;
    w.spec.a2x_g[1] = 0.06;
    w.spec.a2x_g[2] = 0.06;
    w.spec.kurtosis = 2.0;
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_UNBALANCE, "UNBALANCE top hypothesis");
    ASSERT(h[0].component == ALGA_COMP_ROTOR_IMPELLER, "component ROTOR_IMPELLER");
    ASSERT(h[0].confidence > 0.70, "high unbalance confidence");

    /* Negative: high 2x suppresses unbalance */
    w.spec.a2x_g[1] = 0.50; w.spec.a2x_g[2] = 0.50;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_UNBALANCE) < 0, "high 2x rejects UNBALANCE");
    return 0;
}

static int test_misalignment_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.vibration_rms_g = 0.90;
    w.spec.a1x_g[0] = 0.36; w.spec.a1x_g[1] = 0.20; w.spec.a1x_g[2] = 0.20;
    w.spec.a2x_g[0] = 0.50; w.spec.a2x_g[1] = 0.30; w.spec.a2x_g[2] = 0.30;
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_MISALIGNMENT, "MISALIGNMENT top hypothesis");
    ASSERT(h[0].component == ALGA_COMP_COUPLING, "component COUPLING");

    /* Negative: low 2x and low axial/radial */
    AlgaWindow wn = base_window();
    run_eval(&wn, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_MISALIGNMENT) < 0, "normal rejects MISALIGNMENT");
    return 0;
}

static int test_looseness_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.vibration_rms_g = 0.80;
    w.spec.a3x_g = 0.22;
    w.spec.aharm_g = 0.28;
    w.spec.asub_g = 0.08;
    w.spec.crest = 5.8;
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_LOOSENESS, "LOOSENESS top hypothesis");
    ASSERT(h[0].component == ALGA_COMP_MOUNTING, "component MOUNTING");

    w.spec.a3x_g = 0.01; w.spec.aharm_g = 0.01; w.spec.asub_g = 0.005; w.spec.crest = 2.8;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_LOOSENESS) < 0, "clean spectrum rejects LOOSENESS");
    return 0;
}

static int test_cavitation_and_bearing_tiebreak(void)
{
    AlgaWindow w = base_window();
    w.vibration_rms_g = 0.78;
    w.current_a = 1.56; /* current_z = -4.0 */
    w.spec.nonsync_ratio = 0.65;
    w.spec.kurtosis = 6.2;
    w.spec.crest = 6.1;
    w.spec.hf_g = 0.18; /* 4.5x baseline */
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_CAVITATION_AIRLOCK, "CAVITATION_AIRLOCK top");
    int bidx = find_hyp(h, n, ALGA_FAULT_BEARING_SUSPECT);
    ASSERT(bidx < 0 || h[bidx].confidence <= 0.25 + 1e-9,
           "tie-break suppresses BEARING_SUSPECT when current drops");

    /* Bearing suspect alone (no current drop, low nonsync? no: normal current + high HF + kurtosis) */
    AlgaWindow wb = base_window();
    wb.current_a = 1.80;
    wb.spec.hf_g = 0.20;          /* 5x baseline */
    wb.spec.kurtosis = 6.5;
    wb.spec.nonsync_ratio = 0.30; /* below cavitation threshold 0.35 */
    wb.spec.crest = 4.0;
    run_eval(&wb, h, &n, &st);
    int b2 = find_hyp(h, n, ALGA_FAULT_BEARING_SUSPECT);
    ASSERT(b2 >= 0, "BEARING_SUSPECT detected when HF & kurtosis spike");
    ASSERT(h[b2].confidence <= 0.50 + 1e-9, "BEARING_SUSPECT capped <= 0.50");
    return 0;
}

static int test_impeller_bpf_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.spec.abpf_g = 0.15; /* 5x baseline, 0.75x V1 */
    w.spec.flags |= ALGA_SPEC_BPF_VALID;
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_IMPELLER_BPF) >= 0, "IMPELLER_BPF detected");

    /* Negative: BPF flag clear */
    w.spec.flags &= ~ALGA_SPEC_BPF_VALID;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_IMPELLER_BPF) < 0, "BPF invalid rejects IMPELLER_BPF");
    return 0;
}

static int test_electrical_2lf_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.spec.a2lf_g = 0.22; /* >1.0x V1 and 11x baseline */
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_ELECTRICAL_2LF) >= 0, "ELECTRICAL_2LF detected");

    /* Negative: ambiguous 2x/2LF flag disables ELECTRICAL_2LF */
    w.spec.flags |= ALGA_SPEC_2X_LF_AMBIGUOUS;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_ELECTRICAL_2LF) < 0,
           "SPEC_2X_LF_AMBIGUOUS suppresses ELECTRICAL_2LF");
    return 0;
}

static int test_hydraulic_overload_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.current_a = 2.05;     /* z = +4.17 */
    w.vibration_rms_g = 0.43; /* z = +0.33 (normal vib) */
    w.temperature_c = 36.0; /* +4 C */
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_HYDRAULIC_OVERLOAD, "HYDRAULIC_OVERLOAD top");

    /* Negative: current normal */
    w.current_a = 1.80;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_HYDRAULIC_OVERLOAD) < 0, "normal current rejects overload");
    return 0;
}

static int test_cooling_thermal_pos_neg(void)
{
    AlgaWindow w = base_window();
    w.temperature_c = 61.5; /* > fixed_temp_max 60 */
    w.vibration_rms_g = 0.42;
    w.current_a = 1.80;
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 0, st = 0;
    run_eval(&w, h, &n, &st);
    ASSERT(n >= 1 && h[0].code == ALGA_FAULT_COOLING_THERMAL, "COOLING_THERMAL top");

    /* Negative: temperature nominal */
    w.temperature_c = 34.0;
    run_eval(&w, h, &n, &st);
    ASSERT(find_hyp(h, n, ALGA_FAULT_COOLING_THERMAL) < 0, "normal temp rejects COOLING_THERMAL");
    return 0;
}

static int test_spec_baseline_welford_accuracy(void)
{
    const double v1s[5] = { 0.18, 0.20, 0.22, 0.19, 0.21 };
    const double hfs[5] = { 0.03, 0.04, 0.05, 0.04, 0.04 };
    AlgaSpecBaselineBuilder b;
    alga_spec_baseline_builder_init(&b);
    for (int i = 0; i < 5; i++) {
        AlgaSpectral s;
        memset(&s, 0, sizeof(s));
        s.f1_hz = 48.3;
        s.a1x_g[1] = v1s[i];
        s.a2x_g[1] = 0.04;
        s.a2lf_g = 0.02;
        s.abpf_g = (double)NAN;
        s.hf_g = hfs[i];
        s.kurtosis = 3.0;
        s.nonsync_ratio = 0.15;
        s.flags = ALGA_SPEC_F1_VALID;
        ASSERT(alga_spec_baseline_builder_add(&b, &s) == ALGAOPS_OK, "add");
    }
    AlgaSpecBaseline out;
    ASSERT(alga_spec_baseline_builder_finish(&b, 5u, &out) == ALGAOPS_OK, "finish");
    ASSERT(out.valid == 1 && out.n == 5u, "valid n=5");
    ASSERT((out.feature_mask & ALGA_SBMASK(ALGA_SB_ABPF)) == 0u, "missing abpf excluded");
    ASSERT_NEAR(out.mean[ALGA_SB_V1], 0.20, 1e-12, "V1 mean exact");
    ASSERT_NEAR(out.std[ALGA_SB_V1], sqrt(0.0002), 1e-12, "V1 std exact");
    ASSERT_NEAR(out.mean[ALGA_SB_HF], 0.04, 1e-12, "HF mean exact");
    ASSERT(alga_spec_baseline_validate(&out) == ALGAOPS_OK, "validate");
    return 0;
}

static int test_trust_gate_blocks_hypotheses(void)
{
    AlgaWindow w = base_window();
    w.vibration_rms_g = 0.90;
    w.spec.a1x_g[1] = 0.62;
    w.spec.a1x_g[2] = 0.62;
    AlgaSpectralConfig scfg = alga_spectral_default_config();
    scfg.enabled = true;
    FaultConfig fcfg = fault_signature_default_config();
    fcfg.enabled = true;
    HealthMethodsConfig hcfg = health_methods_default_config();
    AlgaBaseline bl = make_steady_bl();
    AlgaSpecBaseline sb = make_spec_bl();
    AlgaFaultHypothesis h[ALGA_MAX_HYPOTHESES];
    int32_t n = 99, st = -1;
    fault_signature_evaluate(&w, 0 /* untrusted */, ALGA_MODE_STEADY,
                             &scfg, &fcfg, &hcfg, &bl, &sb, h, &n, &st);
    ASSERT(st == ALGA_HYP_SKIPPED && n == 0, "untrusted window MUST produce SKIPPED & 0 hyp");
    return 0;
}

int main(void)
{
    printf("=== Fault-Signature Hypothesis Tests ===\n");
    RUN_TEST(test_normal_produces_no_hypotheses);
    RUN_TEST(test_unbalance_pos_neg);
    RUN_TEST(test_misalignment_pos_neg);
    RUN_TEST(test_looseness_pos_neg);
    RUN_TEST(test_cavitation_and_bearing_tiebreak);
    RUN_TEST(test_impeller_bpf_pos_neg);
    RUN_TEST(test_electrical_2lf_pos_neg);
    RUN_TEST(test_hydraulic_overload_pos_neg);
    RUN_TEST(test_cooling_thermal_pos_neg);
    RUN_TEST(test_spec_baseline_welford_accuracy);
    RUN_TEST(test_trust_gate_blocks_hypotheses);
    TEST_SUMMARY();
    return TEST_EXIT_CODE();
}
