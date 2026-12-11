/*
 * fault_signature.c — deterministic physics-based fault-signature hypotheses.
 *
 * Single decision authority in C11: evaluates 9 preliminary vibration &
 * electrical/thermal fault hypotheses ONLY on trusted STEADY windows.
 */

#include "../include/fault_signature.h"

#include <math.h>
#include <string.h>

static double clamp01(double x)
{
    if (!isfinite(x) || x <= 0.0) return 0.0;
    if (x >= 1.0) return 1.0;
    return x;
}

/* Linear ramp from 0 at lo to 1 at hi (requires hi > lo). */
static double ramp_up(double v, double lo, double hi)
{
    if (!isfinite(v) || !(hi > lo)) return 0.0;
    return clamp01((v - lo) / (hi - lo));
}

/* Reverse ramp: 0 at hi, 1 at lo (for "must be small" conditions; hi > lo). */
static double ramp_down(double v, double hi, double lo)
{
    if (!isfinite(v) || !(hi > lo)) return 0.0;
    return clamp01((hi - v) / (hi - lo));
}

static double combine_conf(const double *req, int n_req,
                           const double *sup, int n_sup)
{
    if (n_req <= 0) return 0.0;
    double r_min = req[0];
    for (int i = 1; i < n_req; i++) {
        if (req[i] < r_min) r_min = req[i];
    }
    if (r_min <= 0.0) return 0.0;
    if (n_sup <= 0) return clamp01(r_min);
    double sum = 0.0;
    for (int i = 0; i < n_sup; i++) sum += sup[i];
    double s_mean = sum / (double)n_sup;
    return clamp01(r_min * (0.5 + 0.5 * s_mean));
}

static void add_ev(AlgaFaultHypothesis *h, int32_t id, double val)
{
    if (h->n_evidence >= ALGA_MAX_EVIDENCE || !isfinite(val)) return;
    h->evidence_id[h->n_evidence] = id;
    h->evidence_val[h->n_evidence] = val;
    h->n_evidence++;
}

static double vec3_rms(const double a[3])
{
    return sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]);
}

static double radial_rms(const double a[3], int axial_axis)
{
    double s = 0.0;
    for (int i = 0; i < 3; i++) {
        if (i != axial_axis) s += a[i] * a[i];
    }
    return sqrt(s);
}

static bool spec_bl_has(const AlgaSpecBaseline *sb, int idx, double *out_mean)
{
    if (!sb || !sb->valid) return false;
    if (!(sb->feature_mask & ALGA_SBMASK(idx))) return false;
    if (!isfinite(sb->mean[idx]) || !(sb->mean[idx] > 1e-9)) return false;
    *out_mean = sb->mean[idx];
    return true;
}

static bool signed_z(const AlgaBaseline *bl, const HealthMethodsConfig *hcfg,
                     int feat_idx, double val, double *out_z)
{
    if (!bl || !bl->valid || !isfinite(val)) return false;
    if (!(bl->feature_mask & ALGA_FMASK(feat_idx))) return false;
    double fl = (hcfg && hcfg->std_floor[feat_idx] > 0.0) ? hcfg->std_floor[feat_idx] : 1e-6;
    double sd = bl->std[feat_idx] > fl ? bl->std[feat_idx] : fl;
    *out_z = (val - bl->mean[feat_idx]) / sd;
    return isfinite(*out_z);
}

