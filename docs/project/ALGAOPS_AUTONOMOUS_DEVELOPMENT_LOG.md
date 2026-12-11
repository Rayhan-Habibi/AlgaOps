# AlgaOps Edge Assurance — Autonomous Engineering Development Log

**Engineer:** Autonomous Lead Engineer & R&D Architect  
**Workspace:** `C:\AB\AlgaOps-Edge-Assurance-HACKATHON`  
**Governance Posture:** Stage 4A Canonical Baselines Frozen · Stage 4B Physical Hardware Locked · TKT 2 Maintained  
**Evidence Taxonomy Enforced:** `E1` (Source Code), `E2` (Host Tests), `E3` (Synthetic Simulator), `E4` (Physical ESP32 — Unverified), `E5` (Physical RPi 4 — Unverified), `E6` (Pump Rig / Partner — Unverified)

---

## Baseline Integrity Snapshot (Pre- & Post-Development Invariants)

Before making any modification, cryptographic SHA-256 hashes of all frozen reference artifacts were recorded and locked as non-negotiable invariants:

| Frozen Artifact | Path | Required SHA-256 |
|:---|:---|:---|
| Canonical Synthetic Evaluation | `var/eval/full_evaluation.json` | `826D72A44C3CA6226F7778874089639CEF929A87EA090E2D0C88CD1D3DB04A22` |
| ESP32 Firmware Binary | `firmware/esp32-sensor-node/build/algaops_sensor_node.bin` | `DFDBFF27D20A0FB7EDA59646ADFD884BF09002306DE2BA9AE294F30259158456` |
| ARM64 Linux Core Shared Object | `algaops-assurance/libalgaops_aarch64_glibc.so` | `EFF99589D92AC58AB99C62D9A85F96EC984269C32535646C4801663EAC68BA65` |
| x86_64 Linux Core Shared Object | `algaops-assurance/libalgaops_x86_64_glibc.so` | `553417C840B81FBED9467BB5591EE9552AF3CADCAB2C73E9666CE49B7876F54E` |

---

## Cycle 1 — Storage Hot-Path Query Scalability & Module Entrypoint Hygiene (`AUTO-001`)

### 1. What Was Discovered
1. **SQLite Full Table Scan on High-Frequency Dashboard Poll (`GET /api/status` & `GET /api/audit/status`):**
   - `EXPLAIN QUERY PLAN` revealed that `SELECT payload FROM audit_events WHERE type = 'audit.verified' ORDER BY seq DESC LIMIT 1` executed `SCAN audit_events` (full table scan!). Because the dashboard refreshes `/api/status` every 5 seconds and 400 ms after every SSE event, multi-day deployments (~1.4M `audit_events` rows/week for 3 nodes) would degrade into hundreds of milliseconds of disk/CPU scan per HTTP poll whenever no recent `audit.verified` event existed.
   - Similarly, `SELECT type, COUNT(*) FROM audit_events GROUP BY type` in `/api/audit/status` scanned the full `audit_events` table heap including large JSON payloads.
2. **Unindexed Correlated Subquery & Foreign Key on `feedback(alert_id)` (`GET /api/alerts` & `retention.py`):**
   - `EXPLAIN QUERY PLAN` on `/api/alerts` revealed `CORRELATED SCALAR SUBQUERY 1 -> SCAN f` because `feedback` had no index on `(alert_id, id)`.
3. **Pure-Python `tools/verify_evidence.py` Bottleneck Hypothesis Tested & Falsified:**
   - Investigated whether unrolling the 12 Ascon rounds + `struct.unpack` in pure Python would accelerate `verify_evidence.ascon_hash256` beyond `0.260 MB/s` (`960.92 ms` for 256 KB). Empirical benchmark showed `965.86 ms` (`0.259 MB/s`) because CPython 3.13 64-bit `PyLongObject` multi-limb bitwise operations dominate 95%+ of runtime. Following minimum-effective-complexity principles, `tools/verify_evidence.py` was left untouched to preserve its clean, auditable reference structure.
4. **Module Introspection `SystemExit` Defect:**
   - `gateway/algaops_gateway/__main__.py` and `simulator/algaops_sim/__main__.py` called `raise SystemExit(main())` unconditionally at import time, breaking `pkgutil.walk_packages` and programmatic module scanners.

