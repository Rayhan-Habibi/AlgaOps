# Panduan Lengkap Setup, Wiring, Konfigurasi & Pembacaan AlgaOps Edge Assurance (Raspberry Pi 5 + ESP32)

> **Dokumen Operasional Praktis**  
> Disusun berdasarkan spesifikasi aktual repositori: `hardware/bom.csv`, `hardware/esp32-pinout.csv`, `docs/hardware-assembly.md`, `docs/firmware-esp32.md`, dan `deploy/raspberry-pi/install.sh`.

---

## 0. Aturan Keselamatan & Koeksistensi Raspberry Pi 5 + ZERO7 FPGA (SENTINEL)

Jika Raspberry Pi 5 juga terhubung dengan **ZERO7 FPGA (SENTINEL)** melalui 40 kabel jumper pin-ke-pin:
- **JANGAN cabut satu pun** dari 40 jumper antara Raspberry Pi 5 dan ZERO7 FPGA (biarkan semua termasuk `5V/3V3/GND` terpasang agar tidak terjadi *back-powering*).
- **JANGAN menghubungkan sensor apa pun ke pin GPIO Raspberry Pi 5.** Semua sensor dihubungkan ke **ESP32**, lalu ESP32 mengirim telemetri ke Pi 5 melalui **Wi-Fi (MQTT port 1883)**.
- **JANGAN ubah `/boot/firmware/config.txt`** (terutama `dtparam=spi=on` / overlay SPI0) dan jangan sentuh folder/script proyek SENTINEL.
- Skrip `deploy/raspberry-pi/install.sh` **tidak mengubah `config.txt` dan tidak menyentuh GPIO/SPI0**.
- **Keselamatan listrik:** ESP32 hanya memakai daya rendah **USB 5 V tersertifikasi**. Jangan pernah membuka/mengupas kabel listrik AC (220 V / 380 V) untuk memasang CT; pemasangan di panel listrik hidup wajib didampingi teknisi berwenang.

---

## 1. Daftar Alat & Jumlah (1 Gateway + 1 Sensor Node)

### A. Edge Gateway *(Wajib)*
| No | Nama Komponen | Jumlah | Keterangan |
| :---: | :--- | :---: | :--- |
| 1 | **Raspberry Pi 5** (atau Pi 4, min. 2 GB) | 1 | Raspberry Pi OS Bookworm 64-bit |
| 2 | **SSD USB atau microSD *high-endurance*** | 1 | ~276 MB per node-hari riwayat SQLite WAL |
| 3 | **Adaptor Daya Resmi Raspberry Pi 5** (USB-C 5V/5A) | 1 | Wajib stabil untuk keutuhan database |

### B. Sensor Node Inti *(Wajib — cukup untuk uji bench & 1 pompa)*
| No | Nama Komponen | Jumlah | Keterangan |
| :---: | :--- | :---: | :--- |
| 4 | **ESP32-DevKitC** (`ESP32-WROOM-32E` / sejenis) | 1 | Wi-Fi 2,4 GHz, logika 3,3 V |
| 5 | **Modul Akselerometer ADXL345** (3,3 V, mis. GY-291) | 1 | I2C alamat `0x53`, sampling 800 Hz |
| 6 | **Probe Suhu DS18B20 Waterproof** (stainless, 3 kabel) | 1 | Mode daya eksternal 3-wire (bukan *parasite*) |
| 7 | **Resistor 4,7 kΩ** | 1 | Pull-up jalur `DQ` 1-Wire ke `3V3` |
| 8 | **Adaptor USB 5 V + Kabel Data USB** | 1 | Catu daya & flashing ESP32 |
| 9 | **Kabel Jumper + Breadboard / Protoboard** | 1 set | Kabel I2C ADXL345 usahakan **< 30 cm** |

