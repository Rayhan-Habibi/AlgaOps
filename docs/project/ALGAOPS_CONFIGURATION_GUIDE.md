# Panduan Lengkap Setup, Wiring, Konfigurasi, Pengujian & Pembacaan AlgaOps Edge Assurance (`v2.1.0` / ABI v3)

> **Dokumen Operasional & Uji Coba Praktis (Raspberry Pi 5 + ESP32 + Demo Lokal Windows)**
> Disusun berdasarkan spesifikasi aktual repositori `v2.1.0`: [`hardware/bom.csv`](../../hardware/bom.csv), [`hardware/esp32-pinout.csv`](../../hardware/esp32-pinout.csv), [`docs/hardware-assembly.md`](../hardware-assembly.md), [`docs/firmware-esp32.md`](../firmware-esp32.md), [`docs/fault-signatures-guide.md`](../fault-signatures-guide.md), [`gateway/config/policy.default.toml`](../../gateway/config/policy.default.toml), dan [`deploy/raspberry-pi/install.sh`](../../deploy/raspberry-pi/install.sh).
> **Dokumen Referensi Utama (Teori, 29 Skenario, 46 Route API, 12 Q&A Juri & 18 Sumber Resmi):** [`Laporan_Teknis_Komprehensif_AlgaOps_Assurance.pdf`](../../Laporan_Teknis_Komprehensif_AlgaOps_Assurance.pdf) *(Edisi Lengkap `v2.1.0`, 27 halaman)*.
> **Status Kesiapan Saat Ini:** **TKT 2** (`E1–E3` terverifikasi di host PC; pengujian perangkat fisik ESP32/Pi/pompa menunggu tahap Stage 4B).

---

## 0. Aturan Keselamatan & Koeksistensi Raspberry Pi 5 + ZERO7 FPGA (SENTINEL)

Jika Raspberry Pi 5 juga terhubung dengan **ZERO7 FPGA (SENTINEL)** melalui 40 kabel jumper pin-ke-pin:

- **JANGAN cabut satu pun** dari 40 jumper antara Raspberry Pi 5 dan ZERO7 FPGA (biarkan semua termasuk `5V/3V3/GND` terpasang agar tidak terjadi *back-powering*).
- **JANGAN menghubungkan sensor apa pun ke pin GPIO Raspberry Pi 5.** Semua sensor dihubungkan ke **ESP32**, lalu ESP32 mengirim telemetri ke Pi 5 melalui **Wi-Fi (MQTT port 1883)**.
- **JANGAN ubah `/boot/firmware/config.txt`** (terutama `dtparam=spi=on` / overlay SPI0) dan jangan sentuh folder/script proyek SENTINEL.
- Skrip `deploy/raspberry-pi/install.sh` **tidak mengubah `config.txt` dan tidak menyentuh GPIO/SPI0**.
- **Keselamatan listrik:** ESP32 hanya memakai daya rendah **USB 5 V tersertifikasi**. Jangan pernah membuka/mengupas kabel listrik AC (220 V / 380 V) untuk memasang CT; pemasangan di panel listrik hidup wajib didampingi teknisi berwenang.
- **Strictly Read-Only (`PROP-001`):** AlgaOps tidak memiliki pin aktuator/relai dan tidak pernah mengendalikan pompa, blower, katup, atau PLC PBR.

---

## 1. Daftar Alat & Jumlah (1 Gateway + 1 Sensor Node)

> **Catatan Revisi `v2.1.0`:** Tidak ada penambahan atau pengubahan komponen fisik apa pun dibanding `v2.0.0`. Fitur baru **Fault-Signature Inspection Hypotheses** berjalan 100% di software (FFT 1024-sampel pada data ADXL345 yang memang sudah direkam).

### A. Edge Gateway *(Wajib)*