### 2. Decision & Engineering Rationale
- Add non-destructive additive schema migration `0003_query_indexes.sql` creating `idx_audit_events_type_seq ON audit_events (type, seq)` and `idx_feedback_alert ON feedback (alert_id, id)`.
- Add standard `if __name__ == "__main__":` guards to both `__main__.py` files.

### 3. Files Modified / Created
- Created: `gateway/algaops_gateway/storage/migrations/0003_query_indexes.sql`
- Modified: `gateway/algaops_gateway/__main__.py`, `simulator/algaops_sim/__main__.py`
- Created Test: `gateway/tests/unit/test_query_performance_and_hygiene.py`

### 4. Verification & Before/After Measurements
- **SQLite Query Plan Verification:**
  - `status_last_ver`: `SCAN audit_events` $\rightarrow$ `SEARCH audit_events USING INDEX idx_audit_events_type_seq (type=?)`
  - `audit_group_by`: `SCAN audit_events` $\rightarrow$ `SCAN audit_events USING COVERING INDEX idx_audit_events_type_seq`
  - `feedback_subq`: `SCAN f` $\rightarrow$ `SEARCH f USING INDEX idx_feedback_alert (alert_id=?)`
- **Measured Latency Benchmark (25,000 `audit_events` rows, 500 `alerts`, 2,500 `feedback` rows):**
  - `audit_events` latest verification query: **`5.885 ms` $\rightarrow$ `0.0090 ms` (654x speedup; $O(N) \rightarrow O(\log N)$)**.
  - `alerts` + `feedback` correlated query: **`0.484 ms` $\rightarrow$ `0.3850 ms` ($O(|A|\cdot|F|) \rightarrow O(|A|\log|F|)$)**.
- **Automated Tests:** `pytest gateway/tests/unit/test_query_performance_and_hygiene.py gateway/tests/integration/test_storage.py` $\rightarrow$ **6/6 PASSED**.
- **Evidence Classification:** `E1` (Source Code) + `E2` (Host Unit & Query-Plan Benchmark Verified).

---

## Cycle 2 — Technician Feedback Calibration, Shadow Counterfactuals & Dataset Export (`AUTO-002`)

### 1. What Was Discovered
- Proposal PDF (Layer 3, p. 4) and `PROP-011` specify: *"Teknisi menandai alarm 'benar/palsu' untuk kalibrasi ambang dan penyusunan dataset uji"*, with controlled offline review of `policy.toml` rather than unsupervised auto-retuning.
- While SQLite stored `feedback` rows (`true_alarm`, `false_alarm`, `unsure`), no module aggregated technician verdicts, computed empirical precision / false-discovery rates, evaluated how shadow methods (`fixed`, `zscore`, `mahalanobis`) would have performed on those exact technician-reviewed episodes, or exported a structured calibration dataset.

### 2. Decision & Engineering Rationale
- Implemented a deep, read-only analytics module `gateway/algaops_gateway/analytics/feedback_calibration.py` that:
  1. Resolves consensus verdicts (latest technician verdict per alert while counting multi-reviewer disagreements).
  2. Computes empirical precision & false-discovery rate overall, by alert kind (`CHECK_SENSOR`, `CHECK_EQUIPMENT`), and per node.
  3. Runs **Shadow-Method Counterfactuals** across reviewed `CHECK_EQUIPMENT` alert episodes using `alert.open_consecutive` consecutive anomalous windows to quantify how many technician-marked false alarms each shadow method (`fixed`, `zscore`, `mahalanobis`) would have avoided vs true alarms retained.
  4. Emits sample-gated (`min_labelled_alerts`, default 5), strictly non-mutating threshold & shadow-method advisories (`advisory_only: True, auto_applied: False`).
  5. Exports `algaops.calibration_dataset.v1` JSON anchored to the current Ascon audit head `(seq, hash)` and `policy_hash`.

### 3. Files Modified / Created
- Created: `gateway/algaops_gateway/analytics/feedback_calibration.py`
- Modified: `gateway/algaops_gateway/api/routes_analytics.py` (`GET /api/analytics/calibration`, `GET /api/analytics/calibration/dataset`)
- Modified: `gateway/algaops_gateway/cli.py` (`algaops-gateway calibrate`)
- Created Test: `gateway/tests/unit/test_feedback_calibration.py`