### C. Perlengkapan Pasang di Pompa Fisik *(Lapangan)*
| No | Nama Komponen | Jumlah | Keterangan |
| :---: | :--- | :---: | :--- |
| 10 | **Box Enclosure IP65 + Cable Gland** | 1 | Melindungi ESP32 dari cipratan air & lembap |
| 11 | **Dudukan Kaku ADXL345** (stud / epoxy 2-komponen / magnet kuat) | 1 | Menempel kaku di casing/bearing motor (bukan plastik) |
| 12 | **Klem Logam / Pipe Clip + Thermal Paste** | 1 set | Menempelkan probe DS18B20 ke casing motor |

### D. Tambahan Opsional *(Tidak wajib untuk mulai TKT 3)*
| No | Nama Komponen | Jumlah | Keterangan |
| :---: | :--- | :---: | :--- |
| 13 | **Split-Core CT (voltage output)**, mis. 5 A / 1 V | 1 | Sudah ada *burden resistor* di dalam; jepit 1 konduktor saja |
| 14 | **AC Line Splitter** tersertifikasi (plug-in) | 1 | Memisahkan 1 kabel tanpa mengupas isolasi AC |
| 15 | **Resistor 10 kΩ** | 2 | Pembagi tegangan bias 1,65 V untuk ADC ESP32 (`GPIO34`) |
| 16 | **Kapasitor 10 µF** | 1 | Filter titik tengah bias CT ke `GND` |
| 17 | **Soket Jack 3,5 mm / Terminal Blok** | 1 | Konektor kabel CT ke board ESP32 |
| 18 | **Modul RTC (mis. DS3231)** | 1 | Menjaga jam Pi 5 saat 100% offline |
| 19 | **Mini UPS / Power Bank *pass-through*** | 1 | Mencegah mati mendadak pada Pi 5 |

---

## 2. Cara Wiring Sensor Node (Di ESP32, Bukan di Pi 5)

| Komponen | Pin di Sensor | Sambung ke Pin ESP32 | Catatan Penting |
| :--- | :--- | :--- | :--- |
| **ADXL345 (I2C)** | `VCC` | `3V3` | Tegangan kerja 3,3 V |
| **ADXL345 (I2C)** | `CS` | `3V3` | Wajib HIGH agar masuk mode I2C |
| **ADXL345 (I2C)** | `GND` | `GND` | Ground bersama |
| **ADXL345 (I2C)** | `SDO` | `GND` | Wajib LOW agar alamat I2C = `0x53` |
| **ADXL345 (I2C)** | `SDA` | `GPIO21` | Kabel I2C pendek (< 30 cm) |
| **ADXL345 (I2C)** | `SCL` | `GPIO22` | Clock I2C 400 kHz |
| **DS18B20 (3-wire)** | `VDD` (merah) | `3V3` | Mode daya eksternal (bukan *parasite*) |
| **DS18B20 (3-wire)** | `GND` (hitam) | `GND` | Ground bersama |
| **DS18B20 (3-wire)** | `DQ` (kuning) | `GPIO4` | Pasang **resistor pull-up 4,7 kΩ** dari `GPIO4` ke `3V3` |
| **CT (Opsional)** | `Lead A` | Titik tengah bias **1,65 V** | `3V3 —[10kΩ]—+—[10kΩ]— GND`, + kapasitor `10 µF` ke `GND` |
| **CT (Opsional)** | `Lead B` | `GPIO34` (`ADC1_CH6`) | Input-only; aman digunakan bersama Wi-Fi |

### Diagram Koneksi Ringkas
```text
ESP32 DevKitC          ADXL345 (I2C, 0x53)         DS18B20 (3-wire)
  3V3  ---------------- VCC, CS                    VDD (merah)  --- 3V3
  GND  ---------------- GND, SDO                   GND (hitam)  --- GND
  GPIO21 (SDA) -------- SDA                        DQ  (kuning) --- GPIO4
  GPIO22 (SCL) -------- SCL                        [4.7 kΩ] dari GPIO4 ke 3V3

Opsional CT (voltage output):
  3V3 --[10 kΩ]--+--[10 kΩ]-- GND     (titik tengah = 1.65 V, 10 µF ke GND)
                 +-- CT Lead A;   CT Lead B --- GPIO34 (ADC1)
```