| No | Nama Komponen                                             | Jumlah | Keterangan                               |
| :-: | :-------------------------------------------------------- | :----: | :--------------------------------------- |
| 1 | **Raspberry Pi 5** (atau Pi 4, min. 2 GB)           |   1   | Raspberry Pi OS Bookworm 64-bit          |
| 2 | **SSD USB atau microSD *high-endurance***         |   1   | ~276 MB per node-hari riwayat SQLite WAL |
| 3 | **Adaptor Daya Resmi Raspberry Pi 5** (USB-C 5V/5A) |   1   | Wajib stabil untuk keutuhan database     |

### B. Sensor Node Inti *(Wajib — cukup untuk uji bench & 1 pompa)*

| No | Nama Komponen                                                 | Jumlah | Keterangan                                                |
| :-: | :------------------------------------------------------------ | :----: | :-------------------------------------------------------- |
| 4 | **ESP32-DevKitC** (`ESP32-WROOM-32E` / `32U` + SMA) |   1   | Wi-Fi 2,4 GHz, logika 3,3 V                               |
| 5 | **Modul Akselerometer ADXL345** (3,3 V, mis. GY-291)    |   1   | I2C alamat `0x53`, sampling 800 Hz (1024 sampel/window) |
| 6 | **Probe Suhu DS18B20 Waterproof** (stainless, 3 kabel)  |   1   | Mode daya eksternal 3-wire (bukan *parasite*)           |
| 7 | **Resistor 4,7 kΩ**                                    |   1   | Pull-up jalur `DQ` 1-Wire ke `3V3`                    |
| 8 | **Adaptor USB 5 V + Kabel Data USB**                    |   1   | Catu daya & flashing ESP32                                |
| 9 | **Kabel Jumper + Breadboard / Protoboard**              | 1 set | Kabel I2C ADXL345 usahakan **< 30 cm**              |

### C. Perlengkapan Pasang di Pompa Fisik *(Lapangan)*

| No | Nama Komponen                                                          | Jumlah | Keterangan                                                                              |
| :-: | :--------------------------------------------------------------------- | :----: | :-------------------------------------------------------------------------------------- |
| 10 | **Box Enclosure IP65 + Cable Gland**                             |   1   | Melindungi ESP32 dari cipratan air & lembap                                             |
| 11 | **Dudukan Kaku ADXL345** (stud / epoxy 2-komponen / magnet kuat) |   1   | Menempel kaku di casing/bearing motor (bukan plastik); **catat sumbu aksial PCB** |
| 12 | **Klem Logam / Pipe Clip + Thermal Paste**                       | 1 set | Menempelkan probe DS18B20 ke casing motor                                               |

### D. Tambahan Opsional *(Tidak wajib untuk mulai uji bench / TKT 3)*

| No | Nama Komponen                                                                  | Jumlah | Keterangan                                                     |
| :-: | :----------------------------------------------------------------------------- | :----: | :------------------------------------------------------------- |
| 13 | **Split-Core CT (voltage output)**, mis. SCT-013-030 (30A/1V) atau 5A/1V |   1   | Sudah ada *burden resistor* di dalam; jepit 1 konduktor saja |
| 14 | **AC Line Splitter** tersertifikasi (plug-in)                            |   1   | Memisahkan 1 kabel tanpa mengupas isolasi AC                   |
| 15 | **Resistor 10 kΩ**                                                      |   2   | Pembagi tegangan bias 1,65 V untuk ADC ESP32 (`GPIO34`)      |
| 16 | **Kapasitor 10 µF**                                                     |   1   | Filter titik tengah bias CT ke `GND`                         |
| 17 | **Soket Jack 3,5 mm / Terminal Blok**                                    |   1   | Konektor kabel CT ke board ESP32                               |
| 18 | **Modul RTC (mis. DS3231)**                                              |   1   | Menjaga jam Pi 5 saat 100% offline                             |
| 19 | **Mini UPS / Power Bank *pass-through***                               |   1   | Mencegah mati mendadak pada Pi 5                               |

---

## 2. Cara Wiring Sensor Node (Di ESP32, Bukan di Pi 5)