void fault_signature_evaluate(const AlgaWindow *w,
                              int is_trusted,
                              int mode,
                              const AlgaSpectralConfig *scfg,
                              const FaultConfig *fcfg,
                              const HealthMethodsConfig *hcfg,
                              const AlgaBaseline *steady_bl,
                              const AlgaSpecBaseline *spec_bl,
                              AlgaFaultHypothesis out_hyp[ALGA_MAX_HYPOTHESES],
                              int32_t *out_n,
                              int32_t *out_status)
{
    if (out_n) *out_n = 0;
    if (out_hyp) memset(out_hyp, 0, sizeof(AlgaFaultHypothesis) * ALGA_MAX_HYPOTHESES);

    /* Trust Gate Invariant (PROP-002): NEVER evaluate on untrusted data. */
    if (!is_trusted || !w || !out_hyp || !out_n || !out_status) {
        if (out_status) *out_status = ALGA_HYP_SKIPPED;
        return;
    }
    if (!fcfg || !fcfg->enabled || mode != ALGA_MODE_STEADY) {
        *out_status = ALGA_HYP_UNAVAILABLE;
        return;
    }

    *out_status = ALGA_HYP_OK;

    const bool has_spec = (w->presence & ALGA_HAS_SPECTRAL) != 0u;
    const AlgaSpectral *sp = &w->spec;
    const bool f1_ok = has_spec && ((sp->flags & ALGA_SPEC_F1_VALID) != 0u);
    const bool bpf_ok = has_spec && ((sp->flags & ALGA_SPEC_BPF_VALID) != 0u);
    const bool ambig_2lf = has_spec && ((sp->flags & ALGA_SPEC_2X_LF_AMBIGUOUS) != 0u);

    int axial = (scfg && scfg->axial_axis >= 0 && scfg->axial_axis <= 2) ? scfg->axial_axis : 0;

    double overall = w->vibration_rms_g;
    double v1 = f1_ok ? vec3_rms(sp->a1x_g) : 0.0;
    double v2 = f1_ok ? vec3_rms(sp->a2x_g) : 0.0;
    double r1 = f1_ok ? radial_rms(sp->a1x_g, axial) : 0.0;
    double a1 = f1_ok ? sp->a1x_g[axial] : 0.0;
    double r2 = f1_ok ? radial_rms(sp->a2x_g, axial) : 0.0;
    double a2 = f1_ok ? sp->a2x_g[axial] : 0.0;

    /* Crest factor: exact from spec if present, else p2p/(2*rms) approximation. */
    double crest = 0.0;
    bool has_crest = false;
    if (has_spec && isfinite(sp->crest) && sp->crest > 0.0) {
        crest = sp->crest;
        has_crest = true;
    } else if ((w->presence & ALGA_HAS_P2P) && overall > 1e-9) {
        double pmax = w->vib_p2p_axis_g[0];
        if (w->vib_p2p_axis_g[1] > pmax) pmax = w->vib_p2p_axis_g[1];
        if (w->vib_p2p_axis_g[2] > pmax) pmax = w->vib_p2p_axis_g[2];
        if (isfinite(pmax) && pmax > 0.0) {
            crest = (0.5 * pmax) / overall;
            has_crest = true;
        }
    }

    double vib_z = 0.0, cur_z = 0.0;
    bool has_vib_z = signed_z(steady_bl, hcfg, ALGA_F_VIB_RMS, overall, &vib_z);
    bool has_cur_z = (w->presence & ALGA_HAS_CURRENT) &&
                     signed_z(steady_bl, hcfg, ALGA_F_CURRENT, w->current_a, &cur_z);
    bool has_temp_base = (steady_bl && steady_bl->valid &&
                          (steady_bl->feature_mask & ALGA_FMASK(ALGA_F_TEMP)) &&
                          isfinite(steady_bl->mean[ALGA_F_TEMP]));
    double temp_delta = has_temp_base ? (w->temperature_c - steady_bl->mean[ALGA_F_TEMP]) : 0.0;

    AlgaFaultHypothesis cands[10];
    int n_cands = 0;

    /* ---- 1. UNBALANCE (ROTOR_IMPELLER) ---- */
    if (f1_ok && overall > 1e-9 && r1 > 1e-9) {
        double e1 = (v1 * v1) / (overall * overall);
        double r21 = r2 / r1;
        double ar1 = a1 / r1;
        double req[2] = {
            ramp_up(e1, fcfg->unbalance_e1_lo, fcfg->unbalance_e1_hi),
            ramp_down(r21, fcfg->unbalance_r21_hi, fcfg->unbalance_r21_lo)
        };
        double sup[3];
        int n_sup = 0;
        sup[n_sup++] = ramp_down(ar1, 0.50, 0.30);
        sup[n_sup++] = ramp_down(sp->kurtosis, 4.0, 3.2);
        double bl_v1 = 0.0;
        double v1_ratio = 0.0;
        bool has_v1_bl = spec_bl_has(spec_bl, ALGA_SB_V1, &bl_v1);
        if (has_v1_bl) {
            v1_ratio = v1 / bl_v1;
            sup[n_sup++] = ramp_up(v1_ratio, 1.5, 2.5);
        }
        double conf = combine_conf(req, 2, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_UNBALANCE;
            h.component = ALGA_COMP_ROTOR_IMPELLER;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_RATIO_1X_OVERALL, e1);
            add_ev(&h, ALGA_EV_RATIO_2X_1X, r21);
            add_ev(&h, ALGA_EV_AXIAL_RADIAL_1X, ar1);
            if (has_v1_bl) add_ev(&h, ALGA_EV_V1_BASELINE_RATIO, v1_ratio);
            cands[n_cands++] = h;
        }
    }

    /* ---- 2. MISALIGNMENT (COUPLING) ---- */
    if (f1_ok && v1 > 1e-9) {
        double r21 = v2 / v1;
        double ar1 = (r1 > 1e-9) ? (a1 / r1) : 0.0;
        double s_r21 = ramp_up(r21, fcfg->misalignment_r21_lo, fcfg->misalignment_r21_hi);
        double s_ar1 = ramp_up(ar1, fcfg->misalignment_ar1_lo, fcfg->misalignment_ar1_hi);
        double req[1] = { s_r21 > s_ar1 ? s_r21 : s_ar1 };
        double sup[2];
        int n_sup = 0;
        double ar2 = (r2 > 1e-9) ? (a2 / r2) : 0.0;
        sup[n_sup++] = ramp_up(ar2, 0.5, 1.0);
        double bl_v2 = 0.0;
        double v2_ratio = 0.0;
        bool has_v2_bl = spec_bl_has(spec_bl, ALGA_SB_V2, &bl_v2);
        if (has_v2_bl) {
            v2_ratio = v2 / bl_v2;
            sup[n_sup++] = ramp_up(v2_ratio, 1.5, 2.5);
        }
        double conf = combine_conf(req, 1, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_MISALIGNMENT;
            h.component = ALGA_COMP_COUPLING;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_RATIO_2X_1X, r21);
            add_ev(&h, ALGA_EV_AXIAL_RADIAL_1X, ar1);
            add_ev(&h, ALGA_EV_AXIAL_RADIAL_2X, ar2);
            if (has_v2_bl) add_ev(&h, ALGA_EV_V2_BASELINE_RATIO, v2_ratio);
            cands[n_cands++] = h;
        }
    }

    /* ---- 3. LOOSENESS (MOUNTING) ---- */
    if (f1_ok && v1 > 1e-9) {
        double h_ratio = sqrt(sp->a3x_g * sp->a3x_g + sp->aharm_g * sp->aharm_g) / v1;
        double sub_ratio = sp->asub_g / v1;
        /* Mechanical looseness produces synchronous harmonics (3X..12X); pure
           broadband non-synchronous cavitation noise should not dominate it. */
        double req[2] = {
            ramp_up(h_ratio, fcfg->looseness_harm_lo, fcfg->looseness_harm_hi),
            ramp_down(sp->nonsync_ratio, 0.75, 0.45)
        };
        double sup[2];
        int n_sup = 0;
        sup[n_sup++] = ramp_up(sub_ratio, 0.10, 0.30);
        if (has_crest) sup[n_sup++] = ramp_up(crest, 4.0, 6.0);
        double conf = combine_conf(req, 2, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_LOOSENESS;
            h.component = ALGA_COMP_MOUNTING;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_HARMONICS_RATIO, h_ratio);
            add_ev(&h, ALGA_EV_SUBHARM_RATIO, sub_ratio);
            if (has_crest) add_ev(&h, ALGA_EV_CREST_FACTOR, crest);
            cands[n_cands++] = h;
        }
    }

    /* ---- 4. CAVITATION_AIRLOCK (HYDRAULIC) ---- */
    int cav_idx = -1;
    if (has_spec) {
        double s_ns = ramp_up(sp->nonsync_ratio, fcfg->cavitation_nonsync_lo, fcfg->cavitation_nonsync_hi);
        double s_kurt = ramp_up(sp->kurtosis, fcfg->cavitation_kurt_lo, fcfg->cavitation_kurt_hi);
        double s_crest = has_crest ? ramp_up(crest, 4.5, 6.0) : 0.0;
        double s_imp = s_kurt > s_crest ? s_kurt : s_crest;
        double req[2] = { s_ns, s_imp };
        double sup[2];
        int n_sup = 0;
        double bl_hf = 0.0, hf_ratio = 0.0;
        bool has_hf_bl = spec_bl_has(spec_bl, ALGA_SB_HF, &bl_hf);
        if (has_hf_bl) {
            hf_ratio = sp->hf_g / bl_hf;
            sup[n_sup++] = ramp_up(hf_ratio, 1.5, 3.0);
        }
        if (has_cur_z) {
            /* Unloaded hydraulic drop: current_z <= -1.0 -> -2.0 */
            sup[n_sup++] = ramp_down(cur_z, -1.0, -2.0);
        }
        double conf = combine_conf(req, 2, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_CAVITATION_AIRLOCK;
            h.component = ALGA_COMP_HYDRAULIC;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_NONSYNC_RATIO, sp->nonsync_ratio);
            add_ev(&h, ALGA_EV_KURTOSIS, sp->kurtosis);
            if (has_hf_bl) add_ev(&h, ALGA_EV_HF_BASELINE_RATIO, hf_ratio);
            if (has_cur_z) add_ev(&h, ALGA_EV_CURRENT_Z, cur_z);
            cav_idx = n_cands;
            cands[n_cands++] = h;
        }
    }

    /* ---- 5. IMPELLER_BPF (IMPELLER_BLADES) ---- */
    if (bpf_ok && isfinite(sp->abpf_g)) {
        double bl_bpf = 0.0;
        bool has_bpf_bl = spec_bl_has(spec_bl, ALGA_SB_ABPF, &bl_bpf);
        double bpf_ratio = has_bpf_bl ? (sp->abpf_g / bl_bpf) : 0.0;
        double bpf_1x = (f1_ok && v1 > 1e-9) ? (sp->abpf_g / v1) : 0.0;
        /* Narrowband prominence: true blade-pass peak stands above broadband HF noise
           and is not merely part of broad multi-harmonic looseness. */
        double bpf_prom_hf = (sp->hf_g > 1e-9) ? (sp->abpf_g / sp->hf_g) : 1.0;
        double s_narrow = ramp_up(bpf_prom_hf, 0.35, 0.70);
        double req[2] = {
            has_bpf_bl ? ramp_up(bpf_ratio, fcfg->bpf_base_lo, fcfg->bpf_base_hi)
                       : ramp_up(bpf_1x, 0.5, 1.2),
            s_narrow
        };
        double sup[2];
        int n_sup = 0;
        if (f1_ok && v1 > 1e-9) sup[n_sup++] = ramp_up(bpf_1x, 0.3, 0.8);
        sup[n_sup++] = ramp_down(sp->nonsync_ratio, 0.55, 0.30);
        double conf = combine_conf(req, 2, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_IMPELLER_BPF;
            h.component = ALGA_COMP_IMPELLER_BLADES;
            h.confidence = conf;
            if (has_bpf_bl) add_ev(&h, ALGA_EV_BPF_BASELINE_RATIO, bpf_ratio);
            if (f1_ok && v1 > 1e-9) add_ev(&h, ALGA_EV_BPF_1X_RATIO, bpf_1x);
            cands[n_cands++] = h;
        }
    }

    /* ---- 6. ELECTRICAL_2LF (MOTOR_ELECTRICAL) ---- */
    if (f1_ok && !ambig_2lf && v1 > 1e-9) {
        double r2lf = sp->a2lf_g / v1;
        double req[1] = { ramp_up(r2lf, fcfg->electrical_r2lf_lo, fcfg->electrical_r2lf_hi) };
        double sup[1];
        int n_sup = 0;
        double bl_2lf = 0.0, bl_ratio = 0.0;
        bool has_2lf_bl = spec_bl_has(spec_bl, ALGA_SB_A2LF, &bl_2lf);
        if (has_2lf_bl) {
            bl_ratio = sp->a2lf_g / bl_2lf;
            sup[n_sup++] = ramp_up(bl_ratio, 1.5, 3.0);
        }
        double conf = combine_conf(req, 1, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_ELECTRICAL_2LF;
            h.component = ALGA_COMP_MOTOR_ELECTRICAL;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_A2LF_1X_RATIO, r2lf);
            if (has_2lf_bl) add_ev(&h, ALGA_EV_A2LF_BASELINE_RATIO, bl_ratio);
            cands[n_cands++] = h;
        }
    }

    /* ---- 7. HYDRAULIC_OVERLOAD (PROCESS_LOAD — sparger biofouling / head-loss) ---- */
    if (has_cur_z && has_vib_z) {
        double req[2] = {
            ramp_up(cur_z, fcfg->overload_cur_z_lo, fcfg->overload_cur_z_hi),
            ramp_down(vib_z, fcfg->overload_vib_z_max + 1.0, fcfg->overload_vib_z_max)
        };
        double sup[1];
        int n_sup = 0;
        if (has_temp_base) sup[n_sup++] = ramp_up(temp_delta, 1.0, 3.0);
        double conf = combine_conf(req, 2, sup, n_sup);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_HYDRAULIC_OVERLOAD;
            h.component = ALGA_COMP_PROCESS_LOAD;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_CURRENT_Z, cur_z);
            add_ev(&h, ALGA_EV_VIB_Z, vib_z);
            if (has_temp_base) add_ev(&h, ALGA_EV_TEMP_DELTA_C, temp_delta);
            cands[n_cands++] = h;
        }
    }

    /* ---- 8. COOLING_THERMAL (MOTOR_COOLING) ---- */
    {
        double temp_max = (hcfg && hcfg->fixed_temp_max_c[ALGA_MODE_STEADY] > 0.0)
                              ? hcfg->fixed_temp_max_c[ALGA_MODE_STEADY] : 60.0;
        double margin = fcfg->thermal_margin_c > 0.0 ? fcfg->thermal_margin_c : 5.0;
        double s_temp = ramp_up(w->temperature_c, temp_max - margin, temp_max);
        double s_vib = has_vib_z ? ramp_down(fabs(vib_z), 2.0, 1.2) : 1.0;
        double s_cur = has_cur_z ? ramp_down(fabs(cur_z), 2.0, 1.2) : 1.0;
        double req[3] = { s_temp, s_vib, s_cur };
        double conf = combine_conf(req, 3, NULL, 0);
        if (conf > 0.0) {
            AlgaFaultHypothesis h;
            memset(&h, 0, sizeof(h));
            h.code = ALGA_FAULT_COOLING_THERMAL;
            h.component = ALGA_COMP_MOTOR_COOLING;
            h.confidence = conf;
            add_ev(&h, ALGA_EV_TEMP_C, w->temperature_c);
            if (has_vib_z) add_ev(&h, ALGA_EV_VIB_Z, vib_z);
            if (has_cur_z) add_ev(&h, ALGA_EV_CURRENT_Z, cur_z);
            cands[n_cands++] = h;
        }
    }

    /* ---- 9. BEARING_SUSPECT (BEARING — confidence capped <= bearing_conf_cap) ---- */
    int bear_idx = -1;
    if (has_spec) {
        double bl_hf = 0.0;
        bool has_hf_bl = spec_bl_has(spec_bl, ALGA_SB_HF, &bl_hf);
        if (has_hf_bl) {
            double hf_ratio = sp->hf_g / bl_hf;
            double req[2] = {
                ramp_up(hf_ratio, fcfg->bearing_hf_lo, fcfg->bearing_hf_hi),
                ramp_up(sp->kurtosis, 4.0, 6.0)
            };
            double sup[1] = { ramp_up(sp->nonsync_ratio, 0.30, 0.50) };
            double conf = combine_conf(req, 2, sup, 1);
            if (conf > fcfg->bearing_conf_cap) conf = fcfg->bearing_conf_cap;
            if (conf > 0.0) {
                AlgaFaultHypothesis h;
                memset(&h, 0, sizeof(h));
                h.code = ALGA_FAULT_BEARING_SUSPECT;
                h.component = ALGA_COMP_BEARING;
                h.confidence = conf;
                add_ev(&h, ALGA_EV_HF_BASELINE_RATIO, hf_ratio);
                add_ev(&h, ALGA_EV_KURTOSIS, sp->kurtosis);
                add_ev(&h, ALGA_EV_NONSYNC_RATIO, sp->nonsync_ratio);
                bear_idx = n_cands;
                cands[n_cands++] = h;
            }
        }
    }

    /* Mutually-informed tie-breaker:
       - Cavitation + unloaded current drop suppresses bearing suspect.
       - Loaded high-frequency impulses (no current drop) suppress cavitation relative to bearing. */
    if (cav_idx >= 0 && bear_idx >= 0 && has_cur_z) {
        if (cur_z <= -1.0) {
            cands[bear_idx].confidence *= 0.5;
        } else if (cur_z >= -0.3) {
            cands[cav_idx].confidence *= 0.6;
        }
    }

    /* Filter by min_confidence and sort descending (deterministic tie-break by code) */
    AlgaFaultHypothesis kept[10];
    int n_kept = 0;
    for (int i = 0; i < n_cands; i++) {
        if (cands[i].confidence >= fcfg->min_confidence) {
            kept[n_kept++] = cands[i];
        }
    }
    for (int i = 1; i < n_kept; i++) {
        AlgaFaultHypothesis key = kept[i];
        int j = i - 1;
        while (j >= 0 &&
               (kept[j].confidence < key.confidence ||
                (kept[j].confidence == key.confidence && kept[j].code > key.code))) {
            kept[j + 1] = kept[j];
            j--;
        }
        kept[j + 1] = key;
    }

    int out_count = n_kept > ALGA_MAX_HYPOTHESES ? ALGA_MAX_HYPOTHESES : n_kept;
    for (int i = 0; i < out_count; i++) out_hyp[i] = kept[i];
    *out_n = (int32_t)out_count;
}

