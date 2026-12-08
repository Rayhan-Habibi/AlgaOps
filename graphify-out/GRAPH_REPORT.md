# Graph Report - AlgaOps-Edge-Assurance-HACKATHON  (2026-12-08)

## Corpus Check
- 344 files · ~154,264 words
- Verdict: corpus is large enough that graph structure adds value.
- Unclassified: 64 file(s) not represented in the graph (top: .csv 19, .jsonl 18, (none) 9)

## Summary
- 2952 nodes · 7588 edges · 148 communities (130 shown, 18 thin omitted)
- Extraction: 84% EXTRACTED · 16% INFERRED · 0% AMBIGUOUS · INFERRED: 1193 edges (avg confidence: 0.87)
- Token cost: 0 input · 0 output

## Community Hubs (Navigation)
- Ascon-Hash256 & Audit Chain
- Gateway Config & E2E Harness
- MQTT Ingestion & Node Status
- Single-Writer Lock & CLI
- Gateway Config & Runtime Sim
- Dashboard SSE Event Stream
- Gateway Wiring & Audit Checkpoint
- C11 Core Engine & Alerts
- Gateway: Verify
- Dashboard UI: Package
- Gateway: Mqtt Client
- Dashboard UI: Format
- ESP32 Firmware: Time Sync
- Gateway: Retention
- .Github: Ci
- Gateway: Engine
- ESP32 Firmware: Mqtt Link
- Simulator: Faults
- Gateway: Gwtest
- C11 Core: Csv Reader
- ESP32 Firmware: Adxl345
- ESP32 Firmware: Ds18B20
- Gateway: Repositories
- Gateway: Metrics
- Gateway: Pipeline
- Tools: Verify Evidence
- FastAPI Server & SSE Bus
- Dashboard REST API Client
- ESP32 Telemetry Payload Builder
- Gateway CLI Commands
- C11 Equipment Health Core
- Per-Mode Baseline Builder
- Fixed Threshold Health Method
- Docker Compose Deployment
- Python ctypes Engine Bridge
- Evidence Package Exporter
- ESP32 AC RMS & Sample Window
- ESP32 Sensor Health Tracker
- C11 ABI Info & Engine Tests
- Gateway App & Deployment Rehearsal
- Gateway: Pipeline
- Simulator: Test Faults
- Gateway: Baseline Manager
- Gateway: Test Latency Instrumentation
- Gateway: Hash Chain
- Gateway: Test Retention
- Design Assets: Algaops Gateway Closeup
- Gateway: Libalgaops
- Dashboard UI: Dom
- Gateway: Canonical
- .Github: Firmware
- C11 Core: Test Cross Sensor
- Algaops Gateway Closeup
- Gateway: Pbr Readonly Csv
- Dashboard UI: Types
- C11 Core: Window Policy
- Gateway: Routes Audit
- Gateway: Routes Replay
- Gateway: Routes Status
- C11 Core: Algaops Engine
- C11 Core: Trustguard
- Tools: Measure Dashboard Latency
- Gateway: Routes Analytics
- Simulator: Suspicious Plus Blocking
- ESP32 Firmware: Boot Identity
- Gateway: Routes Export
- C11 Core: Test Trustguard
- C11 Core: Test Features
- C11 Core: Test Operating Mode
- Dashboard UI: Router
- Simulator: Mqtt Publisher
- Gateway: Checkpoint
- Gateway: Test Build Hardening
- Gateway: Libalgaops
- Gateway: Routes Baselines
- ESP32 Firmware: Ring Buffer
- Gateway: Pipeline
- Gateway: Test Audit Tamper
- Simulator: Cli
- Dashboard UI: Tsconfig
- Gateway: Evidence Package
- Gateway: Test Deployment Reproducibility
- Simulator: Scenario
- C11 Core: Test Integration
- Docs: Firmware Esp32
- Simulator: Disconnect Reconnect Replay
- Simulator: Out Of Range Spike
- Tools: Simulate Mqtt Runtime
- Gateway: Idempotency
- Gateway: Readme
- Dashboard UI: Sw
- Gateway: Test Ascon Binding
- Simulator: Equipment Thermal Anomaly
- Simulator: Equipment Vibration Anomaly
- Readme
- Docs: Deployment Raspberry Pi
- Gateway: Events
- Simulator: Non Finite Values
- Simulator: Self Test Failure
- Simulator: Stale Late Delivery
- Simulator: Stuck Vibration
- C11 Core: Cmakelists
- Gemini
- ESP32 Firmware: Test Sequence Counter
- Gateway: Routes Feedback
- Gateway: Verify
- Simulator: Csv Export
- Simulator: Test Determinism
- Simulator: Bad Timestamp
- Simulator: Baseline Modes
- Simulator: Malformed Payload
- Simulator: Missing Packet
- Simulator: Sensor Disagreement
- Simulator: Stuck Temperature
- Algaops Proposal
- Simulator: Duplicate Sequence
- Simulator: Mode Transitions
- Simulator: Normal 8H Replay
- Simulator: Out Of Order Sequence
- C11 Core: Architecture
- Gateway: Feedback
- E2E Tests: Test Evidence Export
- C11 Core: Readme
- Gateway: Static
- Algaops Proposal
- Docs: Validation Protocol
- Docs: Hardware Assembly
- Docs: Metrics Contract
- Simulator: Normal Steady
- Docs: Evidence Verification
- Gateway: Test Runtime Simulation
- Scripts: Run Demo
- Scripts: Test All
- Deploy: Install
- ESP32 Firmware: Idf Component
- ESP32 Firmware: Idf Component
- Scripts: Build All
- Deploy: Build Wheelhouse
- Scripts: Build Firmware
- Gateway: Pyproject
- Simulator: Pyproject

## God Nodes (most connected - your core abstractions)
1. `Pipeline` - 92 edges
2. `AppContext` - 70 edges
3. `h()` - 53 edges
4. `CoreLibrary` - 46 edges
5. `algaops_engine_process()` - 39 edges
6. `Database` - 39 edges
7. `feed()` - 39 edges
8. `Hasher` - 38 edges
9. `verify_database()` - 38 edges
10. `make_doc()` - 36 edges