| Komponen                   | Pin di Sensor   | Sambung ke Pin ESP32               | Catatan Penting                                                        |
| :------------------------- | :-------------- | :--------------------------------- | :--------------------------------------------------------------------- |
| **ADXL345 (I2C)**    | `VCC`         | `3V3`                            | Tegangan kerja 3,3 V                                                   |
| **ADXL345 (I2C)**    | `CS`          | `3V3`                            | Wajib HIGH agar masuk mode I2C                                         |
| **ADXL345 (I2C)**    | `GND`         | `GND`                            | Ground bersama                                                         |
| **ADXL345 (I2C)**    | `SDO`         | `GND`                            | Wajib LOW agar alamat I2C = `0x53`                                   |
| **ADXL345 (I2C)**    | `SDA`         | `GPIO21`                         | Kabel I2C pendek (< 30 cm)                                             |
| **ADXL345 (I2C)**    | `SCL`         | `GPIO22`                         | Clock I2C 400 kHz                                                      |
| **DS18B20 (3-wire)** | `VDD` (merah) | `3V3`                            | Mode daya eksternal (bukan *parasite*)                               |
| **DS18B20 (3-wire)** | `GND` (hitam) | `GND`                            | Ground bersama                                                         |
| **DS18B20 (3-wire)** | `DQ` (kuning) | `GPIO4`                          | Pasang **resistor pull-up 4,7 kΩ** dari `GPIO4` ke `3V3`    |
| **CT (Opsional)**    | `Lead A`      | Titik tengah bias **1,65 V** | `3V3 —[10kΩ]—+—[10kΩ]— GND`, + kapasitor `10 µF` ke `GND` |
| **CT (Opsional)**    | `Lead B`      | `GPIO34` (`ADC1_CH6`)          | Input-only; aman digunakan bersama Wi-Fi                               |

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

### Penting Saat Memasang ADXL345 (`v2.1.0`)

Catat sumbu pada silkscreen papan **GY-291 (ADXL345)** (`X`, `Y`, atau `Z`) yang dipasang **sejajar dengan poros motor/pompa (sumbu aksial)**. Masukkan indeksnya (`0=X`, `1=Y`, `2=Z`) ke konfigurasi ESP32 (`CONFIG_ALGAOPS_AXIAL_AXIS`) dan Gateway (`[spectral] axial_axis`) agar pembedaan `UNBALANCE` (dominan radial) vs `MISALIGNMENT` (dominan aksial / 2×) bekerja akurat.

---

## 3. Cara Menjalankan Web & Sistem di Windows (Tanpa Hardware — Untuk Tes Cepat)

### Cara A — Mode Demo 1-Perintah *(Paling Praktis untuk Uji Web, 3D Rig & Demo Juri)*

Server demo otomatis menyiapkan database sementara, broker internal, 3 node simulasi (`sim-pump-01`, `sim-pump-02`, `sim-pump-03`), operator dashboard, dan 3D Hardware Rig Viewer.

> **Catatan Port Windows:** Port `8080` sering terblokir oleh reservasi sistem Windows (`WinError 10013`), jadi gunakan **`--port 8099`**.

Jalankan di PowerShell dari root repositori (`C:\AB\AlgaOps-Edge-Assurance-HACKATHON`):

```powershell
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe tests\e2e\dashboard_server.py --port 8099
```

Setelah muncul pesan `AlgaOps demo gateway on http://127.0.0.1:8099/`, buka di browser:

- **Operator Dashboard:** `http://127.0.0.1:8099/`
- **3D Hardware & PBR Rig Inspector:** `http://127.0.0.1:8099/3d/`

Tekan `Ctrl + C` di terminal PowerShell jika selesai.

---

### Cara B — Mode Penuh 3-Terminal di Windows *(Uji Aliran MQTT Real-Time + Skenario Fault-Signature v2.1.0)*

Gunakan cara ini jika ingin menguji skenario simulator tertentu melewati broker MQTT nyata (untuk replay cepat tanpa menunggu real-time, cukup jalankan lewat menu **Tools → Replay** di Dashboard Cara A):