const char *algaops_fault_code_str(int code)
{
    switch (code) {
        case ALGA_FAULT_UNBALANCE:          return "UNBALANCE";
        case ALGA_FAULT_MISALIGNMENT:       return "MISALIGNMENT";
        case ALGA_FAULT_LOOSENESS:          return "LOOSENESS";
        case ALGA_FAULT_CAVITATION_AIRLOCK: return "CAVITATION_AIRLOCK";
        case ALGA_FAULT_IMPELLER_BPF:       return "IMPELLER_BPF";
        case ALGA_FAULT_ELECTRICAL_2LF:     return "ELECTRICAL_2LF";
        case ALGA_FAULT_HYDRAULIC_OVERLOAD: return "HYDRAULIC_OVERLOAD";
        case ALGA_FAULT_COOLING_THERMAL:    return "COOLING_THERMAL";
        case ALGA_FAULT_BEARING_SUSPECT:    return "BEARING_SUSPECT";
        default:                            return "UNKNOWN";
    }
}

const char *algaops_component_str(int component)
{
    switch (component) {
        case ALGA_COMP_ROTOR_IMPELLER:   return "ROTOR_IMPELLER";
        case ALGA_COMP_COUPLING:         return "COUPLING";
        case ALGA_COMP_MOUNTING:         return "MOUNTING";
        case ALGA_COMP_HYDRAULIC:        return "HYDRAULIC";
        case ALGA_COMP_IMPELLER_BLADES:  return "IMPELLER_BLADES";
        case ALGA_COMP_MOTOR_ELECTRICAL: return "MOTOR_ELECTRICAL";
        case ALGA_COMP_PROCESS_LOAD:     return "PROCESS_LOAD";
        case ALGA_COMP_MOTOR_COOLING:    return "MOTOR_COOLING";
        case ALGA_COMP_BEARING:          return "BEARING";
        default:                         return "UNKNOWN";
    }
}