## Surprising Connections (you probably didn't know these)
- `start_system()` --uses--> `EngineConfig`  [INFERRED]
  tests/e2e/e2e_support.py → gateway/algaops_gateway/config.py
- `sample_window_features()` --calls--> `features_from_counts()`  [INFERRED]
  firmware/esp32-sensor-node/components/node_core/sample_window.c → algaops-assurance/src/features.c
- `ReplayManager` --uses--> `Publisher`  [INFERRED]
  gateway/algaops_gateway/api/routes_replay.py → simulator/algaops_sim/mqtt_publisher.py
- `run()` --calls--> `offline_status()`  [INFERRED]
  gateway/algaops_gateway/api/routes_replay.py → simulator/algaops_sim/mqtt_publisher.py
- `run()` --calls--> `publish_schedule()`  [INFERRED]
  gateway/algaops_gateway/api/routes_replay.py → simulator/algaops_sim/mqtt_publisher.py

## Import Cycles
- 2-file cycle: `gateway/algaops_gateway/api/routes_feedback.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_feedback.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_audit.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_audit.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_replay.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_replay.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_analytics.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_analytics.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_export.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_export.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_history.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_history.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_diagnostics.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_diagnostics.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_baselines.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_baselines.py`
- 2-file cycle: `gateway/algaops_gateway/api/routes_status.py -> gateway/algaops_gateway/api/server.py -> gateway/algaops_gateway/api/routes_status.py`

## Hyperedges (group relationships)
- **AlgaOps Three-Layer Trust-Gated Diagnostics Architecture** — algaops_proposal_trust_gated_diagnostics, algaops_proposal_trustguard, algaops_proposal_equipment_health, algaops_proposal_tamper_evident_log [EXTRACTED 1.00]
- **End-to-End Edge Telemetry to Dashboard Pipeline** — readme_esp32_firmware, readme_gateway_service, algaops_assurance_cmakelists_algaops_shared, readme_operator_dashboard [EXTRACTED 1.00]
- **Core C11 Verification Suites** — algaops_assurance_docs_test_plan_test_trustguard, algaops_assurance_docs_test_plan_test_equipment_health, algaops_assurance_docs_test_plan_test_integration, algaops_assurance_cmakelists_ctest_suites [EXTRACTED 1.00]
- **End-to-End Edge Telemetry, Audit, and Dashboard Flow** — firmware_esp32_sensor_node_main_cmakelists_component, docs_mqtt_contract_telemetry_topic, gateway_readme_ingest_pipeline, gateway_readme_storage_sqlite, docs_evidence_verification_hash_chain, gateway_readme_api_sse, dashboard_index_spa_entry [EXTRACTED 1.00]
- **ESP32 Sensor Node Modular Component Graph** — firmware_esp32_sensor_node_main_cmakelists_component, firmware_esp32_sensor_node_components_adxl345_cmakelists_component, firmware_esp32_sensor_node_components_ds18b20_cmakelists_component, firmware_esp32_sensor_node_components_current_sensor_cmakelists_component, firmware_esp32_sensor_node_components_connectivity_cmakelists_component, firmware_esp32_sensor_node_components_node_core_cmakelists_component, firmware_esp32_sensor_node_components_algaops_features_cmakelists_component [EXTRACTED 1.00]
- **Tamper-Evident Audit, Checkpoint, Export, and Retention Lifecycle** — docs_evidence_verification_hash_chain, docs_evidence_verification_checkpoints, docs_evidence_verification_evidence_bundle, docs_evidence_verification_verify_evidence_tool, docs_evidence_verification_retention_archive_prune, docs_evidence_verification_writer_lock [EXTRACTED 1.00]

## Communities (148 total, 18 thin omitted)

### Community 0 - "Ascon-Hash256 & Audit Chain"
Cohesion: 0.05
Nodes (68): algaops_alert_event_str(), ascon_hash256(), ascon_hash256_final(), ascon_hash256_hex(), ascon_hash256_init(), ascon_hash256_update(), LOADBYTES(), P12() (+60 more)

### Community 1 - "Gateway Config & E2E Harness"
Cohesion: 0.05
Nodes (26): ApiConfig, MqttConfig, system(), Gateway, non_loopback(), _password_file(), start_system(), System (+18 more)

### Community 2 - "MQTT Ingestion & Node Status"
Cohesion: 0.07
Nodes (31): NodeStatus, parse_status(), _int(), _is_int(), _measurement(), NormalizedWindow, f(), fl() (+23 more)

### Community 3 - "Single-Writer Lock & CLI"
Cohesion: 0.09
Nodes (22): main(), _held_message(), lock_path(), _read_holder(), _try_lock(), _unlock(), _write_holder(), WriterLock (+14 more)

### Community 4 - "Gateway Config & Runtime Sim"
Cohesion: 0.10
Nodes (27): _build(), ConfigError, DemoConfig, EngineConfig, GatewayConfig, is_loopback(), load_config(), LoggingConfig (+19 more)

### Community 5 - "Dashboard SSE Event Stream"
Cohesion: 0.07
Nodes (28): saveToken(), storedToken(), EventStream, EventStreamOptions, GatewayEvent, StreamState, TYPES, GatewayStatus (+20 more)

### Community 6 - "Gateway Wiring & Audit Checkpoint"
Cohesion: 0.08
Nodes (16): load_library(), Database, _migration_scripts(), now_ms(), _split_sql(), clock(), db(), legacy_policy() (+8 more)

### Community 7 - "C11 Core Engine & Alerts"
Cohesion: 0.16
Nodes (34): alert_update(), algaops_baselines_from_csv(), algaops_engine_clear_baseline(), algaops_engine_config_default(), algaops_engine_create(), algaops_engine_destroy(), algaops_engine_get_baseline(), algaops_engine_process() (+26 more)

### Community 8 - "Gateway: Verify"
Cohesion: 0.08
Nodes (16): _archive_event(), _Archives, _is_int(), Issue, _Issues, _object(), _read_archives(), _ref() (+8 more)

### Community 9 - "Dashboard UI: Package"
Cohesion: 0.05
Nodes (32): OUTCOMES, ROOT, ROUTES, LatencyWindow, packets, timeoutMs, ROUTES, description (+24 more)