```powershell
# Terminal 1 — Broker MQTT Lokal (port 1883)
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe -m algaops_gateway devbroker

# Terminal 2 — Edge Gateway + Dashboard + 3D Viewer
# (default port 8080; jika 8080 diblokir Windows, salin gateway/config/gateway.example.toml,
# ubah [api] port = 8099, lalu tambahkan --config <path-toml>)
$env:PYTHONPATH = "gateway;simulator"
.venv\Scripts\python.exe -m algaops_gateway run

# Terminal 3 — Jalankan salah satu skenario simulator secara real-time (DEMO / SYNTHETIC)
$env:PYTHONPATH = "gateway;simulator"
# Contoh 1: Unbalance (v2.1.0 spektral)
.venv\Scripts\python.exe -m algaops_sim publish --scenario equipment_unbalance
# Contoh 2: Kavitasi / Air-Lock
# .venv\Scripts\python.exe -m algaops_sim publish --scenario equipment_cavitation
# Contoh 3: Uji Trust Gate (sensor gagal saat unbalance aktif -> wajib CHECK_SENSOR, 0 hipotesis)
# .venv\Scripts\python.exe -m algaops_sim publish --scenario sensor_fault_during_unbalance
```

Lalu buka `http://127.0.0.1:8080/` (atau `:8099` sesuai konfigurasi `[api] port`) dan `/3d/`.

---

### Cara C — Perintah Verifikasi & Tes Otomatis Mandiri di Windows

Semua perintah dijalankan dari root repositori (`C:\AB\AlgaOps-Edge-Assurance-HACKATHON`):

```powershell
$env:PYTHONPATH = "gateway;simulator"

# 1. Uji replay gelombang ADXL345 (800 Hz, 1024 sampel -> C11 FFT -> 7 kelas fault)
.venv\Scripts\python.exe tools\replay_vibration_dataset.py --synthetic-demo

# 2. Uji evaluasi sintetis lengkap (29 skenario termasuk 10 skenario fault-signature v2.1.0)
.venv\Scripts\python.exe -m algaops_gateway evaluate --full

# 3. Pemeriksaan kesehatan subsistem Gateway (8 checks + Ascon KAT) & analitik read-only (aman berjalan paralel saat Gateway aktif)
.venv\Scripts\python.exe -m algaops_gateway doctor
.venv\Scripts\python.exe -m algaops_gateway verify
.venv\Scripts\python.exe -m algaops_gateway prognostics --hours 24
.venv\Scripts\python.exe -m algaops_gateway pbr-assurance --hours 24
.venv\Scripts\python.exe -m algaops_gateway calibrate --min-alerts 5

# 4. Jalankan seluruh unit & integration test (C11, Firmware Host, Python, Dashboard, Playwright E2E)
.venv\Lib\site-packages\cmake\data\bin\ctest.exe --test-dir algaops-assurance\build --output-on-failure
.venv\Lib\site-packages\cmake\data\bin\ctest.exe --test-dir firmware\esp32-sensor-node\host_test\build --output-on-failure
.venv\Scripts\python.exe -m pytest -q
cd dashboard; npm test -- --run; npm run build; $env:ALGAOPS_E2E_PORT = "8098"; npm run e2e
```

---

## 4. Cara Konfigurasi Raspberry Pi 5 8GB (Edge Gateway Fisik)

Pastikan Pi 5 menjalankan **Raspberry Pi OS Bookworm 64-bit** di jaringan lokal yang sama dengan ESP32.

### 4.1 Cek Alamat IP Pi 5 & Masuk ke Repo

```bash
hostname -I
# Catat IP LAN Pi 5 (contoh: 192.168.1.10)

cd ~/AlgaOps-Edge-Assurance-HACKATHON
```

### 4.2 Jalankan Installer Resmi

Mengompilasi C11 core `v2.1.0` (ABI v3) + `ctest` (`17/17` suite), membuat virtualenv `/opt/algaops/venv`, mengonfigurasi Mosquitto (password + ACL read-only), Chrony (SNTP lokal), dan service `systemd`:

