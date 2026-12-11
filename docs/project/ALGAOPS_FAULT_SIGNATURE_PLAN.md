# AlgaOps Edge Assurance — Fault-Signature Diagnostics Plan (v2.1.0 / ABI v3)

> **Status:** Implemented & Host-Verified (`E1`–`E3`, TKT 2) under PO Governance Approval **G1–G4**.  
> **Hardware Safety Lock (`G5` / Stage 4B):** Remains **LOCKED** (`E4` = `E5` = `E6` = `0%`).

## Scope & Applied Engineering Refinements

This document archives the approved architecture for **Physics-Based Fault-Signature Inspection Hypotheses** (9 deterministic C11 rules) integrated across C11 Core, ESP32 Firmware, Gateway, Simulator, Dashboard UI, and 3D Rig Viewer while strictly upholding `PROP-001` (read-only), `PROP-002` (Trust Gate invariant), `PROP-009` (advisory non-diagnostic boundary), and `PROP-010` (Ascon-Hash256 audit chain):

1. **Exact Crest Factor in `AlgaSpectral`:** Added `crest` computed directly from 1024 AC samples (`max(|x-mean|) / rms`) inside `features_spectral_summary()`, avoiding peak-to-peak asymmetry bias while keeping `p2p/(2*rms)` fallback for v1 payloads.
2. **Signed Z-Scores in C11:** Passed `const AlgaBaseline *steady_bl` directly to `fault_signature_evaluate()` so unloaded cavitation (`current_z <= -1.0`) and hydraulic overload (`current_z >= +1.5`) use true signed deviations rather than unsigned `|z|`.
3. **Flag-Aware TrustGuard Spectral Validation:** Permitted `NAN` on `f1_hz` / harmonic bins when `!SPEC_F1_VALID` and on `abpf_g` when `!SPEC_BPF_VALID` (so quiet/OFF/no-blade windows never trigger false `INTEGRITY_NON_FINITE`), while rejecting `±Inf`, negative amplitudes, and `NAN` when valid flags are set.
4. **Narrowband BPF Prominence & Synchronous Looseness Gating:** Verified via real 1024-pt ADXL345 waveform FFT replay (`tools/replay_vibration_dataset.py`) to separate narrowband `IMPELLER_BPF`, synchronous multi-harmonic `LOOSENESS`, unloaded broadband `CAVITATION_AIRLOCK`, and loaded HF impulsive `BEARING_SUSPECT` (capped `<= 0.50`).
5. **100% Backward Compatibility:** Legacy `algaops_engine_config_default()` keeps `spectral.enabled = false` & `fault.enabled = false`; Gateway accepts both `telemetry_window.v1` and `telemetry_window.v2`; SQLite migration `0004_fault_hypotheses.sql` adds nullable columns only; existing v1 tests and fixtures remain untouched and passing.