### Community 10 - "Gateway: Mqtt Client"
Cohesion: 0.11
Nodes (15): MqttIngest, broker(), DevBroker, free_port(), wait_for(), count(), live(), now_doc() (+7 more)

### Community 11 - "Dashboard UI: Format"
Cohesion: 0.14
Nodes (29): Alert, Decision, Outcome, eventLog(), line(), LogEntry, feedbackButtons(), statusCard() (+21 more)

### Community 13 - "Gateway: Retention"
Cohesion: 0.09
Nodes (11): archive(), cutoff_for(), _fsync(), plan_prune(), plan_snapshot(), PruneJob, PrunePlan, run() (+3 more)

### Community 14 - ".Github: Ci"
Cohesion: 0.07
Nodes (36): name, runs-on, steps, name, runs-on, steps, ALGAOPS_BROWSER_CHANNEL, ALGAOPS_PYTHON (+28 more)

### Community 15 - "Gateway: Engine"
Cohesion: 0.11
Nodes (10): baselines_from_csv(), _flatten(), load_policy(), Policy, replay_csv(), CoreLibrary, cli_path(), golden_rows() (+2 more)

### Community 16 - "ESP32 Firmware: Mqtt Link"
Cohesion: 0.07
Nodes (19): mqtt_link_connected(), mqtt_link_disconnects(), mqtt_link_epoch(), mqtt_link_publish(), mqtt_link_start(), mqtt_link_wait_ack(), on_event(), time_sync_get_base() (+11 more)

### Community 17 - "Simulator: Faults"
Cohesion: 0.17
Nodes (17): apply_sensor_faults(), build_events(), _malformed(), PublishEvent, _sensor(), _telemetry(), build_payload(), status_payload() (+9 more)

### Community 18 - "Gateway: Gwtest"
Cohesion: 0.12
Nodes (20): Clock, feed(), last_decision(), make_doc(), payload(), _vib(), test_labels_never_reach_the_pipeline(), test_rejected_message_on_node_topic_creates_check_sensor() (+12 more)

### Community 19 - "C11 Core: Csv Reader"
Cohesion: 0.16
Nodes (25): csv_reader_close(), csv_reader_line(), csv_reader_next(), csv_reader_next_window(), csv_reader_open(), is_empty_line(), is_header_line(), map_header() (+17 more)

### Community 20 - "ESP32 Firmware: Adxl345"
Cohesion: 0.13
Nodes (23): adxl345_close(), adxl345_open(), adxl345_read_fifo(), adxl345_self_test(), configure(), adxl345_data_format(), adxl345_decode_xyz(), adxl345_fifo_ctl_stream() (+15 more)

### Community 21 - "ESP32 Firmware: Ds18B20"
Cohesion: 0.12
Nodes (21): ds18b20_config_byte(), ds18b20_conversion_ms(), ds18b20_crc8(), ds18b20_data_status_str(), ds18b20_decode(), ds18b20_resolution_from_config(), ds18b20_close(), ds18b20_conversion_time_ms() (+13 more)

### Community 22 - "Gateway: Repositories"
Cohesion: 0.13
Nodes (23): packets(), fn(), activate_baseline(), active_baselines(), close_alert(), current_open_alert(), DuplicateWindow, get_baseline() (+15 more)

### Community 23 - "Gateway: Metrics"
Cohesion: 0.14
Nodes (16): _drop_logged(), evaluate(), _false_alarm_windows(), _flagged(), _rate(), summarize(), Confusion, latency_stats() (+8 more)

### Community 24 - "Gateway: Pipeline"
Cohesion: 0.13
Nodes (7): DecisionRecord, fn(), insert_diagnostic(), insert_ingest_log(), set_diagnostic_audit_seq(), test_transaction_rollback(), test_window_uniqueness_constraint()

### Community 25 - "Tools: Verify Evidence"
Cohesion: 0.11
Nodes (20): cli(), cli_evidence(), kat_vectors(), test_both_verifiers_reject_tampering(), test_fast_path_equals_reference_on_random_input(), test_independent_ascon_matches_nist_kat(), test_independent_verifier_accepts_cli_evidence(), test_main_exit_codes() (+12 more)

### Community 26 - "FastAPI Server & SSE Bus"
Cohesion: 0.08
Nodes (4): create_app(), require_token(), StorageConfig, api()

### Community 27 - "Dashboard REST API Client"
Cohesion: 0.13
Nodes (17): api, ApiClient, ApiError, buildUrl(), ClientOptions, Query, Baseline, CaptureSession (+9 more)

### Community 28 - "ESP32 Telemetry Payload Builder"
Cohesion: 0.14
Nodes (21): node_self_test_str(), jb_num(), jb_printf(), jb_triple(), node_id_valid(), plain_ascii(), status_payload_build(), telemetry_payload_build() (+13 more)

### Community 29 - "Gateway CLI Commands"
Cohesion: 0.14
Nodes (17): _cfg(), cmd_baseline(), cmd_devbroker(), cmd_evaluate(), cmd_export(), cmd_policy(), cmd_prune(), cmd_replay() (+9 more)

### Community 30 - "C11 Equipment Health Core"
Cohesion: 0.18
Nodes (16): equipment_health_default_config(), equipment_health_evaluate(), equipment_health_init(), equipment_health_load_baseline(), make_record(), make_trusted_result(), make_untrusted_result(), test_deterministic_results() (+8 more)

### Community 31 - "Per-Mode Baseline Builder"
Cohesion: 0.14
Nodes (17): health_methods_default_config(), alga_baseline_builder_add(), alga_baseline_builder_add_window(), alga_baseline_builder_finish(), alga_baseline_builder_init(), alga_baseline_validate(), alga_feature_name(), alga_window_features() (+9 more)

### Community 32 - "Fixed Threshold Health Method"
Cohesion: 0.09
Nodes (14): algaops_method_str(), health_fixed(), health_method_reset(), health_chi2_999(), health_mahalanobis(), health_method_parse(), health_method_str(), health_z() (+6 more)

### Community 33 - "Docker Compose Deployment"
Cohesion: 0.07
Nodes (28): context, dockerfile, configs, gateway_toml, mosquitto_main, source, target, build (+20 more)