```bash
sudo deploy/raspberry-pi/install.sh
```

### 4.3 Buat Akun MQTT untuk Sensor Node ESP32

Nama user **wajib sama** dengan `ALGAOPS_NODE_ID` pada ESP32 (contoh: `pump-01`):

```bash
sudo mosquitto_passwd /etc/mosquitto/algaops/passwd pump-01
sudo systemctl reload mosquitto
```

### 4.4 Atur Subnet Chrony (SNTP) & Parameter Spektral (Opsional)

1. Edit `/etc/chrony/conf.d/algaops.conf` agar baris `allow` mencakup subnet Wi-Fi lokal (mis. `allow 192.168.1.0/24`), lalu:
   ```bash
   sudo systemctl restart chrony
   ```
2. Jika orientasi ADXL345 atau jumlah sudu impeller berbeda dari default, sesuaikan bagian `[spectral]` di `/etc/algaops/policy.default.toml`:
   ```toml
   [spectral]
   enabled = true
   axial_axis = 0          # 0=X, 1=Y, 2=Z (sejajar poros pompa)
   impeller_blades = 6     # isi 0 jika jumlah sudu tidak diketahui
   ```

### 4.5 (Opsional) Buka Akses Dashboard di LAN Lokal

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

### 4.6 Verifikasi Kesehatan Gateway

```bash
systemctl status algaops-gateway
curl -s http://127.0.0.1:8080/api/health
sudo -u algaops /opt/algaops/venv/bin/algaops-gateway --config /etc/algaops/gateway.toml doctor
```

Pastikan status `active (running)` dan `doctor` mengembalikan `"overall": "ok"`.

---

## 5. Cara Konfigurasi & Flash Firmware ESP32 (`v2.1.0`)

Dilakukan dari PC/Pi yang memiliki **ESP-IDF v5.4** (minimal ≥ 5.2) dengan ESP32 terhubung via kabel USB:

> **Catatan Penting:** File pre-built `firmware/esp32-sensor-node/build/algaops_sensor_node.bin` di repo masih `v2.0.0`. Untuk mengaktifkan pengiriman blok spektral `"spec"` (`telemetry_window.v2`) dari ESP32 fisik, wajib jalankan `idf.py build flash monitor` berikut. (Gateway tetap 100% kompatibel dengan ESP32 `v2.0.0` maupun `v2.1.0`.)

```bash
cd firmware/esp32-sensor-node
idf.py set-target esp32
idf.py menuconfig
```

Di menu **`AlgaOps sensor node`**, atur parameter berikut:

- **Wi-Fi SSID & Password:** jaringan 2,4 GHz yang sama dengan Pi 5.
- **`ALGAOPS_NODE_ID`:** `pump-01` *(sama dengan user Mosquitto di Bagian 4.3)*.
- **`ALGAOPS_MQTT_URI`:** `mqtt://192.168.1.10:1883` *(sesuaikan IP Pi 5)*.
- **`ALGAOPS_MQTT_USERNAME`:** `pump-01`
- **`ALGAOPS_MQTT_PASSWORD`:** password MQTT `pump-01`.
- **`ALGAOPS_SNTP_SERVER`:** `192.168.1.10` *(sesuaikan IP Pi 5)*.
- **Pin default:** `SDA=21`, `SCL=22`, `ONEWIRE=4`.
- **`ALGAOPS_CURRENT_ENABLE`:** `n` jika belum menggunakan CT.
- **`ALGAOPS_SPECTRAL_ENABLE` (`v2.1.0`):** `y` *(aktif default — menjalankan FFT 1024-sampel on-node & otomatis dilewati jika window memiliki gap/overrun)*.
- **`ALGAOPS_AXIAL_AXIS` (`v2.1.0`):** `0` (`X`), `1` (`Y`), atau `2` (`Z`) sesuai pemasangan fisik.
- **`ALGAOPS_IMPELLER_BLADES` (`v2.1.0`):** jumlah sudu impeller (mis. `6`), atau `0` untuk menonaktifkan evaluasi BPF.