const char *algaops_evidence_str(int evidence_id)
{
    switch (evidence_id) {
        case ALGA_EV_RATIO_1X_OVERALL:   return "ratio_1x_overall";
        case ALGA_EV_RATIO_2X_1X:        return "ratio_2x_1x";
        case ALGA_EV_AXIAL_RADIAL_1X:    return "axial_radial_1x";
        case ALGA_EV_AXIAL_RADIAL_2X:    return "axial_radial_2x";
        case ALGA_EV_HARMONICS_RATIO:    return "harmonics_ratio";
        case ALGA_EV_SUBHARM_RATIO:      return "subharm_ratio";
        case ALGA_EV_CREST_FACTOR:       return "crest_factor";
        case ALGA_EV_KURTOSIS:           return "kurtosis";
        case ALGA_EV_NONSYNC_RATIO:      return "nonsync_ratio";
        case ALGA_EV_HF_BASELINE_RATIO:  return "hf_baseline_ratio";
        case ALGA_EV_V1_BASELINE_RATIO:  return "v1_baseline_ratio";
        case ALGA_EV_V2_BASELINE_RATIO:  return "v2_baseline_ratio";
        case ALGA_EV_CURRENT_Z:          return "current_z";
        case ALGA_EV_VIB_Z:              return "vib_z";
        case ALGA_EV_TEMP_DELTA_C:       return "temp_delta_c";
        case ALGA_EV_TEMP_C:             return "temp_c";
        case ALGA_EV_BPF_BASELINE_RATIO: return "bpf_baseline_ratio";
        case ALGA_EV_BPF_1X_RATIO:       return "bpf_1x_ratio";
        case ALGA_EV_A2LF_1X_RATIO:      return "a2lf_1x_ratio";
        case ALGA_EV_A2LF_BASELINE_RATIO:return "a2lf_baseline_ratio";
        default:                         return "unknown";
    }
}