### Community 34 - "Python ctypes Engine Bridge"
Cohesion: 0.16
Nodes (10): NodeEngine, AlgaDecision, CoreError, test_config_roundtrip_and_errors(), test_engine_process_tick_malformed(), test_features_nan_mapping(), test_policy_hash_is_stable_and_sensitive(), test_policy_unknown_key_rejected() (+2 more)

### Community 35 - "Evidence Package Exporter"
Cohesion: 0.10
Nodes (12): build_bundle(), ExportScope, _jsonl(), _GatewayGoesOn, make_bundle(), _rewrite(), test_bundle_contents_and_manifest(), test_checkpoints_appended_during_the_export_are_left_out() (+4 more)

### Community 36 - "ESP32 AC RMS & Sample Window"
Cohesion: 0.16
Nodes (20): current_sensor_take_window(), sample_task(), ac_rms_add(), ac_rms_error(), ac_rms_reset(), ac_rms_result(), room(), sample_window_add() (+12 more)

### Community 37 - "ESP32 Sensor Health Tracker"
Cohesion: 0.19
Nodes (24): node_fault_name(), sensor_health_accel_absent(), sensor_health_accel_bus_error(), sensor_health_accel_ok(), sensor_health_accel_overrun(), sensor_health_accel_usable(), sensor_health_current_adc_error(), sensor_health_current_clipped() (+16 more)

### Community 38 - "C11 ABI Info & Engine Tests"
Cohesion: 0.14
Nodes (19): algaops_abi_info(), algaops_version(), check_invariants(), collect_cb(), flag_by_name(), golden_cb(), make_v2(), policy_like_config() (+11 more)

### Community 39 - "Gateway App & Deployment Rehearsal"
Cohesion: 0.12
Nodes (8): GatewayApp, test_full_deployment_rehearsal(), test_failure_broker_offline_graceful(), test_gateway_app_lifecycle_and_api(), gateway(), log(), rehearse_deployment(), stage_rehearsal_environment()

### Community 40 - "Gateway: Pipeline"
Cohesion: 0.17
Nodes (9): CheckpointWriter, Pipeline, pipeline(), start(), test_warm_start_restores_sequence_state(), offline(), rpipe(), test_daily_run_on_the_worker_prunes_in_batches_between_messages() (+1 more)

### Community 41 - "Simulator: Test Faults"
Cohesion: 0.14
Nodes (14): docs(), stream(), test_disconnect_buffers_and_flushes_in_order(), test_duplicates_exact_and_conflicting(), test_equipment_anomaly_labels_only_when_running(), test_frozen_vibration_has_zero_p2p(), test_missing_packets_leave_sequence_gaps(), test_reorder_swaps_delivery() (+6 more)

### Community 42 - "Gateway: Baseline Manager"
Cohesion: 0.17
Nodes (10): AlgaBaseline, AlgaWindow, baseline_to_stats(), BaselineCapture, CaptureSession, mode_index(), parse_stats(), stats_json() (+2 more)

### Community 43 - "Gateway: Test Latency Instrumentation"
Cohesion: 0.12
Nodes (15): build_baselines(), run_scenario(), _sim(), SimClock, PipelineStats, baselines(), test_fault_scenarios_are_detected(), test_scenario_invariants() (+7 more)

### Community 44 - "Gateway: Hash Chain"
Cohesion: 0.16
Nodes (7): Hasher, AuditChain, AuditEvent, iter_events(), test_chain_link_matches_independent_implementation(), test_append_commit_rollback(), test_unknown_event_type_rejected()

### Community 45 - "Gateway: Test Retention"
Cohesion: 0.17
Nodes (18): archive_events(), counts(), csv_ids(), expected_removal(), export(), history(), ids(), jsonl_ids() (+10 more)

### Community 46 - "Design Assets: Algaops Gateway Closeup"
Cohesion: 0.10
Nodes (25): Equipment Health Baseline Diagnostics, AlgaOps Edge Gateway Close-Up 3D Render, Local Dashboard UI (Vibration RMS, Event Log, Technician Feedback), TrustGuard Packet Status (Valid/Late/Duplicate/Lost), PBR Monitoring / PLC (Never Commanded by AlgaOps), Optional Performance / Energy Module, Raspberry Pi 4 Model B Edge Gateway, Safety Boundary (Read-Only, No PLC Control) (+17 more)

### Community 47 - "Gateway: Libalgaops"
Cohesion: 0.11
Nodes (8): AbiMismatch, AlgaAbiInfo, AlgaBaselineBuilder, AlgaMethodResult, AsconHash256Ctx, _candidate_paths(), find_library(), test_failure_c_library_missing()

### Community 48 - "Dashboard UI: Dom"
Cohesion: 0.21
Nodes (21): MethodComparison, ReplayJob, ScenarioInfo, ScenarioResult, confusionRow(), methodComparisonTable(), mountBaselines(), mountExport() (+13 more)

### Community 49 - "Gateway: Canonical"
Cohesion: 0.15
Nodes (12): canonical_bytes(), canonical_json(), CanonicalError, _check(), finite_or_none(), _outcome(), test_finite_or_none(), test_float_repr_is_shortest_round_trip() (+4 more)

### Community 50 - ".Github: Firmware"
Cohesion: 0.08
Nodes (24): name, runs-on, steps, strategy, jobs, esp-idf, idf, name (+16 more)

### Community 51 - "C11 Core: Test Cross Sensor"
Cohesion: 0.16
Nodes (10): cross_sensor_default_config(), operating_mode_default_config(), cross_sensor_check(), cross_sensor_init(), enabled(), test_ct_clamp_off_flagged_after_grace(), test_detached_accelerometer_flagged_immediately(), test_disabled_or_no_current() (+2 more)

