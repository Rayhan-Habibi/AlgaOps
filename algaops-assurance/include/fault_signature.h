/**
 * @file fault_signature.h
 * @brief Deterministic physics-based fault-signature hypothesis engine (v2.1).
 *
 * Evaluates ranked inspection hypotheses ONLY on trusted STEADY windows
 * (Trust Gate Invariant PROP-002). Output is strictly a technician inspection
 * hypothesis (PROP-009), never a certified ISO bearing diagnosis.
 */

#ifndef FAULT_SIGNATURE_H
#define FAULT_SIGNATURE_H

#include "algaops_types.h"
#include "algaops_export.h"
#include "features.h"
#include "baseline.h"
#include "health_methods.h"

#define ALGA_MAX_HYPOTHESES 4
#define ALGA_MAX_EVIDENCE   4

/** Hypothesis evaluation status. */
#define ALGA_HYP_SKIPPED     0   /**< untrusted window (Trust Gate)           */
#define ALGA_HYP_OK          1   /**< rules evaluated                         */
#define ALGA_HYP_UNAVAILABLE 2   /**< disabled or non-STEADY operating mode   */

typedef enum {
    ALGA_FAULT_NONE = 0,
    ALGA_FAULT_UNBALANCE = 1,
    ALGA_FAULT_MISALIGNMENT,
    ALGA_FAULT_LOOSENESS,
    ALGA_FAULT_CAVITATION_AIRLOCK,
    ALGA_FAULT_IMPELLER_BPF,
    ALGA_FAULT_ELECTRICAL_2LF,
    ALGA_FAULT_HYDRAULIC_OVERLOAD,
    ALGA_FAULT_COOLING_THERMAL,
    ALGA_FAULT_BEARING_SUSPECT
} AlgaFaultCode;

typedef enum {
    ALGA_COMP_NONE = 0,
    ALGA_COMP_ROTOR_IMPELLER = 1,
    ALGA_COMP_COUPLING,
    ALGA_COMP_MOUNTING,
    ALGA_COMP_HYDRAULIC,
    ALGA_COMP_IMPELLER_BLADES,
    ALGA_COMP_MOTOR_ELECTRICAL,
    ALGA_COMP_PROCESS_LOAD,
    ALGA_COMP_MOTOR_COOLING,
    ALGA_COMP_BEARING
} AlgaComponent;

typedef enum {
    ALGA_EV_NONE = 0,
    ALGA_EV_RATIO_1X_OVERALL = 1,
    ALGA_EV_RATIO_2X_1X,
    ALGA_EV_AXIAL_RADIAL_1X,
    ALGA_EV_AXIAL_RADIAL_2X,
    ALGA_EV_HARMONICS_RATIO,
    ALGA_EV_SUBHARM_RATIO,
    ALGA_EV_CREST_FACTOR,
    ALGA_EV_KURTOSIS,
    ALGA_EV_NONSYNC_RATIO,
    ALGA_EV_HF_BASELINE_RATIO,
    ALGA_EV_V1_BASELINE_RATIO,
    ALGA_EV_V2_BASELINE_RATIO,
    ALGA_EV_CURRENT_Z,
    ALGA_EV_VIB_Z,
    ALGA_EV_TEMP_DELTA_C,
    ALGA_EV_TEMP_C,
    ALGA_EV_BPF_BASELINE_RATIO,
    ALGA_EV_BPF_1X_RATIO,
    ALGA_EV_A2LF_1X_RATIO,
    ALGA_EV_A2LF_BASELINE_RATIO
} AlgaEvidenceId;

typedef struct {
    int32_t  code;                              /**< AlgaFaultCode            */
    int32_t  component;                         /**< AlgaComponent            */
    double   confidence;                        /**< 0..1                     */
    int32_t  n_evidence;
    int32_t  evidence_id[ALGA_MAX_EVIDENCE];    /**< AlgaEvidenceId           */
    double   evidence_val[ALGA_MAX_EVIDENCE];
} AlgaFaultHypothesis;

