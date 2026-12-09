# AlgaOps Edge Assurance — Autonomous Engineering Roadmap

**Role:** Autonomous Lead Engineer & R&D Architect  
**Governance & Safety Baseline:** Stage 4A Frozen Canonical Baselines Preserved · Stage 4B Physical Hardware Locked · TKT 2 Maintained (`E1`–`E3` Verified; `E4`–`E6` Unverified)

---

## 1. Strategic Architecture Vision

AlgaOps Edge Assurance differentiates itself from conventional PBR monitoring and threshold vibration monitors through **Trust-Gated Diagnostics** (`PROP-002`): data integrity is an explicit prerequisite for equipment health evaluation, backed by a tamper-evident **Ascon-Hash256** audit chain (`PROP-010`) in a strictly **read-only, offline-first retrofit** architecture (`PROP-001`).

Independent architectural discovery across the C11 core, ESP-IDF firmware, Python FastAPI/SQLite gateway, and TypeScript dashboard identified three tiers of evolution:
1. **Tier A — Autonomous Software-Only Evolution (Authorized & Executed):** Reversible, zero-dependency, read-only capabilities and scalability optimizations isolated from frozen canonical baselines.
2. **Tier B — Next Software R&D Horizon (Autonomous Backlog):** Further software-only analytics, spectral tooling, and observability enhancements.
3. **Tier C — Restricted / PO-Gated & Stage 4B Physical Proposals:** High-value upgrades that touch frozen policy defaults, MQTT wire contracts, or physical laboratory hardware and therefore require explicit Product Owner (and where applicable, Lab Safety) authorization.

---

## 2. Completed Autonomous Cycles (Wave 1)

| ID | Capability / Optimization | Domain | Evidence Tier | Status |
|:---:|:---|:---|:---:|:---:|
| **AUTO-001** | **SQLite Hot-Path Query Indexes (`0003_query_indexes.sql`) & Entrypoint Hygiene** — Eliminated $O(N)$ full table scan on `audit_events` during `/api/status` & `/api/audit/status` (**654x speedup** on 25k rows: `5.885 ms → 0.009 ms`), indexed `feedback(alert_id, id)` for `/api/alerts` & retention FKs, and guarded `__main__.py` entrypoints against `SystemExit` on module introspection. | Performance & Reliability | `E1`, `E2` | **DONE** |
| **AUTO-002** | **Technician Feedback Calibration & Shadow Counterfactual Engine (`PROP-011`)** — Built `analytics/feedback_calibration.py`, `GET /api/analytics/calibration`, `GET /api/analytics/calibration/dataset`, and `algaops-gateway calibrate` to compute empirical alert precision/FDR, evaluate shadow-method counterfactuals (`fixed` vs `zscore` vs `mahalanobis`) on reviewed episodes, emit sample-gated read-only threshold advisories, and export hash-anchored calibration datasets. | Data, Auditability & Diagnostic Intelligence | `E1`, `E2` | **DONE** |
| **AUTO-003** | **Trust-Gated Edge Prognostics & Pre-Failure Sensor Path Forensics** — Built `analytics/prognostics.py`, `GET /api/analytics/prognostics`, and `algaops-gateway prognostics`. Computes sub-threshold mechanical drift slopes, baseline $\sigma$-shifts, crest ratios, and tri-axial balance **exclusively on trusted `STEADY` windows**, while quarantining untrusted windows and hardware bus error deltas (`i2c_errors`, `ow_crc_errors`, `fifo_overruns`, `rssi_dbm`, `gaps`) into a `0–100` Sensor Path Health Index. | Edge & Diagnostic Intelligence | `E1`, `E2`, `E3` | **DONE** |
| **AUTO-004** | **Operational Self-Health Doctor & Dashboard Intelligence Surface** — Built `doctor.py`, `GET /api/doctor`, and `algaops-gateway doctor` (8 non-destructive checks including runtime NIST SP 800-232 Ascon KAT and external checkpoint truncation detection), and surfaced Trust-Gated Prognostics + Feedback Calibration on the Dashboard `#/models` page with 0px mobile overflow and full CSP compliance. | Reliability, Observability & UX | `E1`, `E2` | **DONE** |
| **AUTO-005** | **Offline Raw-Waveform FFT & Pump Harmonic Band Calibration Analyzer (`PROP-007` / `DEC-010`)** — Built zero-dependency `tools/analyze_waveform_fft.py` mirroring C11 `features.c` (DC-removed AC RMS, periodic Hann window, radix-2 FFT, Parseval window scaling, `features_spectral_supported` anti-alias/bin validation, automatic 1X/2X/3X RPM harmonic band proposal, and `telemetry_window.v1` `vib` fragment generation). | Diagnostic & Embedded Intelligence | `E1`, `E2`, `E3` | **DONE** |
| **AUTO-006** | **PBR Process-Auxiliary & Carbon-MRV Operational Assurance (`pbr_assurance.py`)** — Driven by first-principles industrial analysis of PT Algatek CCU PBRs (`ALGAOPS_INDUSTRIAL_PBR_REALITY_ANALYSIS.md`). Separates bivariate cavitation/air-lock (`vib↑ cur↓`) vs sparger biofouling (`cur↑`) vs solar thermal (`temp↑`) on trusted `STEADY` windows, detects photoperiod `OFF` interruptions via permission-gated PBR CSV, and produces an Ascon-anchored Carbon-MRV Uptime & Conditional Energy Ledger (`/api/analytics/pbr-assurance`, `algaops-gateway pbr-assurance`, Dashboard `#/models`). | PBR Domain & Carbon-MRV Intelligence | `E1`, `E2`, `E3` | **DONE** |
| **AUTO-007** | **Persistent Agent Memory (`AGENTS.md`) & Evolved System Architecture Visuals** — Authored `AGENTS.md` codifying all 4 invariants, frozen SHA-256 locks, and 6-tier evidence rules, plus crisp vector & HiDPI architecture diagrams (`assets/design/AlgaOps_Evolved_Architecture.svg` / `.png`). | Architecture & Governance | `E1`, `E2` | **DONE** |
| **AUTO-008** | **Dedicated Zero-Dependency WebGL2 3D Hardware & PBR Digital Twin (`viewer3d/` & `/3d/`)** — Interactive 360° orbit/pan/zoom 3D CAD viewer modeling the centrifugal pump + rotating copper impeller, ADXL345/DS18B20/CT pod, clear-lid IP65 ESP32 node, MQTT rings, Raspberry Pi 4 + animated Trust Gate arm, and 6-column microalgae PBR with rising $\text{CO}_2$ bubbles, exploded view, X-ray cutaway, and live fault scenarios under strict CSP (`script-src 'self'; style-src 'self'`). | 3D Visualization & Operator UX | `E1`, `E2` | **DONE** |