### Community 52 - "Algaops Gateway Closeup"
Cohesion: 0.12
Nodes (24): Stage 2: Equipment Health (Baseline per State: OFF/Start-up/Steady, RMS, P-P, Band Energy), Local Assurance Dashboard Monitor (TrustScore, Alarm, Hash Chain Status, Vibration RMS Chart, Event Log, Feedback), Existing PBR Monitoring / PLC (Read-Only Optional CSV/API, Never Commanded by AlgaOps), Stage 4 (Optional): Performance / Energy (Only if Flow, CO2, Energy Valid and Permitted), AlgaOps Edge Gateway and Dashboard 3D Close-Up Render, Raspberry Pi 4 Model B Edge Gateway Unit, Safety Boundary (Technician Review Only, No PLC/PBR Commands, No Auto-Control, Offline-First), Stage 3: Tamper-Evident Trail (SQLite + ASCON Hash Chain, Evidence Package Export, Technician Feedback) (+16 more)

### Community 53 - "Gateway: Pbr Readonly Csv"
Cohesion: 0.13
Nodes (6): gen(), export_csv(), PbrReadonlyCsvSource, test_requires_permission(), test_rotation_restarts(), test_tails_rows_without_modifying_the_file()

### Community 54 - "Dashboard UI: Types"
Cohesion: 0.17
Nodes (19): ConfusionDict, DataSource, EvaluationReport, MethodResult, Mode, Trend, TrendPoint, VerificationIssue (+11 more)

### Community 55 - "C11 Core: Window Policy"
Cohesion: 0.24
Nodes (15): window_policy_default_config(), capacity(), push_slot(), window_policy_completeness(), window_policy_init(), window_policy_low_completeness(), window_policy_record(), window_policy_tick() (+7 more)

### Community 56 - "Gateway: Routes Audit"
Cohesion: 0.15
Nodes (10): audit_events(), audit_status(), audit_verify(), run_verification(), get_diagnostic(), list_diagnostics(), trend(), windows() (+2 more)

### Community 57 - "Gateway: Routes Replay"
Cohesion: 0.15
Nodes (9): job(), _mgr(), ReplayIn, ReplayManager, run(), run(), run(), scenarios() (+1 more)

### Community 58 - "Gateway: Routes Status"
Cohesion: 0.17
Nodes (14): data_label(), health(), node(), node_summary(), nodes(), _now(), pbr_context(), ready() (+6 more)

### Community 59 - "C11 Core: Algaops Engine"
Cohesion: 0.17
Nodes (17): algaops_config_get_number(), algaops_config_get_string(), algaops_config_key_count(), algaops_config_key_is_string(), algaops_config_key_name(), algaops_config_load_file(), algaops_config_set_number(), algaops_config_set_string() (+9 more)

### Community 60 - "C11 Core: Trustguard"
Cohesion: 0.19
Nodes (14): append_explanation_v(), boot_remember(), boot_seen(), temp_capacity(), trustguard_add_flag(), trustguard_blocking_flags(), trustguard_finalize(), trustguard_flag_name() (+6 more)

### Community 61 - "Tools: Measure Dashboard Latency"
Cohesion: 0.15
Nodes (9): build_app(), main(), populate(), free_port(), get_json(), main(), measure(), post_json() (+1 more)

### Community 62 - "Gateway: Routes Analytics"
Cohesion: 0.13
Nodes (8): compare_methods(), evaluation(), EvaluationIn, EvaluationManager, methods(), _mgr(), run_evaluation(), test_security_headers_and_no_control_routes()

### Community 63 - "Simulator: Suspicious Plus Blocking"
Cohesion: 0.10
Nodes (20): description, duration_windows, equipment_faults, end, factor, ramp_windows, start, type (+12 more)

### Community 64 - "ESP32 Firmware: Boot Identity"
Cohesion: 0.11
Nodes (3): boot_identity_init(), reset_reason_str(), current_sensor_start()

### Community 65 - "Gateway: Routes Export"
Cohesion: 0.15
Nodes (10): create_evidence(), csv_download(), download(), evidence(), EvidenceIn, export_dir(), jsonl_download(), gen() (+2 more)

### Community 66 - "C11 Core: Test Trustguard"
Cohesion: 0.32
Nodes (14): trustguard_default_config(), trustguard_init(), trustguard_validate(), make_record(), test_duplicate_sequence(), test_init_and_reset(), test_missing_sequence(), test_non_finite() (+6 more)

### Community 67 - "C11 Core: Test Features"
Cohesion: 0.20
Nodes (12): band_power_axis(), features_band_rms(), features_fft(), features_from_counts(), features_spectral_supported(), is_pow2(), test_band_rms_of_sine(), test_extreme_values_exact() (+4 more)

### Community 68 - "C11 Core: Test Operating Mode"
Cohesion: 0.18
Nodes (11): algaops_mode_str(), operating_mode_hysteresis(), operating_mode_init(), operating_mode_str(), operating_mode_update(), enabled_cfg(), test_current_preferred_when_present(), test_disabled_is_single_steady_mode() (+3 more)

### Community 69 - "Dashboard UI: Router"
Cohesion: 0.18
Nodes (12): PacketCounts, packetStatusLegend(), ROWS, cls(), SeqItem, sequenceGapChart(), mountIntegrity(), Packets (+4 more)

### Community 70 - "Simulator: Mqtt Publisher"
Cohesion: 0.16
Nodes (7): cmd_publish(), offline_status(), publish_schedule(), Publisher, _run(), run(), _scenario()

### Community 71 - "Gateway: Checkpoint"
Cohesion: 0.22
Nodes (11): Checkpoint, checkpoint_file_size(), CheckpointFile, iter_checkpoint_file(), iter_db_checkpoints(), read_checkpoint_file(), read_db_checkpoints(), test_file_read_up_to_an_earlier_size() (+3 more)

### Community 72 - "Gateway: Test Build Hardening"
Cohesion: 0.15
Nodes (7): test_aarch64_elf_abi_exported_symbols(), test_cmakelists_header_shadowing_hardening(), test_deployment_script_hardening(), test_x86_64_elf_abi_exported_symbols(), main(), verify_arm64_elf(), verify_elf_library()

### Community 75 - "Gateway: Routes Baselines"
Cohesion: 0.19
Nodes (9): activate(), cancel_capture(), capture_status(), CaptureIn, import_csv(), ImportIn, list_baselines(), retire() (+1 more)

### Community 76 - "ESP32 Firmware: Ring Buffer"
Cohesion: 0.35
Nodes (12): ring_buffer_clear(), ring_buffer_count(), ring_buffer_full(), ring_buffer_init(), ring_buffer_peek(), ring_buffer_pop(), ring_buffer_push(), slot() (+4 more)