---

## 3. Cara Konfigurasi Raspberry Pi 5 8GB (Edge Gateway)

Pastikan Pi 5 menjalankan **Raspberry Pi OS Bookworm 64-bit** di jaringan lokal yang sama dengan ESP32.

### 3.1 Cek Alamat IP Pi 5 & Masuk ke Repo
```bash
hostname -I
# Catat IP LAN Pi 5 (contoh: 192.168.1.10)

cd ~/AlgaOps-Edge-Assurance-HACKATHON
```

### 3.2 Jalankan Installer Resmi
Mengompilasi C11 core + `ctest`, membuat virtualenv `/opt/algaops/venv`, mengonfigurasi Mosquitto (password + ACL read-only), Chrony (SNTP lokal), dan service `systemd`:
```bash
sudo deploy/raspberry-pi/install.sh
```

### 3.3 Buat Akun MQTT untuk Sensor Node ESP32
Nama user **wajib sama** dengan `ALGAOPS_NODE_ID` pada ESP32 (contoh: `pump-01`):
```bash
sudo mosquitto_passwd /etc/mosquitto/algaops/passwd pump-01
sudo systemctl reload mosquitto
```

### 3.4 Atur Subnet Chrony (SNTP)
Edit `/etc/chrony/conf.d/algaops.conf` agar baris `allow` mencakup subnet Wi-Fi lokal (mis. `allow 192.168.1.0/24`), lalu:
```bash
sudo systemctl restart chrony
```

### 3.5 (Opsional) Buka Akses Dashboard di LAN Lokal
Secara default API hanya listen di `127.0.0.1:8080`. Jika ingin mengakses dari browser laptop di LAN lokal yang sama:
```bash
sudo nano /etc/algaops/gateway.toml
```
Ubah bagian `[api]`:
```toml
[api]
host = "192.168.1.10"          # ganti dengan IP LAN Pi 5 kamu
port = 8080
token_file = "/etc/algaops/api_token"
```
Restart service dan tampilkan token API (untuk aksi tulis seperti *Capture Baseline* dan *Feedback Teknisi*):
```bash
sudo systemctl restart algaops-gateway
sudo cat /etc/algaops/api_token
```

### 3.6 Verifikasi Kesehatan Gateway
```bash
systemctl status algaops-gateway
curl -s http://127.0.0.1:8080/api/health
sudo -u algaops /opt/algaops/venv/bin/algaops-gateway --config /etc/algaops/gateway.toml doctor
```
Pastikan status `active (running)` dan `doctor` mengembalikan `"overall": "ok"`.

---

## 4. Cara Konfigurasi & Flash Firmware ESP32

Dilakukan dari PC/Pi yang memiliki **ESP-IDF ≥ 5.2** dengan ESP32 terhubung via kabel USB:

```bash
cd firmware/esp32-sensor-node
idf.py set-target esp32
idf.py menuconfig
```

Di menu **`AlgaOps sensor node`**, atur parameter berikut:
- **Wi-Fi SSID & Password:** jaringan 2,4 GHz yang sama dengan Pi 5.
- **`ALGAOPS_NODE_ID`:** `pump-01` *(sama dengan user Mosquitto di Bagian 3.3)*.
- **`ALGAOPS_MQTT_URI`:** `mqtt://192.168.1.10:1883` *(sesuaikan IP Pi 5)*.
- **`ALGAOPS_MQTT_USERNAME`:** `pump-01`
- **`ALGAOPS_MQTT_PASSWORD`:** password MQTT `pump-01`.
- **`ALGAOPS_SNTP_SERVER`:** `192.168.1.10` *(sesuaikan IP Pi 5)*.
- **Pin default:** `SDA=21`, `SCL=22`, `ONEWIRE=4`.
- **`ALGAOPS_CURRENT_ENABLE`:** `n` jika belum menggunakan CT.

Simpan (`S`), keluar (`Q`), lalu build, flash, dan pantau serial monitor:
```bash
idf.py build flash monitor
```

