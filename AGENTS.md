# AGENTS.md — AlgaOps Edge Assurance Master Engineering Context

> **Persistent Engineering Memory & Governance Anchor**  
> Read this file before modifying any source code, configuration, test, schema, firmware, or documentation in `C:\AB\AlgaOps-Edge-Assurance-HACKATHON`.

---

## 1. Project Identity & Domain Context

- **System Name:** **AlgaOps Edge Assurance** (*Sistem Edge Trust-Gated untuk Integritas Data dan Diagnosis Peralatan Bantu Fotobioreaktor Mikroalga*)
- **Competition Context:** Program Pendanaan Hackathon DeepTech 2026 (Track 03 — *Smarter & Sustainable Industry*, Universitas Padjadjaran & Kemdiktisaintek / LPDP) — Universitas Andalas.
- **Prospective Industrial Validation Partner:** **PT. Algatek Karbon Nusantara** (Indonesian microalgae Carbon Capture & Utilization / CCU company operating outdoor/indoor Photobioreactors at sites such as PLN Nusantara Power UP Muara Karang, PT Zekindo Cikarang, and Pertamina EP SP Subang; *note: partner facility access remains unconfirmed / prospective*).
- **Core Value Proposition:** Outdoor microalgae Photobioreactors (PBRs) depend continuously on auxiliary circulation pumps and aeration blowers ($\text{CO}_2$ sparging & mixing), while harsh tropical/industrial field conditions cause frequent sensor fouling, wiring corrosion, and Wi-Fi dropouts. AlgaOps prevents false pump teardowns, alarm fatigue, and undetected aeration degradation through **Trust-Gated Diagnostics** + **PBR Process-Auxiliary & Carbon-MRV Assurance** in an **offline-first, strictly read-only retrofit** package.

---

## 2. Four Non-Negotiable Architectural Invariants

1. **The Trust Gate Invariant (`PROP-002`):**
   - Every incoming telemetry window is evaluated by **Layer 1: TrustGuard** *before* any baseline update, Layer 2 Equipment Health check, or mechanical trend regression.
   - If `is_trusted == false`, equipment evaluation **MUST be suppressed**, `outcome` **MUST** be `CHECK_SENSOR`, baselines **MUST NOT** update, and `untrusted_check_equipment` **MUST** equal `0`.
   - All core decision logic lives in a single authoritative **C11 engine** (`algaops-assurance/`). Python and TypeScript never duplicate or bypass C11 TrustGuard decisions.
2. **Strictly Read-Only Plant Retrofit (`PROP-001`):**
   - Zero physical or logical control over pumps, blowers, valves, relays, contactors, or PBR PLCs.
   - ESP32 firmware has zero `esp_mqtt_client_subscribe` calls and zero actuator GPIOs.
   - Mosquitto ACL allows sensor nodes only to publish `telemetry` and `status`; Gateway subscribes read-only.
   - Optional PBR process CSV (`PbrReadonlyCsvSource`) opens files strictly read-only (`rb`) only when `pbr.enabled = true` AND `pbr.permission_confirmed = true`.
3. **Non-Diagnostic Inspection & Safety Boundary (`PROP-009`):**
   - Outputs are strictly technician inspection warnings (`NORMAL`, `CHECK_SENSOR`, `CHECK_EQUIPMENT`, `NOT_EVALUATED`) and read-only inspection hypotheses — **never** certified ISO bearing-defect diagnoses, safety-instrumented interlocks, or unverified energy/$\text{CO}_2$ savings claims.
   - Data provenance **MUST** always be prominently labeled (`DEMO / SYNTHETIC`, `LIVE HARDWARE`, `MIXED: DEMO/SYNTHETIC + LIVE HARDWARE`, or `NO DATA`).