### Community 77 - "Gateway: Pipeline"
Cohesion: 0.23
Nodes (5): fn(), fn(), test_capture_activate_changes_decisions(), test_capture_skips_untrusted_windows(), test_retire_clears_engine_baseline()

### Community 78 - "Gateway: Test Audit Tamper"
Cohesion: 0.23
Nodes (13): kinds(), test_checkpoint_hash_mismatch(), test_deleted_decision_row(), test_deleted_event(), test_edited_indexed_column(), test_edited_window_row(), test_inserted_unaudited_row(), test_modified_event_payload() (+5 more)

### Community 79 - "Simulator: Cli"
Cohesion: 0.27
Nodes (10): cmd_export_csv(), cmd_generate(), cmd_labels(), cmd_list(), cmd_show(), main(), list_scenarios(), load_scenario() (+2 more)

### Community 80 - "Dashboard UI: Tsconfig"
Cohesion: 0.13
Nodes (14): compilerOptions, isolatedModules, lib, module, moduleResolution, noFallthroughCasesInSwitch, noImplicitReturns, noUnusedLocals (+6 more)

### Community 81 - "Gateway: Evidence Package"
Cohesion: 0.18
Nodes (3): _BundleWriter, _csv(), _Member

### Community 82 - "Gateway: Test Deployment Reproducibility"
Cohesion: 0.19
Nodes (5): test_gateway_example_toml_validity(), test_mosquitto_configuration_hardening(), test_dashboard_bundle_references_nothing_outside_the_gateway(), check(), main()

### Community 83 - "Simulator: Scenario"
Cohesion: 0.23
Nodes (7): AssetModel, _fault(), FaultSpec, from_dict(), _running_state(), ScenarioError, test_invalid_scenarios()

### Community 84 - "C11 Core: Test Integration"
Cohesion: 0.33
Nodes (9): make_record(), setup_pipeline(), test_malformed_input_safe(), test_missing_packet_not_blocking(), test_suspicious_plus_blocking_yields_check_sensor(), test_trusted_anomaly_produces_check_equipment(), test_trusted_normal_produces_normal(), test_untrusted_data_produces_check_sensor() (+1 more)

### Community 85 - "Docs: Firmware Esp32"
Cohesion: 0.24
Nodes (13): ESP32 FreeRTOS Tasks (accel, temp, ct, publish), ESP32 Sensor-Node Firmware Guide, ESP-IDF Project algaops_sensor_node (v2.0.0), adxl345 ESP-IDF Component (adxl345.c, adxl345_convert.c), algaops_features Shared C Core Component (features.c), connectivity ESP-IDF Component (Wi-Fi, MQTT, SNTP, Boot ID), current_sensor Optional CT ADC Component, ds18b20 1-Wire Temperature Component (+5 more)

### Community 86 - "Simulator: Disconnect Reconnect Replay"
Cohesion: 0.15
Nodes (12): description, duration_windows, name, network, at, buffer_capacity, end, flush_interval_ms (+4 more)

### Community 87 - "Simulator: Out Of Range Spike"
Cohesion: 0.15
Nodes (12): description, duration_windows, name, schema, seed, sensor_faults, delta_c, end (+4 more)

### Community 88 - "Tools: Simulate Mqtt Runtime"
Cohesion: 0.18
Nodes (4): _get_mosquitto_exe(), _get_passwd_exe(), log(), main()

### Community 89 - "Gateway: Idempotency"
Cohesion: 0.29
Nodes (3): IdempotencyGuard, test_guard_lru(), test_guard_warm_from_db()

### Community 90 - "Gateway: Readme"
Cohesion: 0.20
Nodes (12): AlgaOps Assurance Dashboard SPA Entry (index.html), Docker Compose Containerized Deployment, Fail-Closed API Token and Loopback Default Binding, Raspberry Pi Deployment Guide, Retention Archive-Then-Prune Lifecycle, Single-Writer Database Lock (algaops.db.writer.lock), Labelled Synthetic Evaluation CLI (17 Scenarios + 8h Normal), FastAPI Local HTTP API, SSE Bus and Strict CSP (+4 more)

### Community 91 - "Dashboard UI: Sw"
Cohesion: 0.18
Nodes (5): ExtendableEvt, FetchEvt, SHELL, sw, SwScope

### Community 92 - "Gateway: Test Ascon Binding"
Cohesion: 0.21
Nodes (8): load_kats(), test_c_and_python_agree_on_random_messages(), test_incremental_equals_one_shot_on_random_pieces(), test_incremental_hash_object(), test_kat_vectors_c_binding(), test_kat_vectors_incremental_every_split(), test_kat_vectors_independent_python(), test_link_rejects_seq_zero()

### Community 93 - "Simulator: Equipment Thermal Anomaly"
Cohesion: 0.17
Nodes (11): description, duration_windows, equipment_faults, delta_c, end, ramp_windows, start, type (+3 more)

### Community 94 - "Simulator: Equipment Vibration Anomaly"
Cohesion: 0.17
Nodes (11): description, duration_windows, equipment_faults, end, factor, ramp_windows, start, type (+3 more)

### Community 95 - "Readme"
Cohesion: 0.18
Nodes (8): ESP32 Sensor Node (ADXL345, DS18B20, optional CT), Microalgae Photobioreactor (PBR) Auxiliary Pump/Blower, TKT 2 to TKT 3 Proof-of-Concept & Engineering KPIs, Deterministic Sensor Simulator & 19 Synthetic Scenarios, ESP32 ESP-IDF Sensor Node Firmware (800 Hz Sampling, MQTT QoS 1), TKT 2 Evidence Status, Synthetic Evaluation & Known Limitations, Edge Gateway Service (Python/FastAPI/SQLite WAL/Mosquitto), Operator Web Dashboard (Vite + TypeScript + SSE)