const char *algaops_hyp_status_str(int status)
{
    switch (status) {
        case ALGA_HYP_SKIPPED:     return "SKIPPED";
        case ALGA_HYP_OK:          return "OK";
        case ALGA_HYP_UNAVAILABLE: return "UNAVAILABLE";
        default:                   return "UNKNOWN";
    }
}

const char *algaops_fault_action_str(int code)
{
    switch (code) {
        case ALGA_FAULT_UNBALANCE:
            return "Inspect impeller for biofilm buildup or chipped blades; check rotor balance";
        case ALGA_FAULT_MISALIGNMENT:
            return "Inspect motor-pump coupling alignment, soft-foot, and elastomer insert";
        case ALGA_FAULT_LOOSENESS:
            return "Inspect baseplate anchor bolts, frame stiffness, and pump mounting feet";
        case ALGA_FAULT_CAVITATION_AIRLOCK:
            return "Inspect suction level, intake strainer, air ingress, and suction valve NPSH";
        case ALGA_FAULT_IMPELLER_BPF:
            return "Inspect impeller-volute clearance and check blades for wear or obstruction";
        case ALGA_FAULT_ELECTRICAL_2LF:
            return "Inspect motor terminal connections, phase balance, and stator air gap";
        case ALGA_FAULT_HYDRAULIC_OVERLOAD:
            return "Inspect PBR CO2 sparger/diffuser biofouling, outlet valve, and line head-loss";
        case ALGA_FAULT_COOLING_THERMAL:
            return "Inspect motor cooling fins, rear fan shroud dust blockage, and ambient shading";
        case ALGA_FAULT_BEARING_SUSPECT:
            return "Low-confidence broadband indicator (800 Hz limit); verify with high-bandwidth analyzer or mechanical stethoscope";
        default:
            return "Inspect pump and auxiliary subsystem";
    }
}