### 4. Verification & Results
- Verified consensus resolution on multi-reviewer disagreements, exact precision/FDR arithmetic, shadow Mahalanobis counterfactual false-alarm avoidance (`3/3` false alarms avoided, `3/3` true alarms retained), `insufficient_labelled_alerts` small-sample gating, HTTP API endpoints, and read-only CLI dataset export.
- **Automated Tests:** `pytest gateway/tests/unit/test_feedback_calibration.py` $\rightarrow$ **2/2 PASSED**.
- **Evidence Classification:** `E1` (Source Code) + `E2` (Host Unit, API & CLI Integration Tests Verified).

---

## Cycle 3 — Trust-Gated Edge Prognostics & Pre-Failure Sensor Path Forensics (`AUTO-003`)

### 1. What Was Discovered
- Conventional monitoring only reacts once thresholds are breached. Meanwhile, AlgaOps already captures tri-axial RMS (`vib_rms_axis_g`), peak-to-peak (`vib_p2p_g`), casing temperature (`temp_c`), motor current (`current_a`), and rich node hardware health counters (`i2c_errors`, `ow_crc_errors`, `fifo_overruns`, `dropped_windows`, `reconnects`, `rssi_dbm`), plus sequence `gaps` and TrustGuard flags.
- Crucially, any prognostic trend estimator in an industrial IoT system fails if sensor faults pollute mechanical trend regressions. Applying AlgaOps's **Trust Gate Invariant** (`PROP-002`) to prognostics solves this cleanly.

### 2. Decision & Engineering Rationale
- Implemented `gateway/algaops_gateway/analytics/prognostics.py` with two strictly separated tracks:
  1. **Trust-Gated Mechanical Trend Track (`d.is_trusted == 1 AND d.mode == 'STEADY'` ONLY):** OLS drift slope per hour, Pearson $r$, recent-vs-baseline $\sigma$-shift (catching sub-threshold `[1.5σ, 3.0σ)` mechanical drift early), peak-to-peak / RMS crest ratio delta, and tri-axial dominance ratio. Untrusted windows are strictly excluded.
  2. **Pre-Failure Sensor & Transport Forensics Track (All Windows + Gaps):** Monotonic reboot-safe deltas on `i2c_errors`, `ow_crc_errors`, `fifo_overruns`, `dropped_windows`, `reconnects`, Wi-Fi `rssi_dbm` margin, transport completeness, and TrustGuard flag frequencies, synthesized into a transparent `0–100` Sensor Path Health Index.
- Complies strictly with `PROP-009`: outputs inspection advisories (`healthy`, `watch_sensor_path`, `watch_equipment_trend`, `watch_sensor_and_equipment`, `insufficient_data`) with explicit non-diagnostic disclaimers and data provenance labels.

### 3. Files Modified / Created
- Created: `gateway/algaops_gateway/analytics/prognostics.py`
- Modified: `gateway/algaops_gateway/api/routes_analytics.py` (`GET /api/analytics/prognostics`)
- Modified: `gateway/algaops_gateway/cli.py` (`algaops-gateway prognostics`)
- Created Test: `gateway/tests/unit/test_prognostics.py`

### 4. Verification & Results
- **Trust Gate Isolation Proof:** Injecting 10 massive untrusted `9.90 g / 99 °C` sensor spikes into a 40-window `0.42 g` `STEADY` stream produced **`0.0 g/h` mechanical vibration slope** (`equipment_trend.status == "stable"`) while accurately flagging `sensor_path.status == "degraded_sensor_path"`.
- **Sub-Threshold Drift & Bus Degradation Proof:** Verified detection of a `0.400 → 0.424 g` (`+2.4σ`, below the `3.0σ` hard alert limit) ramp as `watch_equipment_trend`, and rising I2C/1-Wire CRC errors + `-85 dBm` RSSI on a mechanically flat pump as `watch_sensor_path`.
- **Automated Tests:** `pytest gateway/tests/unit/test_prognostics.py` $\rightarrow$ **3/3 PASSED**.
- **Evidence Classification:** `E1` (Source Code) + `E2` (Host Invariant & API/CLI Tests) + `E3` (Synthetic Drift & Glitch Isolation Verification).

---

## Cycle 4 — Operational Self-Health Doctor & Dashboard Intelligence Surface (`AUTO-004`)