### Community 96 - "Docs: Deployment Raspberry Pi"
Cohesion: 0.18
Nodes (9): Local Chrony SNTP Time Service for Offline Nodes, Offline/Online Raspberry Pi Installer (install.sh & wheelhouse), Per-Node Mosquitto Password Auth and Topic ACL, Monotonic-Clock Bounded Window Buffer (256 Windows), Reorder (OUT_OF_ORDER_SEQ) and Delay (STALE) Detection Rates, Node Sensor and Transport Fault Flags (CHECK_SENSOR), MQTT Contract (v1) Read-Only Telemetry Protocol, Retained Node Status and Last-Will Topic (+1 more)

### Community 98 - "Simulator: Non Finite Values"
Cohesion: 0.18
Nodes (10): description, duration_windows, name, schema, seed, sensor_faults, end, field (+2 more)

### Community 99 - "Simulator: Self Test Failure"
Cohesion: 0.18
Nodes (10): description, duration_windows, name, schema, seed, sensor_faults, end, faults (+2 more)

### Community 100 - "Simulator: Stale Late Delivery"
Cohesion: 0.18
Nodes (10): description, duration_windows, name, network, delay_ms, end, start, type (+2 more)

### Community 101 - "Simulator: Stuck Vibration"
Cohesion: 0.18
Nodes (10): description, duration_windows, name, schema, seed, sensor_faults, end, mode (+2 more)

### Community 102 - "C11 Core: Cmakelists"
Cohesion: 0.27
Nodes (8): algaops CLI Executable Target (src/main.c), algaops_core Static C11 Library Target, algaops_shared Shared Library Target (ctypes DLL/SO), CMake Project AlgaOpsAssurance v2.0.0 (ISO C11), v2 C11 Core Modules (operating_mode, cross_sensor, mahalanobis, ascon_hash256, audit_chain), AlgaOps v1 C11 Core Origin (Rayhan-Habibi/AlgaOps, MIT), Vendored ascon-c Ascon-Hash256 Reference (CC0 1.0), Third-Party Notices & License Inventory

### Community 103 - "Gemini"
Cohesion: 0.20
Nodes (5): NIST SP 800-232 Ascon-Hash256 Standard, Ascon-Hash256 Known-Answer Test Vectors (Count 1-130, 1025), CLAUDE.md Coding Agent Invariants & Workspace Layout, Eight-Phase Task Execution Protocol (A-H), GEMINI.md Master Project Engineering Instructions

### Community 104 - "ESP32 Firmware: Test Sequence Counter"
Cohesion: 0.31
Nodes (6): sequence_counter_init(), sequence_counter_next(), sequence_distance(), test_rfc1982_distance(), test_starts_at_one_and_increments(), test_wraps_after_uint32_max()

### Community 105 - "Gateway: Routes Feedback"
Cohesion: 0.24
Nodes (4): FeedbackIn, get_alert(), list_alerts(), post_feedback()

### Community 106 - "Gateway: Verify"
Cohesion: 0.20
Nodes (6): verify_database(), test_an_appended_archive_event_is_listed_for_the_auditor(), run(), test_chain_issues_are_listed_before_row_issues(), test_feedback_recorded_and_audited(), test_full_run_verifies()

### Community 107 - "Simulator: Csv Export"
Cohesion: 0.36
Nodes (6): event_row(), export_csv(), _num(), rows(), test_export_columns_and_synthetic_header(), test_redeliveries_dropped_and_malformed_rows()

### Community 108 - "Simulator: Test Determinism"
Cohesion: 0.27
Nodes (5): read_fixture(), rebase_fixture(), test_committed_fixture_matches_generator(), test_live_mode_rebases_time_and_boot(), test_stream_is_deterministic()

### Community 109 - "Simulator: Bad Timestamp"
Cohesion: 0.20
Nodes (9): description, duration_windows, name, network, at, offset_ms, type, schema (+1 more)

### Community 110 - "Simulator: Baseline Modes"
Cohesion: 0.20
Nodes (9): baseline, description, duration_windows, name, schedule, at, state, schema (+1 more)

### Community 111 - "Simulator: Malformed Payload"
Cohesion: 0.20
Nodes (9): description, duration_windows, name, network, at, kind, type, schema (+1 more)

### Community 112 - "Simulator: Missing Packet"
Cohesion: 0.20
Nodes (9): description, duration_windows, name, network, count, start, type, schema (+1 more)

### Community 113 - "Simulator: Sensor Disagreement"
Cohesion: 0.20
Nodes (9): description, duration_windows, name, schema, seed, sensor_faults, end, start (+1 more)

### Community 114 - "Simulator: Stuck Temperature"
Cohesion: 0.20
Nodes (9): description, duration_windows, name, schema, seed, sensor_faults, end, start (+1 more)

### Community 115 - "Algaops Proposal"
Cohesion: 0.22
Nodes (7): AlgaOps Core Test Plan & Verification Matrix (24 v1 Tests), Core Synthetic CSV Datasets (baseline_normal & 4 scenarios), PT Algatek Karbon Nusantara (Prospective Validation Partner), AlgaOps Assurance Hackathon DeepTech 2026 Proposal, Layer 2: Equipment Health Diagnostics, ITB Muara Karang PBR Feasibility & Business Model Studies (2026), Archived Proposal Copy (assets/proposal/AlgaOps_Proposal.md)

### Community 116 - "Simulator: Duplicate Sequence"
Cohesion: 0.22
Nodes (8): description, duration_windows, name, network, at, type, schema, seed

### Community 117 - "Simulator: Mode Transitions"
Cohesion: 0.22
Nodes (8): description, duration_windows, name, schedule, at, state, schema, seed

### Community 118 - "Simulator: Normal 8H Replay"
Cohesion: 0.22
Nodes (8): description, duration_windows, name, schedule, at, state, schema, seed

### Community 119 - "Simulator: Out Of Order Sequence"
Cohesion: 0.22
Nodes (8): description, duration_windows, name, network, at, type, schema, seed

### Community 120 - "C11 Core: Architecture"
Cohesion: 0.32
Nodes (7): 13 CTest Unit/Integration Suites & 3 CLI Smoke Tests, AlgaOps Core Architecture & Design Spec (v1.0.0), Sequential Trust-Gate Pipeline (csv_reader -> TrustGuard -> Equipment Health), TrustGuard Five Integrity Checks & Blocking Flags, test_equipment_health.c Suite (EH-01 to EH-08), test_integration.c Suite (INT-01 to INT-06), test_trustguard.c Suite (TG-01 to TG-10)