Simpan (`S`), keluar (`Q`), lalu build, flash, dan pantau serial monitor:

```bash
idf.py build flash monitor
```

---

## 6. Daftar Alamat Web, API & CLI

Gateway `v2.1.0` menyediakan total **46 route FastAPI** (`42` endpoint `/api/*` + `/api/events` SSE + mount statis Dashboard & 3D Viewer; katalog lengkap ada pada Bab 09 `Laporan_Teknis_Komprehensif_AlgaOps_Assurance.pdf`). Berikut alamat yang paling sering dipakai saat uji coba dan demo — ganti `127.0.0.1:8099` dengan `<IP-Pi5>:8080` jika berjalan di Raspberry Pi 5:

| Tujuan                                             | Alamat / Perintah                                             | Kegunaan                                                                                                                 |
| :------------------------------------------------- | :------------------------------------------------------------ | :----------------------------------------------------------------------------------------------------------------------- |
| **Dashboard Operator**                       | `http://127.0.0.1:8099/`                                    | Overview, Trends (`5m`–`24h`), Alerts & history, Data integrity, Audit & Export, Tools (Baselines, Methods, Replay) |
| **3D Hardware & PBR Viewer**                 | `http://127.0.0.1:8099/3d/`                                 | Visualisasi 3D PBR interaktif (Raspberry Pi 5 + toggle Active Cooler, Studio Light, Live Gateway Sync)                   |
| **Health API**                               | `http://127.0.0.1:8099/api/health`                          | Status hidup Gateway                                                                                                     |
| **Operational Doctor API**                   | `http://127.0.0.1:8099/api/doctor`                          | Pemeriksaan 8 subsistem (C11 ABI v3, Ascon KAT, Policy, WAL, Audit)                                                      |
| **Fault-Signature Summary API (`v2.1.0`)** | `http://127.0.0.1:8099/api/fault-summary?hours=24`          | Ringkasan frekuensi & keyakinan hipotesis gangguan 24 jam terakhir                                                       |
| **Prognostics API**                          | `http://127.0.0.1:8099/api/analytics/prognostics`           | Tren degradasi mekanis & kesehatan jalur sensor                                                                          |
| **PBR & Carbon-MRV API**                     | `http://127.0.0.1:8099/api/analytics/pbr-assurance`         | Kontinuitas aerasi/sirkulasi & kelayakan audit MRV karbon                                                                |
| **Audit Chain Verify (CLI)**                 | `algaops-gateway --config /etc/algaops/gateway.toml verify` | Verifikasi integritas kriptografi rantai audit Ascon-Hash256                                                             |

---

## 7. Apa yang Diamati saat Uji Coba

### A. Log Serial ESP32 (`idf.py monitor`) — *(Jika memakai hardware fisik)*

1. `ADXL345 at 0x53`, `self-test PASS`, `DS18B20 ..., 12 bit` → sensor fisik terbaca sehat.
2. `clock set by SNTP` → waktu sinkron dengan Pi 5.
3. `connected to the broker` → pengiriman window telemetri aktif tiap **1,28 detik** (1024 sampel @ 800 Hz, schema `telemetry_window.v2` saat spektral aktif).

### B. Tampilan Operator Dashboard (`http://127.0.0.1:8099/`)