### 1. What Was Discovered
- Offline Raspberry Pi deployments and engineering audits lacked a single read-only command/endpoint to verify C11 ABI parity, runtime cryptographic hashing correctness, SQLite WAL/FK/index state, external checkpoint truncation integrity, storage capacity projections, and dashboard bundle readiness without taking the database `WriterLock`.
- Furthermore, the new Trust-Gated Edge Prognostics and Technician Feedback Calibration capabilities needed first-class visibility in the operator web dashboard (`#/models`) without breaking strict CSP (`style-src 'self'`) or 375px mobile responsiveness.

### 2. Decision & Engineering Rationale
- Implemented `gateway/algaops_gateway/doctor.py`, exposed via `GET /api/doctor` and `algaops-gateway doctor` (exit code `0` for `ok`/`warn`, `3` for `fail`). Includes a live NIST SP 800-232 Count=1 Ascon-Hash256 Known-Answer Test and snapshot-safe external `checkpoints.jsonl` truncation verification.
- Updated `dashboard/src/api/types.ts` and `dashboard/src/pages/models.ts` with `renderPrognosticsNodes` and `renderCalibrationNodes` using existing zero-slop semantic CSS classes (`.card`, `table.data`, `.kv.inline`, `.chip`), plus one-click JSON calibration dataset download.

### 3. Files Modified / Created
- Created: `gateway/algaops_gateway/doctor.py`
- Modified: `gateway/algaops_gateway/api/routes_status.py` (`GET /api/doctor`), `gateway/algaops_gateway/cli.py` (`algaops-gateway doctor`), `gateway/README.md`
- Modified: `dashboard/src/api/types.ts`, `dashboard/src/pages/models.ts` (and rebuilt `dashboard/dist/`)
- Created Tests: `gateway/tests/unit/test_doctor.py`, `dashboard/tests/unit/models_analytics.test.ts`

### 4. Verification & Results
- `gateway/tests/unit/test_doctor.py`: **2/2 PASSED** (verified healthy 8-check pass + forged external checkpoint truncation detection returning `fail` / exit code `3`).
- `dashboard` Vitest unit suite: **28/28 PASSED across 8 test files** (including new `models_analytics.test.ts`); `tsc --noEmit && vite build` clean in 340 ms.
- **Evidence Classification:** `E1` (Source Code) + `E2` (Host Unit, API, CLI & UI Tests Verified).

---

## Cycle 5 — Offline Raw-Waveform FFT & Pump Harmonic Band Calibration Analyzer (`AUTO-005`)

### 1. What Was Discovered
- Proposal PDF (Layer 2, p. 4) and `PROP-007` commit to time-domain RMS, peak-to-peak, and spectral band energy around rotational/harmonic frequencies, while `DEC-010` notes that selecting live MQTT frequency bands awaits knowing the physical pump's rotational speed (`DEC-007`).
- Although `algaops-assurance/src/features.c` implements periodic Hann windowing, radix-2 FFT, Parseval band RMS scaling, and `features_spectral_supported`, no standalone engineering utility existed to analyze raw 3-axis accelerometer bench CSV captures, identify 1X/2X/3X RPM peaks, validate anti-alias (`<= 0.4 * fs`) and bin-span constraints, and emit `telemetry_window.v1` `vib` band definitions.

### 2. Decision & Engineering Rationale
- Implemented zero-dependency `tools/analyze_waveform_fft.py` mirroring `features.c` mathematically (DC/gravity removal, periodic Hann window, radix-2 complex FFT, `2 * acc / (N * sum(w^2))` Parseval normalization, `spectral_supported()` anti-alias & bin-width checks, automatic 1X/2X/3X + sub-Nyquist broadband band proposer, and CSV / synthetic pump waveform CLI).

### 3. Files Modified / Created
- Created: `tools/analyze_waveform_fft.py`
- Created Test: `tools/tests/test_analyze_waveform_fft.py`