### Community 121 - "Gateway: Feedback"
Cohesion: 0.46
Nodes (4): Feedback, FeedbackError, validate_feedback(), test_validation()

### Community 122 - "E2E Tests: Test Evidence Export"
Cohesion: 0.46
Nodes (5): export(), standalone(), test_edited_bundle_is_rejected(), test_full_bundle_verifies_independently(), test_node_scoped_bundle_holds_only_that_node()

### Community 123 - "C11 Core: Readme"
Cohesion: 0.29
Nodes (7): algaops_types.h Fixed-Size Zero-Heap Data Contract, csv_reader Line-Oriented Validating Parser, Core CSV Input Schema (timestamp_ms, sequence_id, vibration_rms_g, temperature_c), Preliminary TrustGuard & Equipment Health Threshold Defaults, AlgaOps Assurance Core README (v1 Scope & v2 Note), Diagnostic Outcomes (NORMAL, CHECK_SENSOR, CHECK_EQUIPMENT, NOT_EVALUATED), AlgaOps Root Repository Documentation

### Community 125 - "Algaops Proposal"
Cohesion: 0.33
Nodes (6): IoTRepair & CurrentSense Sensor Fault Detection Literature, Raspberry Pi 4 Offline-First Edge Gateway, Layer 3: Tamper-Evident Audit Log (ASCON + SQLite), Layer 1: TrustGuard Data Integrity, Independent Evidence Bundle Verifier (tools/verify_evidence.py), Vendored pyascon Hash Reference (CC0 1.0)

### Community 126 - "Docs: Validation Protocol"
Cohesion: 0.33
Nodes (5): Evidence Bundle Zip and SHA-ASCON256SUMS Manifest, Independent Pure-Python Evidence Verifier (tools/verify_evidence.py), Standalone C Core CLI (algaops), Fixed Limits vs Z-Score vs Mahalanobis Method Comparison, Real Hardware Validation Protocol (Phases 0-5)

### Community 127 - "Docs: Hardware Assembly"
Cohesion: 0.33
Nodes (5): Sensor Node Hardware Assembly Guide, Rigid Accelerometer and Casing Thermal Probe Mounting, ESP32 Sensor Wiring (I2C ADXL345, 1-Wire DS18B20, ADC1 CT), Three-Pump Synthetic Demo Scenarios (sim-pump-01..03), Synthetic Quickstart and Local Demo Guide

### Community 128 - "Docs: Metrics Contract"
Cohesion: 0.40
Nodes (6): Episode Detection Rate (EDR, DEC-001), Operator False Alert Rate (fp_alert_8h, DEC-003) vs Window Noise, Gap Logging Rate (GLR) vs Gap-Record-to-Drop Ratio, End-to-End Latency Contract (T1-T5, display_ms <= 2s, DEC-002), Raw Window Recall and Unfiltered FN Windows Policy, AlgaOps Metric Contract Specification v1.1.0

### Community 129 - "Simulator: Normal Steady"
Cohesion: 0.33
Nodes (5): description, duration_windows, name, schema, seed

### Community 130 - "Docs: Evidence Verification"
Cohesion: 0.40
Nodes (4): External and Database Tamper-Evident Checkpoints (DEC-005), Ascon-Hash256 Append-Only Audit Chain (NIST SP 800-232), QoS 1 Persistent Session and Post-Commit Manual Ack, Single-Worker Ingest Pipeline and ABI-Checked C11 Core

### Community 132 - "Scripts: Run Demo"
Cohesion: 0.40
Nodes (3): NODES, PYTHONPATH, run_demo.sh script

### Community 133 - "Scripts: Test All"
Cohesion: 0.50
Nodes (4): NAMES, RESULTS, test_all.sh script, stage()

### Community 134 - "Deploy: Install"
Cohesion: 0.83
Nodes (3): new_secret(), install.sh script, step()

### Community 135 - "ESP32 Firmware: Idf Component"
Cohesion: 0.50
Nodes (3): dependencies, espressif/onewire_bus, idf

## Knowledge Gaps
- **40 isolated node(s):** `algaops-gateway`, `PYTHONPATH`, `NODES`, `NAMES`, `RESULTS` (+35 more)
  These have ≤1 connection - possible missing edges or undocumented components. (Counts symbols only; 911 node(s) total have ≤1 connection when file, concept and rationale nodes are included.)
- **18 thin communities (<3 nodes) omitted from report** — run `graphify query` to explore isolated nodes.

## Suggested Questions
_Questions this graph is uniquely positioned to answer:_

- **Why does `generate_stream()` connect `Simulator: Faults` to `Simulator: Mqtt Publisher`, `Simulator: Test Faults`, `Dashboard UI: Format`, `Simulator: Csv Export`, `Simulator: Test Determinism`, `Simulator: Cli`, `Gateway: Engine`, `Gateway: Gwtest`, `Gateway: Routes Replay`, `Tools: Measure Dashboard Latency`?**
  _High betweenness centrality (0.047) - this node is a cross-community bridge._
- **Are the 25 inferred relationships involving `Pipeline` (e.g. with `GatewayApp` and `EventBus`) actually correct?**
  _`Pipeline` has 25 INFERRED edges - model-reasoned connections that need verification._
- **What connects `algaops-gateway`, `PYTHONPATH`, `NODES` to the rest of the system?**
  _40 weakly-connected nodes found - possible documentation gaps or missing edges._
- **Should `Ascon-Hash256 & Audit Chain` be split into smaller, more focused modules?**
  _Cohesion score 0.05479818230419674 - nodes in this community are weakly interconnected._
- **Why does `generate()` connect `Simulator: Faults` to `MQTT Ingestion & Node Status`?**
  _High betweenness centrality (0.043) - this node is a cross-community bridge._
- **Are the 50 inferred relationships involving `AppContext` (e.g. with `evaluation()` and `EvaluationManager`) actually correct?**
  _`AppContext` has 50 INFERRED edges - model-reasoned connections that need verification._
- **Should `Gateway Config & E2E Harness` be split into smaller, more focused modules?**
  _Cohesion score 0.05370843989769821 - nodes in this community are weakly interconnected._