4. **Tamper-Evident Ascon-Hash256 Audit Chain (`PROP-010`):**
   - Every window, decision, alert transition, baseline action, technician feedback, retention archive, and rejected message is committed atomically in SQLite WAL (`synchronous=FULL`) under a cross-process `WriterLock` and linked into a contiguous **Ascon-Hash256 (NIST SP 800-232)** hash chain (`"AlgaOps/audit/v1\x00"`), anchored to external `checkpoints.jsonl`.
   - Always describe this accurately as **tamper-evident** (detects mutation/deletion/truncation below external checkpoints), **not** *tamper-proof*.

---

## 3. Governance, Safety & Frozen Baseline Protection

- **Current Readiness Level:** **TKT 2** (*Technology concept & software/simulation verified on host*). **Never claim TKT 3** until Stage 4B physical hardware-in-the-loop (HIL) validation is formally authorized and executed.
- **Six-Tier Evidence Taxonomy (Never Conflate Tiers):**
  - `E1` — Source Code implementation
  - `E2` — Host automated tests (Windows x86_64) & cross-compilation verification
  - `E3` — Deterministic simulator & labelled synthetic evaluation (`DEMO / SYNTHETIC`)
  - `E4` — Physical ESP32 + ADXL345 + DS18B20 + isolated CT bench execution (**0% / LOCKED**)
  - `E5` — Physical Raspberry Pi 4 ARM64 Linux runtime execution (**0% / LOCKED**)
  - `E6` — Physical pump/aerator rig or partner PBR validation (**0% / LOCKED**)
- **Strict Hardware Safety Lock (Stage 4B Locked):**
  - Never power physical boards, flash ESP32, wire sensors, solder, clamp CTs on AC mains, or claim physical test results without explicit written PO + Lab Safety authorization (`ALGAOPS_STAGE4B_BLOCKER_TRACKER.md`).
- **Frozen Reference Artifacts (SHA-256 Must Remain Bit-Identical Unless PO Authorizes Regeneration):**
  - `var/eval/full_evaluation.json` (v2.1.0, 29 scenarios): `85B6A080752B4531647EEE9667426A4A2DA5840956C4A3DC7FFE1555E6D66A96`
  - `firmware/esp32-sensor-node/build/algaops_sensor_node.bin` (v2.0.0 pre-flash; rebuild with ESP-IDF v5.4 for v2.1.0 spectral emission): `DFDBFF27D20A0FB7EDA59646ADFD884BF09002306DE2BA9AE294F30259158456`
  - `algaops-assurance/libalgaops_aarch64_glibc.so` (v2.1.0 ABI v3, 54 symbols): `315CB77663EB3F2FF875575DBFF008EE1D3A24376954465471FAE99C95B43986`
  - `algaops-assurance/libalgaops_x86_64_glibc.so` (v2.1.0 ABI v3, 54 symbols): `7AC34FE2160C177F81D2D7B0A894301D65DD6A12C35240A12A1B12D916030F97`
- **Git & Dependency Discipline:**
  - Do not run `git commit`, `git push`, `git reset`, or create branches unless explicitly instructed by the user/PO.
  - Do not alter `pyproject.toml`, `package.json`, lockfiles, `policy.default.toml`, or `schemas/*.json` wire contracts without explicit PO approval.

---

## 4. Repository Architecture & Module Map

