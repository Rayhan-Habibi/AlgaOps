# AlgaOps: Edge Trust-Gated Photobioreactor Auxiliary Assurance

<div align="center">

![AlgaOps Overview](docs/assets/design/AlgaOps_Overview.png)

**Sistem Edge Trust-Gated untuk Integritas Data dan Diagnosis Peralatan Bantu Fotobioreaktor Mikroalga**

[![Language: C11](https://img.shields.io/badge/Core-C11-blue.svg)](algaops-assurance/)
[![Gateway: Python 3.11+](https://img.shields.io/badge/Gateway-Python%203.11+-brightgreen.svg)](gateway/)
[![Dashboard: Vite + TS](https://img.shields.io/badge/Dashboard-Vite%20%2B%20TS-646CFF.svg)](dashboard/)
[![Firmware: ESP-IDF](https://img.shields.io/badge/Firmware-ESP--IDF-red.svg)](firmware/)
[![Audit: Ascon-Hash256](https://img.shields.io/badge/Audit-Ascon--Hash256-orange.svg)](gateway/algaops_gateway/audit/)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

*Program Pendanaan Hackathon DeepTech 2026 — Universitas Padjadjaran & Kementerian Pendidikan Tinggi, Sains, dan Teknologi*  
*Calon mitra validasi: PT. Algatek Karbon Nusantara (akses belum dikonfirmasi)*

</div>

---

## 📌 Executive Summary

Dalam budidaya mikroalga menggunakan **Photobioreactor (PBR)**, sirkulasi kultur dan aerasi bergantung pada pompa dan blower, sedangkan keputusan operasi bergantung pada data sensor. Sensor yang macet atau paket yang hilang dapat membuat data tampak normal padahal menyesatkan, sementara penurunan kondisi pompa baru terlihat dari pola getaran, temperatur, dan arus.

Pemantauan PBR yang ada berfokus pada parameter proses, sedangkan monitor pompa komersial berfokus pada ambang getaran. Dalam penelusuran tim, belum ditemukan modul yang menggabungkan keduanya dengan integritas data sebagai syarat alarm. Hipotesis yang diuji AlgaOps: membedakan **sensor bermasalah** dari **pompa bermasalah** dapat mengurangi alarm palsu dan pemeriksaan aset yang keliru.

**AlgaOps Assurance** menghadirkan paradigma **Trust-Gated Diagnostics**:
1. **TrustGuard (Feature A):** Memverifikasi integritas data sensor pada edge: paket hilang, terlambat, duplikat, urutan dan timestamp tidak wajar, sensor macet, lonjakan suhu, nilai di luar rentang, serta hasil self-test saat boot. Konsistensi getaran dan arus diperiksa bila sensor CT terpasang.
2. **Trust-Gated Equipment Health (Feature B):** Mengevaluasi peralatan dengan ambang tetap dan deviasi terhadap *baseline* per kondisi operasi (`OFF`, `STARTUP`, `STEADY`). Z-score menjadi metode default pada `STEADY`; regularized Mahalanobis tersedia sebagai pembanding.
3. **The Trust Gate Invariant:** Jika integritas data diragukan (`is_trusted == false`), evaluasi kesehatan mesin **wajib diblokir (suppressed)** dan sistem mengeluarkan peringatan `CHECK_SENSOR`. Peringatan `CHECK_EQUIPMENT` hanya muncul pada jendela yang lolos pemeriksaan TrustGuard.
4. **Tamper-Evident Evidence Chain:** Setiap jendela telemetri, keputusan diagnostik, dan transisi status dicatat dalam hash chain **Ascon-Hash256** yang bersifat *tamper-evident*, bukan *tamper-proof*: perubahan data dapat terdeteksi, tetapi penulisan ulang total hanya terungkap oleh checkpoint yang disimpan di luar perangkat.

---

## 🎨 System Visualization & 3D Hardware Models

<div align="center">
<table>
  <tr>
    <td align="center"><b>Auxiliary Pump Rig & Sensor Pod</b></td>
    <td align="center"><b>Edge Assurance Gateway Unit</b></td>
  </tr>
  <tr>
    <td><img src="docs/assets/design/AlgaOps_PumpRig_CloseUp.png" width="450" alt="Pump Rig CloseUp"/></td>
    <td><img src="docs/assets/design/AlgaOps_Gateway_CloseUp.png" width="450" alt="Gateway CloseUp"/></td>
  </tr>
  <tr>
    <td><i>Sensor pod pemantau getaran 3-sumbu (AC RMS & peak-to-peak) dan suhu permukaan pada pompa sirkulasi PBR</i></td>
    <td><i>Unit Edge Gateway offline-first dengan Ascon-Hash256 audit log dan dashboard lokal</i></td>
  </tr>
</table>
</div>

Model 3D lengkap untuk dudukan pompa, enclosure sensor pod, dan casing edge gateway tersedia dalam file Blender [**`AlgaOps_Assurance_3D.blend`**](AlgaOps_Assurance_3D.blend).

---

## 🏗️ End-to-End System Architecture

AlgaOps Assurance dibangun dengan arsitektur modular yang memisahkan akusisi sensor, engine komputasi inti, gateway orkestrator, dan visualisasi:

```
┌─────────────────────────────────┐
│   Auxiliary Pump / Blower Rig   │
│   (ADXL345 Vib + DS18B20 Temp)  │
└────────────────┬────────────────┘
                 │
                 ▼
┌────────────────────────────────────────────────────────┐
│  ESP32 Sensor Node (firmware/esp32-sensor-node/)       │
│  - 800 Hz vibration sampling -> AC RMS & p2p window    │
│  - MQTT Client (QoS 1, persistent session, back-off)   │
└────────────────┬───────────────────────────────────────┘
                 │ MQTT (algaops/v1/nodes/{node_id}/telemetry)
                 ▼
┌────────────────────────────────────────────────────────┐
│  Edge Gateway Service (gateway/)                       │
│  - Mosquitto Broker + Strict JSON Schema Ingest        │
│  - Single-writer lock + SQLite WAL storage             │
│  - Ascon-Hash256 tamper-evident audit chain            │
│  - FastAPI REST / Server-Sent Events (SSE) Bus         │
└────────────────┬───────────────────────────────────────┘
                 │ ctypes (offset struct diperiksa saat dimuat)
                 ▼
┌────────────────────────────────────────────────────────┐
│  C11 Assurance Core Engine (algaops-assurance/)        │
│  - Feature A: TrustGuard v2 (integrity verification)   │
│  - Feature B: Equipment Health (multi-mode baselines)  │
│  - The Trust Gate Invariant (strict alert suppression) │
└────────────────┬───────────────────────────────────────┘
                 │ SSE Realtime Stream / REST API
                 ▼
┌────────────────────────────────────────────────────────┐
│  Operator Dashboard (dashboard/)                       │
│  - Vite + TypeScript responsive web monitoring UI      │
│  - Status node, tren, TrustScore, & manajemen alert    │
│  - Offline scenario replay & evidence package export   │
└────────────────────────────────────────────────────────┘
```

### Primary Diagnostic Outcomes

| Status | Makna Operasional | Tindakan Operator |
| :--- | :--- | :--- |
| `NORMAL` | Data lolos TrustGuard dan tidak ada penyimpangan pada metode yang dievaluasi. | Tidak ada tindakan. |
| `CHECK_SENSOR` | Integritas data terganggu (sensor macet, nilai tidak wajar, data terlambat, aliran berhenti, atau kelengkapan rendah). Evaluasi mesin diblokir. | Periksa kabel sensor, mounting accelerometer, atau jaringan node. |
| `CHECK_EQUIPMENT` | Data lolos TrustGuard, tetapi getaran atau arus menyimpang dari baseline ($Z > 3.0$ pada `STEADY`), atau getaran/suhu melewati batas tetap. | Periksa pompa atau blower. Ini peringatan untuk diperiksa, bukan diagnosis pasti. |
| `NOT_EVALUATED` | Data lolos TrustGuard, tetapi kesehatan belum dapat dinilai: baseline belum tersedia, atau getaran dan arus belum sepakat saat transien. | Tangkap baseline, atau tunggu sampai kondisi stabil. |

---

## 📂 Repository Layout

```text
AlgaOps/
├── README.md                          # Dokumentasi utama repositori terpadu
├── docs/
│   ├── project/AlgaOps_Proposal.md    # Naskah lengkap proposal Hackathon DeepTech 2026 & dokumen proyek
│   └── assets/design/                 # Model 3D (.blend), render visualisasi & diagram arsitektur (.svg/.png)
│
├── algaops-assurance/                 # ENGINE KOMPUTASI INTI (C11 Core Library & CLI)
│   ├── CMakeLists.txt                 # Build system CMake (C11 murni, zero-dependency)
│   ├── include/                       # Public API C11 & shared engine header
│   │   ├── algaops_engine.h           # API engine v2 untuk integrasi gateway ctypes
│   │   ├── algaops_types.h            # Definisi struktur data, flags integritas, threshold
│   │   ├── trustguard.h               # API Feature A: TrustGuard
│   │   └── equipment_health.h         # API Feature B: Equipment Health
│   ├── src/                           # Implementasi C11 (TrustGuard, Z-score, Mahalanobis)
│   ├── tests/                         # Automated unit & integration tests C11
│   └── data/                          # Dataset sintetis deterministik & file baseline
│
├── gateway/                           # EDGE SERVICE (Python 3.11+ / FastAPI / SQLite)
│   ├── algaops_gateway/               # Pipeline ingest, audit Ascon, storage, REST/SSE API
│   ├── config/                        # Template konfigurasi gateway & default policy TOML
│   └── tests/                         # Unit, integration, security, & ABI contract tests
│
├── dashboard/                         # OPERATOR WEB DASHBOARD (Vite + TypeScript)
│   ├── src/                           # Komponen UI interaktif (live metrics, charts, SSE)
│   └── tests/                         # Automated vitest & Playwright e2e test suite
│
├── firmware/                          # EMBEDDED SENSOR NODE (ESP32 ESP-IDF)
│   └── esp32-sensor-node/             # Akuisisi sensor ADXL345, DS18B20, & publisher MQTT
│       ├── host_test/                 # Unit test firmware yang dapat dijalankan pada PC host
│       └── main/                      # FreeRTOS tasks, edge feature extraction, MQTT client
│
├── hardware/                          # HARDWARE SPECIFICATIONS
│   ├── bom.csv                        # Daftar komponen (harga belum dicantumkan)
│   └── esp32-pinout.csv               # Tabel pinout sensor: I2C, 1-Wire, dan ADC
│
├── simulator/                         # DETERMINISTIC SENSOR SIMULATOR
│   ├── algaops_sim/                   # Generator sinyal fisik, injeksi fault, & publisher MQTT
│   ├── scenarios/                     # Definisi skenario uji (stuck sensor, packet loss, spike)
│   └── fixtures/                      # Rekaman telemetri deterministik (JSONL)
│
├── schemas/                           # STRICT DATA CONTRACTS (JSON Schema)
│   ├── telemetry_window.v1.schema.json# Skema kontrak payload telemetri ESP32
│   ├── diagnostic_event.v1.schema.json# Skema rekaman keputusan diagnostik edge
│   └── audit_event.v1.schema.json     # Skema log audit rantai Ascon-Hash256
│
├── scripts/                           # AUTOMATION SCRIPTS (Cross-platform)
│   ├── run_demo.ps1 / .sh             # Script one-click demonstrasi live vertikal
│   ├── build_all.ps1 / .sh            # Kompilasi C11 core, gateway, dashboard, & firmware
│   └── test_all.ps1 / .sh             # Eksekusi seluruh rangkaian pengujian sistem
│
├── tests/e2e/                         # LIVE END-TO-END SYSTEM TESTS
│   ├── test_demo_end_to_end.py        # Pengujian integrasi penuh dari ingest hingga API
│   └── test_trust_gate_invariant.py   # Verifikasi kepatuhan Trust Gate Invariant
│
├── tools/                             # INDEPENDENT VERIFICATION TOOLS
│   └── verify_evidence.py             # CLI independen pemeriksa integritas audit Ascon
│
└── docs/                              # DETAILED ENGINEERING DOCUMENTATION
    ├── quickstart.md                  # Panduan cepat setup dan demonstrasi lokal
    ├── firmware-esp32.md              # Dokumentasi teknis flashing dan tuning ESP32
    ├── deployment-raspberry-pi.md     # Panduan instalasi gateway pada Raspberry Pi OS
    ├── evidence-verification.md       # Spesifikasi rantai audit kriptografi Ascon
    └── mqtt-contract.md               # Protokol komunikasi MQTT dan format topik
```

---

## ⚡ Quick Start: Running the Live System

### 1. One-Click Demonstration (Simulasi Lengkap)

Demonstrasi lokal menjalankan broker MQTT embedded, gateway pipeline dengan C11 engine, simulator 3 pompa dengan data sintetis (pompa normal, akselerometer macet, getaran naik), serta dashboard web interaktif:

**Windows (PowerShell):**
```powershell
# Build seluruh modul (C core, dashboard dist, dependensi Python)
.\scripts\build_all.ps1

# Jalankan live demo vertikal (membuka dashboard pada http://127.0.0.1:8080)
.\scripts\run_demo.ps1
```

**Linux / Raspberry Pi OS:**
```bash
# Build seluruh modul
./scripts/build_all.sh

# Jalankan live demo vertikal
./scripts/run_demo.sh
```

### 2. Menjalankan Komputasi C11 Inti Secara Mandiri

Modul C11 dapat dikompilasi secara independen tanpa dependensi eksternal:

```bash
cd algaops-assurance
mkdir build && cd build
cmake ..
cmake --build .

# Menjalankan seluruh test CTest inti C11
ctest --output-on-failure

# Evaluasi skenario anomali mekanik terhadap baseline normal
./algaops --baseline ../data/baseline_normal.csv \
          --input ../data/scenario_equipment_anomaly.csv \
          --output ../results.csv
```

### 3. Verifikasi Audit Chain Kriptografis (Ascon-Hash256)

Paket bukti diagnostik (*evidence bundle*) yang diekspor oleh gateway dapat diverifikasi secara independen untuk memastikan log audit belum dimanipulasi:

```bash
python -I tools/verify_evidence.py algaops-evidence-<gateway>-<waktu>.zip
```

---

## 🔒 Rekayasa Integritas & Keamanan Sistem

1. **Non-Invasive & Read-Only:** Gateway dan sensor pod beroperasi secara strictly read-only terhadap jaringan kontrol PBR. Sistem tidak memiliki modul aktuator relay, perintah kendali kecepatan pompa, atau shutdown otomatis. Sistem hanya bertindak sebagai *decision support* bagi teknisi.
2. **Single Decision Authority:** Seluruh kalkulasi keputusan diagnostik dipusatkan pada engine C11 (`algaops-assurance/`) yang dipanggil oleh gateway melalui ctypes dengan verifikasi ABI offset struct yang ketat. Logika keputusan tidak pernah diduplikasi di layer Python maupun TypeScript.
3. **Single Writer Database Lock:** Database SQLite WAL pada gateway dilindungi oleh mekanisme mutual-exclusion OS lockfile (`<database>.writer.lock`), menjamin integritas rantai audit kriptografis dari konkurensi ganda.
4. **Data Sintetis & Transparansi Pengujian:** Seluruh dataset demonstrasi pada repositori ini dilabeli secara eksplisit sebagai data sintetis deterministik untuk validasi rekayasa sebelum pengujian lapangan industri.

---

## 📊 Status Bukti & Batasan

Posisi saat ini: **TKT 2**. Belum ada hasil dari sensor, ESP32, Raspberry Pi, pompa, atau PBR nyata.

| Tingkat bukti | Status |
| :--- | :--- |
| Perangkat lunak di PC | Inti C, gateway, simulator, dan dashboard memiliki pengujian otomatis |
| Simulasi | Skenario sintetis deterministik buatan tim |
| Latensi tampilan | p95 455 ms di PC pada 1.016 paket sintetis lewat MQTT, SQLite, dan browser; **belum diukur di Raspberry Pi** |
| Firmware ESP32 | Berhasil dibangun dengan ESP-IDF 5.3.2, **belum pernah di-flash atau dijalankan di perangkat** |
| Raspberry Pi | Skrip deployment tersedia, **belum pernah dijalankan di perangkat** |
| Rig pompa dan PBR | **Belum dilakukan**; akses Algatek belum dikonfirmasi |

### Hasil evaluasi sintetis

Hasil `algaops-gateway evaluate --full` pada 19 skenario buatan tim. Angka ini menggambarkan perilaku logika pada skenario tersebut, **bukan kinerja lapangan**.

| Ukuran | Hasil |
| :--- | :--- |
| Episode gangguan sensor/transmisi terdeteksi dalam batas latensi | 31 dari 31 |
| Recall per jendela, tanpa mengecualikan masa tunggu detektor | 30,2% (1.005 jendela terlewat, 997 di antaranya menunggu detektor suhu macet) |
| `CHECK_EQUIPMENT` pada gangguan sensor/transmisi | 0 |
| 8 jam data normal | 0 alert, 40 jendela `CHECK_EQUIPMENT` tunggal |
| Gangguan peralatan per jendela | Presisi 0,838, recall 0,715 |

### Batasan yang perlu diketahui

- **Tanpa sensor arus (CT), tidak ada pemeriksaan silang.** CT bersifat opsional dan nonaktif secara default. Akselerometer yang terlepas dapat terbaca sebagai pompa mati dengan status `NORMAL`.
- **Kesalahan kalibrasi sensor** tidak dapat dibedakan dari perubahan kondisi peralatan.
- **Fitur spektral & hipotesis gangguan (v2.1.0 / ABI v3):** Ekstraksi spektral FFT 1024-sampel (`telemetry_window.v2`) dan 9 aturan hipotesis inspeksi fisika telah diimplementasikan di inti C11, firmware host-tested, gateway, dan dashboard (terverifikasi pada Tier E1–E3 / TKT 2). Karena keterbatasan sampling 800 Hz ADXL345 (Nyquist 400 Hz), sistem tidak melakukan demodulasi selubung bantalan (2–20 kHz) dan keyakinan `BEARING_SUSPECT` dibatasi ketat `<= 50%`. Lihat [panduan hipotesis gangguan](docs/fault-signatures-guide.md).
- **Self-test ADXL345** hanya berjalan saat boot, belum terjadwal.
- **Sensor macet** terdeteksi hanya jika nilainya berulang persis; suhu macet butuh sekitar 21 menit.
- **Spike** ditandai untuk suhu. Lonjakan getaran tunggal yang masih dalam rentang sensor tidak ditandai sebagai gangguan sensor.
- **Paket hilang** dicatat, tetapi jendela berikutnya dapat tetap `NORMAL`.
- Ambang bersifat awal dan perlu disesuaikan dengan baseline aset nyata. Lihat [protokol validasi](docs/validation-protocol.md).
- AlgaOps memberi peringatan untuk diperiksa teknisi. Ia bukan diagnosis pasti, sistem keselamatan, atau kendali otomatis, dan tidak mengklaim penghematan energi atau tangkapan CO₂.

---

## 👥 Tim Pengusul (Universitas Andalas)

- **Ahmad Saidi** 
- **Rayhan Habibi** 
- **Yoan Purbolingga** (Dosen Pendamping)
- **Filjisalim C. Ramadhana**
- **Jenius Anugrah Ridwan**

---

## 📄 Lisensi

Proyek ini didistribusikan di bawah lisensi open-source [MIT License](LICENSE).