/** Configurable rule thresholds [CONFIGURABLE — preliminary engineering defaults]. */
typedef struct {
    bool     enabled;
    bool     require_equipment_outcome;
    double   min_confidence;
    uint32_t impeller_blades;
    double   bearing_conf_cap;

    /* Unbalance */
    double   unbalance_e1_lo;
    double   unbalance_e1_hi;
    double   unbalance_r21_hi;
    double   unbalance_r21_lo;

    /* Misalignment */
    double   misalignment_r21_lo;
    double   misalignment_r21_hi;
    double   misalignment_ar1_lo;
    double   misalignment_ar1_hi;

    /* Looseness */
    double   looseness_harm_lo;
    double   looseness_harm_hi;

    /* Cavitation / air-lock */
    double   cavitation_nonsync_lo;
    double   cavitation_nonsync_hi;
    double   cavitation_kurt_lo;
    double   cavitation_kurt_hi;

    /* Impeller BPF */
    double   bpf_base_lo;
    double   bpf_base_hi;

    /* Electrical 2x line freq */
    double   electrical_r2lf_lo;
    double   electrical_r2lf_hi;

    /* Hydraulic overload (sparger fouling / head-loss) */
    double   overload_cur_z_lo;
    double   overload_cur_z_hi;
    double   overload_vib_z_max;

    /* Cooling / thermal */
    double   thermal_margin_c;

    /* Bearing suspect (high-freq broadband + kurtosis, capped) */
    double   bearing_hf_lo;
    double   bearing_hf_hi;
} FaultConfig;

static inline FaultConfig fault_signature_default_config(void)
{
    FaultConfig c;
    c.enabled                   = false; /* off in legacy default profile */
    c.require_equipment_outcome = true;
    c.min_confidence            = 0.30;
    c.impeller_blades           = 0u;
    c.bearing_conf_cap          = 0.50;

    c.unbalance_e1_lo           = 0.60;
    c.unbalance_e1_hi           = 0.85;
    c.unbalance_r21_hi          = 0.50;
    c.unbalance_r21_lo          = 0.30;

    c.misalignment_r21_lo       = 0.80;
    c.misalignment_r21_hi       = 1.50;
    c.misalignment_ar1_lo       = 0.60;
    c.misalignment_ar1_hi       = 1.00;

    c.looseness_harm_lo         = 0.35;
    c.looseness_harm_hi         = 0.80;

    c.cavitation_nonsync_lo     = 0.35;
    c.cavitation_nonsync_hi     = 0.60;
    c.cavitation_kurt_lo        = 4.0;
    c.cavitation_kurt_hi        = 6.0;

    c.bpf_base_lo               = 1.5;
    c.bpf_base_hi               = 3.0;

    c.electrical_r2lf_lo        = 0.40;
    c.electrical_r2lf_hi        = 1.00;

    c.overload_cur_z_lo         = 1.5;
    c.overload_cur_z_hi         = 2.5;
    c.overload_vib_z_max        = 1.5;

    c.thermal_margin_c          = 5.0;

    c.bearing_hf_lo             = 2.0;
    c.bearing_hf_hi             = 4.0;
    return c;
}

/**
 * @brief Evaluate deterministic fault-signature hypotheses for one window.
 *
 * Caller guarantees Trust Gate: only call on trusted windows; if @p is_trusted
 * is false, sets hyp_status = ALGA_HYP_SKIPPED and n_hypotheses = 0.
 */
ALGAOPS_API void fault_signature_evaluate(const AlgaWindow *w,
                                          int is_trusted,
                                          int mode,
                                          const AlgaSpectralConfig *scfg,
                                          const FaultConfig *fcfg,
                                          const HealthMethodsConfig *hcfg,
                                          const AlgaBaseline *steady_bl,
                                          const AlgaSpecBaseline *spec_bl,
                                          AlgaFaultHypothesis out_hyp[ALGA_MAX_HYPOTHESES],
                                          int32_t *out_n,
                                          int32_t *out_status);

ALGAOPS_API const char *algaops_fault_code_str(int code);
ALGAOPS_API const char *algaops_component_str(int component);
ALGAOPS_API const char *algaops_evidence_str(int evidence_id);
ALGAOPS_API const char *algaops_hyp_status_str(int status);
ALGAOPS_API const char *algaops_fault_action_str(int code);

#endif /* FAULT_SIGNATURE_H */