### 4. Verification & Results
- Verified calibrated 50 Hz `0.40 g` sine wave with `+1.0 g` Z-axis static gravity: time-domain AC RMS = `0.282843 g` ($0.40 / \sqrt{2}$, Z-axis AC RMS = `0.0`), 45–55 Hz spectral band RMS = `0.282843 g` (`< 1e-3` error), out-of-band RMS `< 1e-5`, Nyquist `0.4 * fs` rejection, and 2900 RPM CSV CLI pipeline (`3/3 PASSED`).
- **Evidence Classification:** `E1` (Source Code) + `E2` (Calibrated Sinusoidal Vector Host Tests) + `E3` (Synthetic Multi-Harmonic Pump Waveform).

---

## Wave 2 — Industrial PBR Domain Alignment, Architecture Visuals & Interactive 3D Digital Twin (`AUTO-006`..`AUTO-008`)

### 1. First-Principles Industrial PBR Discovery (`ALGAOPS_INDUSTRIAL_PBR_REALITY_ANALYSIS.md`)
- Evaluated PT. Algatek Karbon Nusantara's outdoor industrial CCU Photobioreactors (PLN Muara Karang flue-gas pilot, PT Zekindo Cikarang, Pertamina EP SP Subang) from the plant owner's operational perspective.
- **Finding:** A standalone "single-pump bearing monitor" risks rejection on low-cost auxiliary pumps/blowers, whereas an outdoor CCU PBR operator urgently needs:
  1. Separation of **sparger/diffuser $\text{CO}_2$ biofouling head-loss** (`current_a` & thermal load rise) vs **circulation pump cavitation / air-lock** (`vib_rms_g` / crest rise paired with `current_a` drop) vs **tropical outdoor solar heating** (`temp_c` rise without current/vibration overload);
  2. Early detection of **daytime photoperiod aeration interruption** (`OFF` mode while read-only PBR CSV indicates active PAR/light or $\text{CO}_2$ dosing);
  3. **Tamper-Evident Carbon-MRV Operational & Parasitic Energy Ledger** (`trust_verified_uptime_ratio`, duty cycle, and conditional CT apparent/active energy anchored to Ascon-Hash256 without unverified $\text{CO}_2$ savings claims).

### 2. What Was Implemented
- **`AGENTS.md`**: Persistent repository engineering memory codifying all 4 invariants (`PROP-001`, `PROP-002`, `PROP-009`, `PROP-010`), frozen SHA-256 hashes, `E1`–`E6` taxonomy, and verification workflow.
- **`gateway/algaops_gateway/analytics/pbr_assurance.py`** + `GET /api/analytics/pbr-assurance` + `algaops-gateway pbr-assurance` + Dashboard `#/models` card + `gateway/tests/unit/test_pbr_assurance.py`.
- **`assets/design/AlgaOps_Evolved_Architecture.svg` & `.png`**: Complete evolved 5-zone technical architecture schematic.
- **`viewer3d/` (`index.html`, `styles.css`, `app.js`) & Gateway `/3d/` static mount (`static.py`, `main.ts`)**: Zero-dependency, CSP-strict (`script-src 'self'; style-src 'self'`) WebGL2 3D interactive hardware & 6-column microalgae PBR digital twin with 360° orbit/pan/zoom, exploded view, X-ray cutaway, part picking, and live Trust-Gated fault simulation.

---

## Full Regression & Baseline Verification Sweep (Post-Wave 2)

| Verification Suite | Executed Command | Result | Evidence Tier |
|:---|:---|:---:|:---:|
| **C11 Assurance Core** | `ctest --test-dir algaops-assurance/build` | **16 / 16 PASS (100%)** | `E2` |
| **ESP32 Firmware Host Binaries** | `firmware/esp32-sensor-node/host_test/build/test_*.exe` | **35 / 35 PASS (100%)** | `E2` |
| **Python Suite (Gateway, Sim, Tools, Live E2E)** | `.venv\Scripts\python.exe -m pytest -q` | **382 / 382 PASS (100%)** | `E2`, `E3` |
| **Dashboard Unit Suite (Vitest)** | `npm test -- --run` (in `dashboard/`) | **29 / 29 PASS (100%)** | `E2` |
| **Dashboard Typecheck & Production Build** | `npm run build` (`tsc --noEmit && vite build`) | **CLEAN BUILD (313 ms)** | `E1`, `E2` |
| **Browser E2E + 3D WebGL Viewer (Playwright)** | `npm run e2e` (in `dashboard/`) | **21 / 21 PASS** *(1 live-bench opt-in skipped)* | `E2`, `E3` |
| **Frozen Reference SHA-256 Hashes** | `Get-FileHash` on `full_evaluation.json`, `.bin`, `.so` | **4 / 4 BIT-IDENTICAL** | Invariant |