1. **Banner Sumber Data:** Selalu terlihat — **`DEMO / SYNTHETIC DATA`** saat pakai simulator/demo, atau **`LIVE HARDWARE`** saat pakai ESP32 nyata.
2. **Overview:** Menampilkan diagram **Assurance Pipeline** 4 tahap, ringkasan Gateway, dan kartu tiap node. Saat node berstatus **`CHECK_EQUIPMENT`** dengan data spektral `v2`, kartu otomatis menampilkan kotak **Inspection Hypotheses** (terurut `#1–#2`, lengkap dengan confidence bar, bukti numerik, dan disclaimer `PROP-009`).
3. **Trends:** Menampilkan grafik Vibration, Temperature, Current, dan TrustScore lengkap dengan rentang waktu mulai **`5m`** hingga **`24h`** dan pita mode operasi.
4. **Alerts & history:** Klik alert/keputusan untuk melihat detail penuh (`TrustGuard`, semua metode deteksi, daftar lengkap **Inspection Hypotheses**, payload window tersimpan, serta form **Feedback Teknisi** dengan dropdown opsional **`confirmed_fault_code`**).
5. **Tools → Baselines / Methods / Replay:**
   - **Baselines:** Masukkan API Token (jika dikonfigurasi), rekam baseline `OFF`, `STARTUP`, dan `STEADY` (sekaligus menyimpan *spectral baseline*), lalu aktifkan.
   - **Methods:** Menampilkan perbandingan metode (`fixed`, `zscore`, `mahalanobis`), **Fault-Signature Inspection Summary (24 h)**, **PBR & Carbon-MRV Ledger**, **Prognostics**, **Calibration**, dan tombol **Run labelled evaluation**.
   - **Replay:** Jalankan skenario offline langsung dari browser (termasuk skenario baru seperti `equipment_unbalance`, `equipment_cavitation`, `sensor_fault_during_unbalance`) untuk melihat hasil evaluasi terhadap *ground truth*.

### C. Tampilan 3D Hardware & PBR Rig Viewer (`http://127.0.0.1:8099/3d/`)

- Putar 360° (drag), geser (right-drag / Shift+drag), zoom (scroll/pinch), atau klik komponen (Pompa, GY-291, DS18B20, CT, ESP32-32U, Raspberry Pi 5, 6-Kolom PBR) untuk melihat spesifikasi & pinout.
- Gunakan panel kiri untuk berpindah skenario PBR, mengaktifkan **Active Cooler Pi 5**, **Studio Light**, **Exploded View**, atau mencentang **Live Gateway Sync** (otomatis menyorot komponen 3D berdasarkan hipotesis C11 teratas dari `/api/nodes`).

### D. Skenario Uji Demo Aman (Hardware Fisik maupun Simulator)

- **Uji Trust Gate (Sensor Fault):** Cabut sementara `DQ` DS18B20 / lepas ADXL345 (atau jalankan skenario `sensor_fault_during_unbalance`) → sistem wajib memblokir diagnosis mesin, menampilkan **`CHECK_SENSOR`** (`is_trusted = false`), dan menghasilkan **`0` hipotesis** (`untrusted_check_equipment = 0`, `untrusted_with_hypotheses = 0`).
- **Uji Anomali Mekanis:** Getarkan/ketuk dudukan ADXL345 terus-menerus selama > 4 detik (≥ 3 window) saat sensor sehat (atau jalankan `equipment_unbalance` / `equipment_cavitation`) → sistem memicu **`CHECK_EQUIPMENT`** beserta hipotesis inspeksi terurut.
- **Uji Offline & Cache:** Matikan koneksi internet saat Dashboard terbuka → font self-hosted, ikon Tabler, dan seluruh UI (`algaops-shell-v8`) tetap tampil normal tanpa panggilan eksternal.

---

## 8. Cara Membaca & Menginterpretasikan Hasil

### A. Empat Status Keputusan Utama (`Outcome`)

| Status                        | Arti Teknis                                                                                                                                       | Tindakan Operator / Teknisi                                                                                                             |
| :---------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------- |
| **`NORMAL`**          | Data sensor terpercaya (`is_trusted = true`) dan kondisi peralatan dalam batas normal                                                           | Tidak perlu tindakan; lanjutkan operasi                                                                                                 |
| **`CHECK_SENSOR`**    | **Layer 1 TrustGuard mendeteksi data tidak valid** (sensor macet, kabel lepas, CRC gagal, timestamp meloncat, paket hilang, stream timeout) | **Jangan bongkar pompa!** Periksa kabel, konektor, sensor ADXL345/DS18B20, atau Wi-Fi. Evaluasi mesin & hipotesis diblokir total. |
| **`CHECK_EQUIPMENT`** | Data **100% terpercaya** dan melewati ambang anomali mekanis/termal selama ≥ 3 window berturut-turut                                       | Lakukan inspeksi fisik terarah pada pompa/blower mengikuti **Inspection Hypotheses** teratas.                                     |
| **`NOT_EVALUATED`**   | Data terpercaya, tetapi baseline untuk mode operasi tersebut belum diaktifkan atau sedang transien                                                | Lakukan perekaman dan aktivasi baseline di **Tools → Baselines**, atau tunggu stabil.                                            |