```text
AlgaOps-Edge-Assurance-HACKATHON/
├── AGENTS.md                                    # This master context & invariant guide
├── GEMINI.md / CLAUDE.md                        # AI engineering discipline rules
├── docs/
│   ├── project/                                 # Proposal, PBR reality analysis, roadmap, dev log & config guide
│   ├── assets/design/                           # 3D renders + AlgaOps_Evolved_Architecture.svg/.png
│   └── *.md                                     # Quickstart, contracts, deployment, firmware & validation docs
├── algaops-assurance/                           # Zero-dependency C11 core library & CLI
│   ├── include/                                 # Public C11 ABI v2 headers (22 integrity flags)
│   ├── src/                                     # TrustGuard, operating_mode, baseline, fixed/zscore/mahalanobis, features (FFT), Ascon-Hash256
│   └── tests/                                   # 16 CTest suites + NIST SP 800-232 KAT vectors
├── firmware/esp32-sensor-node/                  # ESP-IDF v5.4 FreeRTOS firmware
│   ├── components/                              # adxl345 (800 Hz I2C), ds18b20 (1-Wire), current_sensor (ADC CT), node_core, connectivity
│   └── host_test/                               # 7 standalone C host test binaries (35 assertions)
├── gateway/                                     # Python 3.11+ Edge Assurance Service
│   └── algaops_gateway/
│       ├── core/                                # ctypes ABI-checked bridge to libalgaops
│       ├── ingest/                              # MQTT client, strict telemetry_window.v1 parser, idempotency, freshness
│       ├── storage/                             # SQLite WAL, single-writer lock, migrations 0001..0003
│       ├── audit/                               # Canonical JSON, Ascon-Hash256 chain, external checkpoints, DB verifier
│       ├── diagnostics/                         # DecisionRecord, baseline capture, technician feedback
│       ├── analytics/                           # evaluate.py, compare_methods.py, feedback_calibration.py, prognostics.py, pbr_assurance.py
│       ├── doctor.py                            # 8-check lock-free operational & KAT health inspector
│       ├── sources/pbr_readonly_csv.py          # Permission-gated read-only PBR process CSV tailer
│       └── api/                                 # FastAPI routes + SSE bus + strict CSP + static mounts (/ & /3d)
├── dashboard/                                   # Vite + TypeScript offline-first operator UI (CSP-strict, 375px mobile clean)
├── viewer3d/                                    # Dedicated zero-dependency WebGL2 3D Hardware & PBR Digital Twin Viewer
├── simulator/                                   # Deterministic PBR pump/fault signal simulator & 19+ YAML scenarios
├── tools/                                       # verify_evidence.py, analyze_waveform_fft.py, verify_arm64_abi.py, rehearse_deployment.py
└── graphify-out/                                # Queryable codebase knowledge graph
```

---

## 5. Key Commands & Verification Workflow

- **Python Environment (Windows PowerShell):**
  - Always use `.venv\Scripts\python.exe` (configured in `.vscode/settings.json` with `extraPaths`: `gateway`, `gateway/tests`, `simulator`, `tools`, `tests/e2e`).
- **Gateway Read-Only Operational CLI (Safe alongside running gateway):**
  ```powershell
  $env:PYTHONPATH = "gateway;simulator"
  .venv\Scripts\python.exe -m algaops_gateway doctor
  .venv\Scripts\python.exe -m algaops_gateway verify
  .venv\Scripts\python.exe -m algaops_gateway prognostics --hours 24
  .venv\Scripts\python.exe -m algaops_gateway pbr-assurance --hours 24
  .venv\Scripts\python.exe -m algaops_gateway calibrate --min-alerts 5
  .venv\Scripts\python.exe tools\analyze_waveform_fft.py --synthetic-rpm 2900 --fs 800 --n 1024
  ```
- **Full Regression Suite:**
  1. **C11 Core CTest:** `.venv\Lib\site-packages\cmake\data\bin\ctest.exe --test-dir algaops-assurance\build --output-on-failure`
  2. **Firmware Host Binaries:** Run `firmware\esp32-sensor-node\host_test\build\test_*.exe`
  3. **Python Pytest (Unit + Integration + Security + Live E2E):** `.venv\Scripts\python.exe -m pytest -q`
  4. **Dashboard Vitest + Build:** `cd dashboard; npm test -- --run; npm run build`
  5. **Browser Playwright E2E (incl. 3D Viewer & 375px mobile check):** `cd dashboard; npm run e2e`
  6. **Frozen Hash Audit:** `Get-FileHash var/eval/full_evaluation.json, firmware/esp32-sensor-node/build/algaops_sensor_node.bin, algaops-assurance/libalgaops_aarch64_glibc.so, algaops-assurance/libalgaops_x86_64_glibc.so`