---

## Remaining Limitations & Next Recommended Opportunities

1. **Physical Hardware & ARM64 Runtime Unverified (`E4 = E5 = E6 = 0%`):** All new analytics, query indexes, spectral calibration tools, fault-signature diagnostics, and self-health checks are verified on Windows host (`E1`–`E3`) and remain at **TKT 2**. Physical Raspberry Pi 4/5 latency/storage durability and physical ESP32 sensor signals await Stage 4B authorization.
2. **ESP32 Firmware Binary Rebuild (`v2.1.0`):** Firmware sources (`sample_window.c`, `telemetry_payload.c`, `node_app.c`, `Kconfig.projbuild`) are host-verified (`7/7` CTest, `-DNODE_HOST_WERROR=ON`, SRAM delta `+25.4 KiB` static buffer/stack safe), while `firmware/esp32-sensor-node/build/algaops_sensor_node.bin` remains at `v2.0.0` until rebuilt on a machine with ESP-IDF v5.4.
3. **800 Hz Bearing Envelope Cap (`PROP-009`):** `BEARING_SUSPECT` confidence is strictly capped at `<= 0.50` because 800 Hz ADXL345 sampling (400 Hz Nyquist) cannot perform 2–20 kHz bearing envelope demodulation.

---

## Wave 3 — Fault-Signature Diagnostics (`v2.1.0` / ABI v3, PO Gates G1–G4 Approved)

Implemented end-to-end physics-based fault-signature inspection hypotheses (9 deterministic C11 rules) across C11 Core, ESP32 Firmware (host-tested), Schemas/Policy, Gateway (migration `0004_fault_hypotheses.sql`, `/api/fault-summary`, `confirmed_fault_code`), Simulator (+10 spectral fault scenarios & fixtures), Offline Waveform Replay (`tools/replay_vibration_dataset.py`, `tools/synth_waveform.py`), Dashboard UI (`fault_hypotheses_card.ts`), 3D Viewer live component highlighting, and documentation (`docs/fault-signatures-guide.md`).

| Verification Suite | Executed Command | Result | Evidence Tier |
|:---|:---|:---:|:---:|
| **C11 Assurance Core (v2.1.0 / ABI v3)** | `ctest --test-dir algaops-assurance/build --output-on-failure` | **17 / 17 PASS (100%)** (`-DALGAOPS_WERROR=ON`) | `E2` |
| **Linux Cross-Compiled ELF64 `.so` (ARM64 + x86_64)** | `zcc.cmd` + `tools/verify_arm64_abi.py` | **54 / 54 ABI v3 symbols PASS** (both archs, 0 warnings) | `E2` |
| **ESP32 Firmware Host Suite** | `ctest --test-dir firmware/esp32-sensor-node/host_test/build` | **7 / 7 PASS (100%)** (`-DNODE_HOST_WERROR=ON`) | `E2` |
| **Full Python Regression (Gateway, Sim, Tools, E2E)** | `.venv\Scripts\python.exe -m pytest -q` | **416 / 416 PASS (100%)** | `E2`, `E3` |
| **29-Scenario Full Synthetic Evaluation** | `python -m algaops_gateway evaluate --full --out var/eval/full_evaluation.json` | **EDR 1.000 (32/32), Equip 17/17, FP 8h=0, Fault Top-1 92.5% (887/959), `untrusted_with_hypotheses=0`** | `E3` |
| **ADXL345 Waveform FFT Replay Benchmark** | `python tools/replay_vibration_dataset.py --synthetic-demo` | **Top-1 96.4% (54/56), Top-3 100% (56/56), Bearing max conf `0.50`** | `E3` |
| **Dashboard Unit Suite & Build** | `npm test -- --run && npm run build` (in `dashboard/`) | **31 / 31 PASS, Clean Vite Build (577 ms, SW `v8`)** | `E1`, `E2` |
| **Browser Playwright E2E + 3D WebGL Viewer** | `ALGAOPS_E2E_PORT=8098 npm run e2e` (in `dashboard/`) | **21 / 21 PASS** *(1 opt-in live-bench skipped)* | `E2`, `E3` |