---

## 3. Next Autonomous Software Backlog (Tier B — Ready for Future Cycles)

1. **AUTO-006 — Multi-Day Retention & Evidence Chain Stress Benchmark (`tools/benchmark_edge_storage.py`):**
   - *Opportunity:* Simulate 7-day multi-node ingestion + archive-then-prune cycles to quantify exact SQLite WAL checkpoint latency and archive verification throughput prior to Raspberry Pi 4 microSD/SSD deployment.
   - *Authorization:* Autonomous (scratch DB benchmark).
2. **AUTO-007 — Optional C-Accelerated Cross-Check Flag in `tools/verify_evidence.py` (`--fast-cross-check`):**
   - *Opportunity:* Pure-Python `verify_evidence.py` runs at `~0.26 MB/s` in CPython 3.13 due to 64-bit `PyLongObject` arithmetic, keeping it 100% independent of `libalgaops` by default. An opt-in `--fast-cross-check` mode could run the C11 Ascon hasher *in addition* to spot-checked pure-Python reference blocks for multi-hundred-MB full-day archives while keeping pure-Python independent verification as the default standard.
   - *Authorization:* Autonomous if strictly opt-in and default behavior remains 100% pure-Python stdlib.
3. **AUTO-008 — Interactive Trend & Replay Diagnostic Export Cards:**
   - *Opportunity:* Allow one-click export of single-episode diagnostic & prognostic summaries directly from the `#/events` alert inspector for technician shift handoff reports.
   - *Authorization:* Autonomous (read-only UI/API view).

---

## 4. Restricted / PO-Gated Technical Proposals (Tier C — Awaiting Explicit Authorization)

In accordance with Section 5 & Section 6 governance rules, the following high-value improvements **were NOT modified autonomously** because they affect frozen diagnostic policy, wire contracts, or physical hardware:

### Proposal PO-PROP-01: Promote Regularized Mahalanobis to Primary `STEADY` Method (`DEC-003`)
- **Evidence:** In frozen canonical synthetic evaluation (`var/eval/full_evaluation.json`), `mahalanobis` achieves **precision `0.9613`** vs `zscore` **`0.7720`**, cutting 8-hour normal window false positives by **87.5%** (`5` vs `40` windows) at identical recall (`0.4671`). Our new `feedback_calibration.py` shadow counterfactual engine now allows validating this exact comparison on real technician-labelled alerts.
- **Why Restricted:** Changing `health.steady_method = "mahalanobis"` in `policy.default.toml` changes `policy_hash` and canonical diagnostic behavior.
- **Prerequisite:** Explicit PO approval on `DEC-003` (recommended after first physical pump baseline capture in Stage 4B).

### Proposal PO-PROP-02: Activate Spectral Band RMS (`band_rms_g`) in ESP32 Firmware Payload (`DEC-010`)
- **Evidence:** `telemetry_window.v1.schema.json` and `NormalizedWindow` already accept optional `vib.band_rms_g` and `vib.bands_hz`, and `features.c` implements `features_band_rms()`.
- **Why Restricted:** Modifying `firmware/esp32-sensor-node` to emit `band_rms_g` alters the frozen firmware image (`SHA-256: DFDBFF27...`) and requires knowing the target physical pump rotational frequency (`DEC-007`).
- **Prerequisite:** PO confirmation of physical pump RPM (`DEC-007`) and Stage 4B firmware build authorization.

### Proposal PO-PROP-03: Stage 4B Physical Intake & TKT 3 Laboratory PoC (`VAL-04` to `VAL-08`)
- **Evidence:** All software (`E1`), host tests (`E2`), and synthetic simulations (`E3`) are verified, whereas physical ESP32 (`E4`), Raspberry Pi 4 ARM64 runtime (`E5`), and pump rig / partner validation (`E6`) remain at **0%**.
- **Why Restricted:** Stage 4B is locked; physical power-up, flashing (`AUT-02`), and non-invasive CT instrumentation (`AUT-03` + lab safety clearance) require formal PO + Laboratory Safety authorization per `ALGAOPS_STAGE4B_BLOCKER_TRACKER.md`.