### B. Sembilan Kode Hipotesis Gangguan (`v2.1.0`, Advisory Non-Diagnostik `PROP-009`)

Hanya dievaluasi oleh inti C11 saat `is_trusted == true` dan `mode == STEADY`:

1. **`UNBALANCE`** (`ROTOR_IMPELLER`) — dominan 1× radial → cek penumpukan biofilm/kerak atau ketidakseimbangan impeller.
2. **`MISALIGNMENT`** (`COUPLING`) — rasio 2×/1× atau aksial/radial tinggi → cek keselarasan poros & kopling.
3. **`LOOSENESS`** (`MOUNTING`) — banyak harmonik sinkron 3×..12× & 0,5× → cek kekencangan baut angkur & rangka.
4. **`CAVITATION_AIRLOCK`** (`HYDRAULIC`) — broadband non-sinkron + kurtosis/crest tinggi + arus motor turun → cek saringan isap, air-lock, atau level kultur.
5. **`IMPELLER_BPF`** (`IMPELLER_BLADES`) — puncak sempit frekuensi lewat sudu (`Z × 1×`) → cek sumbatan parsial pada sudu impeller.
6. **`ELECTRICAL_2LF`** (`MOTOR_ELECTRICAL`) — puncak 100 Hz (2× PLN 50 Hz) → cek koneksi terminal/tegangan fasa motor.
7. **`HYDRAULIC_OVERLOAD`** (`PROCESS_LOAD`) — arus naik signifikan dengan getaran dekat baseline → cek sparger $\text{CO}_2$ tersumbat / head-loss.
8. **`COOLING_THERMAL`** (`MOTOR_COOLING`) — suhu casing tinggi sementara getaran & arus normal → cek kipas pendingin, shroud, atau paparan panas matahari.
9. **`BEARING_SUSPECT`** (`BEARING`) — energi HF & kurtosis naik tanpa penurunan arus → **keyakinan dibatasi ketat ≤ 50%** karena batas 800 Hz (Nyquist 400 Hz) ADXL345; konfirmasi dengan alat ukur frekuensi tinggi.

Lihat penjelasan lengkap & batasan fisika di [`docs/fault-signatures-guide.md`](../fault-signatures-guide.md).

### C. Indikator Kunci Lainnya

- **Trust Score (`0–100`):** Jika `< 60` atau terdapat *blocking flag* (`ACCEL_MISSING`, `VIB_STUCK`, `TEMP_CRC_ERROR`, `BAD_TIMESTAMP`, `STREAM_TIMEOUT`, dll.), **Trust Gate** menekan evaluasi mesin dan seluruh hipotesis.
- **Operating Mode (`OFF` / `STARTUP` / `STEADY`):** Memisahkan lonjakan getaran normal saat motor baru menyala (`STARTUP`, 20 detik pertama) agar tidak memicu alarm palsu.
- **Tab `Audit & Export`:** Menampilkan `head_seq` dan hash **Ascon-Hash256 (NIST SP 800-232)** berantai (*tamper-evident*). File `.zip` *Evidence Bundle* dapat diverifikasi secara offline dengan `python -I tools/verify_evidence.py <file.zip>`.
- **Feedback Teknisi (Tab `Alerts & history`):** Catat `true_alarm` / `false_alarm` / `unsure` plus pilihan opsional **`confirmed_fault_code`** setelah inspeksi fisik untuk kebutuhan kalibrasi berbasis bukti.