---

## 5. Apa yang Diakses (URL, API & CLI)

Ganti `127.0.0.1` dengan IP LAN Pi 5 jika dibuka dari laptop:

| Tujuan | Alamat / Perintah | Kegunaan |
| :--- | :--- | :--- |
| **Dashboard Operator** | `http://127.0.0.1:8080/` | Monitoring real-time, tren, alert, baseline, audit, export |
| **3D Hardware & PBR Viewer** | `http://127.0.0.1:8080/3d/` | Visualisasi 3D interaktif *(saat dijalankan dari folder repo)* |
| **Health API** | `http://127.0.0.1:8080/api/health` | Status hidup Gateway |
| **Operational Doctor API** | `http://127.0.0.1:8080/api/doctor` | Pemeriksaan 8 subsistem (C11, Ascon KAT, Policy, WAL, Audit) |
| **Prognostics API** | `http://127.0.0.1:8080/api/analytics/prognostics` | Tren degradasi mekanis & kesehatan jalur sensor |
| **PBR & Carbon-MRV API** | `http://127.0.0.1:8080/api/analytics/pbr-assurance` | Kontinuitas aerasi/sirkulasi & kelayakan audit MRV karbon |
| **Audit Chain Verify (CLI)** | `algaops-gateway --config /etc/algaops/gateway.toml verify` | Verifikasi integritas kriptografi rantai audit Ascon-Hash256 |

### Mode Demo Lokal di Windows (Tanpa Hardware Fisik)
Jalankan di 3 terminal PowerShell dari root repo:
```powershell
# Terminal 1 — Broker MQTT Lokal
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe -m algaops_gateway devbroker

# Terminal 2 — Gateway API + Dashboard + 3D Viewer
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe -m algaops_gateway run

# Terminal 3 — Simulator Data (DEMO / SYNTHETIC)
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe -m algaops_sim publish --scenario equipment_vibration_anomaly
```
Buka `http://127.0.0.1:8080/` dan `http://127.0.0.1:8080/3d/`.

---

## 6. Apa yang Diamati saat Uji Coba

### A. Log Serial ESP32 (`idf.py monitor`)
1. `ADXL345 at 0x53`, `self-test PASS`, `DS18B20 ..., 12 bit` → sensor fisik terbaca sehat.
2. `clock set by SNTP` → waktu sinkron dengan Pi 5.
3. `connected to the broker` → pengiriman window telemetri aktif tiap **1,28 detik** (1024 sampel @ 800 Hz).

### B. Tampilan Dashboard
1. **Banner Sumber Data:** Menampilkan **`LIVE HARDWARE`** (atau **`DEMO / SYNTHETIC`** jika memakai simulator).
2. **Overview:** Node `pump-01` berstatus **`online`**, `self_test: pass`, getaran diam ~`1 g` (AC RMS mendekati `0 g`), suhu ~`25–32 °C`.
3. **Baselines:**
   - Sebelum baseline direkam, mode `STEADY` akan menampilkan **`NOT_EVALUATED`** (kecuali batas absolut *fixed* terlewati).
   - Masukkan API Token, rekam baseline untuk kondisi **OFF**, **STARTUP**, dan **STEADY**, lalu aktifkan.
4. **Skenario Uji Demo (Aman):**
   - **Uji Trust Gate (Sensor Fault):** Cabut sementara `DQ` DS18B20 atau lepas ADXL345 → sistem harus memblokir diagnosis mesin dan menampilkan **`CHECK_SENSOR`** (`is_trusted = false`, `untrusted_check_equipment = 0`).
   - **Uji Anomali Mekanis:** Getarkan/ketuk dudukan ADXL345 terus-menerus selama > 4 detik (≥ 3 window) saat sensor sehat → sistem memicu **`CHECK_EQUIPMENT`**.
   - **Uji Offline Buffer:** Putus Wi-Fi ESP32 selama ~30 detik lalu sambungkan kembali → ESP32 menyangga data di RAM (kapasitas ~5,5 menit) dan mem-flush otomatis tanpa merusak rantai audit.

---

## 7. Cara Membaca & Menginterpretasikan Hasil

### A. Empat Status Keputusan Utama (`Outcome`)
| Status | Arti Teknis | Tindakan Operator / Teknisi |
| :--- | :--- | :--- |
| **`NORMAL`** | Data sensor terpercaya (`is_trusted = true`) dan kondisi peralatan dalam batas normal | Tidak perlu tindakan; lanjutkan operasi |
| **`CHECK_SENSOR`** | **Layer 1 TrustGuard mendeteksi data tidak valid** (sensor macet, kabel lepas, CRC gagal, timestamp meloncat, paket hilang) | **Jangan bongkar pompa!** Periksa kabel, konektor, sensor ADXL345/DS18B20, atau Wi-Fi |
| **`CHECK_EQUIPMENT`** | Data **100% terpercaya** dan melewati ambang anomali mekanis/termal selama ≥ 3 window berturut-turut | Lakukan inspeksi fisik pada pompa/blower (bearing, dudukan, impeller, suhu casing) |
| **`NOT_EVALUATED`** | Data terpercaya, tetapi baseline untuk mode operasi tersebut belum diaktifkan | Lakukan perekaman dan aktivasi baseline di tab **Baselines** |

### B. Indikator Kunci Lainnya
- **Trust Score (`0–100`):** Jika `< 60` atau terdapat *blocking flag* (`ACCEL_MISSING`, `VIB_STUCK`, `TEMP_CRC_ERROR`, `BAD_TIMESTAMP`, dll.), **Trust Gate** otomatis menekan evaluasi mesin (`CHECK_EQUIPMENT` tidak boleh muncul).
- **Operating Mode (`OFF` / `STARTUP` / `STEADY`):** Memisahkan lonjakan getaran normal saat motor baru menyala (`STARTUP`) agar tidak menjadi alarm palsu.
- **Metode Deteksi (Tab `Methods`):**
  - `fixed`: batas keamanan mutlak (selalu aktif).
  - `zscore`: deviasi per-fitur terhadap baseline normal (metode utama default di `STEADY`).
  - `mahalanobis`: perbandingan multivariat (*shadow method*) untuk mendeteksi anomali gabungan.
- **Tab `Audit` & `Export`:** Menampilkan `head_seq` dan hash **Ascon-Hash256 (NIST SP 800-232)** berantai. File `.zip` *Evidence Bundle* dari menu **Export** dapat diverifikasi secara independen sebagai bukti audit *tamper-evident*.
- **Feedback Teknisi (Tab `Alerts & history`):** Beri label `true_alarm` / `false_alarm` / `unsure` serta pilihan opsional **`confirmed_fault_code`** (kode gangguan fisik yang ditemukan saat inspeksi) agar modul **Calibration** dapat merekomendasikan penyesuaian ambang batas secara berbasis bukti (*advisory-only*).
- **Fault-Signature Inspection Hypotheses (v2.1.0, `[spectral]` & `[fault]` di `policy.default.toml`):**
  - Saat `CHECK_EQUIPMENT` terjadi pada data **terpercaya (`is_trusted = true`)** di mode **`STEADY`**, engine C11 mengeluarkan hingga 3 hipotesis inspeksi terurut (`UNBALANCE`, `MISALIGNMENT`, `LOOSENESS`, `CAVITATION_AIRLOCK`, `IMPELLER_BPF`, `ELECTRICAL_2LF`, `HYDRAULIC_OVERLOAD`, `COOLING_THERMAL`, `BEARING_SUSPECT`).
  - Sesuaikan `[spectral] axial_axis` (`0=X`, `1=Y`, `2=Z`) dengan sumbu ADXL345 yang sejajar poros pompa, dan `[spectral] impeller_blades` dengan jumlah sudu impeller (atau `0` jika tidak diketahui). Lihat detail lengkap di [`docs/fault-signatures-guide.md`](../fault-signatures-guide.md).
