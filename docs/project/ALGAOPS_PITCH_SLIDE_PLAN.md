# AlgaOps Edge Assurance — Rencana Slide Presentasi Pitching 10 Menit

> **Konteks Lomba:** Program Pendanaan Hackathon DeepTech 2026 (Track 03 — *Smarter & Sustainable Industry*, Universitas Padjadjaran & Kemdiktisaintek / LPDP) — Universitas Andalas  
> **Durasi Target:** **10 Menit Presentasi** (`11` Slide Inti) + **5–10 Menit Tanya-Jawab** (`3` Slide Cadangan / *Appendix*)  
> **Aturan Kejujuran Teknis (`AGENTS.md`):** Pisahkan secara tegas bukti **Simulasi Sintetis (`E3`)**, **Bench Hardware ESP32 (`E4`)**, dan rencana validasi **Rig Pompa Lab / Raspberry Pi 5 (`E5–E6`, TKT 3)** serta mitra prospektif **PT. Algatek Karbon Nusantara** (jangan pernah mengklaim *tamper-proof*, diagnosis ISO tersertifikasi, atau penghematan $\text{CO}_2$ yang belum diukur di lapangan).

---

## Peta Alokasi Waktu (Total 10:00 Menit)

| Slide | Judul Slide | Durasi | Tujuan Utama di Mata Juri |
| :---: | :--- | :---: | :--- |
| **01** | Sampul & Identitas Solusi | `0:30` | Mengunci identitas DeepTech: *Trust-Gated, Offline-First, Read-Only* |
| **02** | Masalah Nyata di Fotobioreaktor Mikroalga (PBR) | `1:00` | Membuktikan urgensi nyata (*culture crash* + *alarm fatigue* sensor lapangan) |
| **03** | Mengapa Monitoring IoT Biasa Gagal? (*Garbage In, False Alarm Out*) | `0:50` | Menunjukkan celah teknis yang belum diselesaikan IoT konvensional |
| **04** | Solusi: Arsitektur 3-Lapis **AlgaOps Edge Assurance** | `1:10` | Menjelaskan pembagian tugas tegas **ESP32 vs Raspberry Pi 5** + *Read-Only* |
| **05** | Inovasi Inti #1: **The Trust Gate (`PROP-002`)** | `0:50` | Membedakan `CHECK SENSOR` vs `CHECK EQUIPMENT` sebelum diagnosis |
| **06** | Inovasi Inti #2: **Mengapa AlgaOps TIDAK Memakai Black-Box ML?** | `1:15` | **Poin kunci DeepTech:** argumen fisika spektral + *per-asset baseline* vs ML |
| **07** | Inovasi Inti #3: **Audit Kriptografi `Ascon-Hash256` & Carbon-MRV** | `0:45` | Menjawab kebutuhan audit data & *tamper-evident* (NIST SP 800-232) |
| **08** | **Demo Singkat / Bukti Hardware & Dashboard Nyata** | `1:30` | Menunjukkan ESP32 `800 Hz` live, `OFF→STARTUP→STEADY`, & *Trust Gate* |
| **09** | Hasil Evaluasi Kuantitatif & Transparansi Bukti (`E1–E4`) | `0:50` | Menampilkan metrik terukur (29 skenario, 29.761 window, `0` error atribusi) |
| **10** | Peta Jalan Validasi **TKT 2 → TKT 3 → TKT 4–5** & Keamanan Retrofit | `0:45` | Menunjukkan kedewasaan riset (rig pompa lab → kalibrasi mitra PT. Algatek) |
| **11** | Penutup & Dampak Strategis Industri CCU Indonesia | `0:35` | Merangkum nilai investasi rendah, nol risiko kontrol, siap uji TKT 3 |

---

## Rincian Konten per Slide

### Slide 01 — Sampul (`0:30`)
- **Judul:** **AlgaOps Edge Assurance**
- **Subjudul:** *Sistem Edge Trust-Gated untuk Integritas Data & Diagnosis Peralatan Bantu Fotobioreaktor Mikroalga*
- **Tagline (3 Pilar):** `Offline-First` · `Strictly Read-Only Retrofit` · `Ascon-Hash256 Tamper-Evident`
- **Visual:** Logo AlgaOps + render 3D rig hardware (`docs/assets/design/`) atau screenshot Dashboard + foto fisik node ESP32.
- **Narasi Pembuka:** *"Pabrik penangkap karbon mikroalga bergantung penuh pada pompa sirkulasi dan blower aerasi 24 jam. Namun di lapangan tropis yang lembap, sensor sering rusak lebih dulu daripada pompanya. Kami membangun AlgaOps — sistem edge yang memverifikasi kepercayaan data lebih dulu sebelum berani membunyikan alarm kerusakan mesin."*

---

### Slide 02 — Masalah Nyata di Industri PBR Mikroalga (`1:00`)
- **Headline:** **Dua Ancaman Senyap pada Fotobioreaktor Mikroalga CCU**
- **Isi Slide (maks 4 poin padat):**
  1. **Risiko *Culture Crash*:** Pompa sirkulasi & *aeration blower* menjaga pelarutan $\text{CO}_2$, nutrisi, dan mencegah pengendapan biomassa. Kavitasi pompa atau *sparger* mampet menurunkan suplai gas/sirkulasi secara diam-diam.
  2. **Lingkungan Tropis & Industrial Ekstrem:** Kelembapan tinggi, korosi kabel, debu, dan sinyal Wi-Fi tak stabil membuat sensor di lapangan sering macet (*stuck*), longgar (*NACK*), atau kehilangan paket.
  3. ***Alarm Fatigue* & Bongkar Pompa Sia-Sia:** Sistem monitoring biasa tidak bisa membedakan **kabel sensor kendor** dengan **pompa benar-benar rusak**, sehingga memicu *false alarm* berulang dan teknisi mulai mengabaikan sistem.
  4. **Kebutuhan Bukti MRV Karbon:** Proyek *Carbon Capture & Utilization* (CCU) membutuhkan log operasional peralatan bantu yang tidak mudah dimanipulasi (*tamper-evident*).
- **Visual:** Skema kolom PBR + pompa sirkulasi & blower (`docs/assets/design/AlgaOps_Field_Installation_Mounting_Guide.png` atau screenshot `3D Rig`).
- **Catatan Kejujuran:** Sebutkan **PT. Algatek Karbon Nusantara** secara akurat sebagai *calon mitra validasi industri prospektif* di ekosistem CCU Indonesia.

---

### Slide 03 — Celah Sistem IoT Konvensional (`0:50`)
- **Headline:** **Mengapa IoT Monitoring Biasa Gagal di Lapangan: *"Garbage In, False Alarm Out"***
- **Isi Slide (Perbandingan 2 Kolom):**
  - **Monitoring IoT Konvensional (Tanpa *Trust Gate*):**
    - Sensor rusak / kabel putus / jam meleset → langsung diumpankan ke detektor anomali.
    - Hasil: **40 jendela alarm palsu pompa rusak** pada uji 8 jam (`B0 Naive Ungated`, F1 hanya `66,37%`).
    - Butuh internet *cloud* kontinu & rentan terhadap modifikasi log lokal.
  - **Pendekatan AlgaOps (*Trust-Gated Assurance*):**
    - Memisahkan secara tegas **kualitas data (`CHECK SENSOR`)** dari **kesehatan mesin (`CHECK EQUIPMENT`)**.
    - Hasil: **`0` alarm pompa palsu pada data sensor rusak** (`untrusted_check_equipment = 0`), berjalan **100% offline di LAN lokal**.
- **Visual:** Diagram alir perbandingan sederhana 2 baris (Merah: *Sensor Fault → Alarm Pompa Palsu* vs Hijau-Biru: *Sensor Fault → Trust Gate Terkunci → `CHECK SENSOR`*).

---

### Slide 04 — Arsitektur Sistem 3-Lapis & Pembagian Tugas Hardware (`1:10`)
- **Headline:** **Arsitektur *Strictly Read-Only Retrofit*: Tanpa Menyentuh PLC atau Kultur Alga**
- **Visual Utama:** Diagram arsitektur resmi `docs/assets/design/AlgaOps_Evolved_Architecture.png`.
- **Isi Slide (Tabel Pembagian Tugas — Wajib Jelas agar Juri Paham Peran ESP32 vs Raspi!):**

| Lapisan | Perangkat | Tugas Tegas | Batas Keamanan (`PROP-001`) |
| :--- | :--- | :--- | :--- |
| **Sensor Non-Invasif** | ADXL345 (`800 Hz`) + DS18B20 (`12-bit`) + CT Opsional | Menempel di luar casing pompa/blower (kultur & kelistrikan tak disentuh) | Zero kontak cairan & zero kabel ke panel kontrol |
| **Edge Sensor Node** | **ESP32-32U** (`240 MHz`, FreeRTOS *Double-Buffer*) | Akuisisi `800 Hz`, ringkasan fitur + FFT `1024` titik, *ring buffer* 256 window, **pelapor jujur error hardware** (`I2C`, `CRC`, `FIFO`) | `0` pin aktuator, `0` *subscribe* perintah MQTT |
| **Edge Assurance Gateway** | **Raspberry Pi 5** (C11 `libalgaops` + Python + SQLite WAL) | **Seluruh otak keputusan:** Layer 1 `TrustGuard`, Layer 2 Diagnosis Mesin & PBR, Layer 3 Rantai Hash `Ascon-Hash256`, & Web Dashboard lokal | Koneksi *read-only* lokal, tanpa internet/*cloud* |

- **Catatan Speaker:** Tegaskan bahwa **ESP32 tidak menghitung `TrustScore` atau membuat keputusan alarm** — ESP32 hanya pengumpul sinyal & pelapor kejujuran hardware, sedangkan seluruh keputusan deterministik terpusat di mesin C11 pada Gateway Raspberry Pi.

---

### Slide 05 — Inovasi Inti #1: The Trust Gate (`PROP-002`) (`0:50`)
- **Headline:** **Layer 1 `TrustGuard`: Verifikasi 22 Sinyal Integritas Sebelum Menilai Mesin**
- **Isi Slide:**
  - Setiap jendela telemetri (`1,28 detik` / `1024` sampel) melewati **22 pemeriksaan integritas C11**: kelengkapan sampel, *sequence gap* (RFC 1982), duplikat/urutan terbalik, sinkronisasi waktu SNTP, sensor macet (*stuck* `0` variansi), lonjakan tak fisik, konsistensi lintas-sensor, dan *boot self-test* ADXL345.
  - **Invarian Keras (`PROP-002`):** Jika `is_trusted == false` (`TrustScore < 60` atau ada *blocking flag*):
    1. Evaluasi kesehatan pompa/blower **dikunci (*suppressed*)**.
    2. Status paksa menjadi **`CHECK SENSOR`** (bukan `CHECK EQUIPMENT`).
    3. Rekaman *baseline* sehat **dilarang diperbarui** agar data korup tidak meracuni *baseline*.
  - **Mode Operasi 3-Tahap (`OFF` → `STARTUP 20 dtk` → `STEADY`):** Menahan diagnosis komponen spesifik selama 20 detik awal *start-up* pompa agar hentakan awal (*inrush*) tidak memicu alarm palsu.
- **Visual:** Screenshot kartu Dashboard baru yang memperlihatkan `MACHINE OPERATING STATE (OFF / STARTUP 20s / STEADY)` + gauge `TrustScore`.

---

### Slide 06 — Inovasi Inti #2: Mengapa AlgaOps **SENGAJA Tidak Menggunakan Machine Learning (*Black-Box ML*)**? (`1:15`)
> **SLIDE PENENTU DEEPTECH** — Posisikan keputusan *No Black-Box ML* sebagai **keunggulan rekayasa industri yang sadar keterbatasan lapangan**, bukan kekurangan fitur!

- **Headline:** **Fisika Spektral + Statistik Adaptif Deterministik: Mengapa Kami Sengaja Menghindari *Black-Box ML*?**
- **Isi Slide (6 Alasan Rekayasa Kuat):**
  1. **Realitas *Zero-Failure Data* (*Cold-Start Problem*):** Di pabrik PBR nyata, tidak ada pemilik aset yang mau merusak pompa/blower mahal demi mengumpulkan ribuan label kerusakan untuk melatih *Deep Learning*. AlgaOps cukup merekam **30 window (~38 detik) kondisi sehat (*Baseline `STEADY`*)** dan langsung siap kerja di Hari ke-1 (*Day-1 Deployable*).
  2. **Menghindari Jebakan *Domain Shift* Dataset *Open-Source*:** Model ML yang dilatih pada dataset publik (CWRU, NASA IMS, Paderborn — memakai piezoelektrik mahal `12–48 kHz`) rawan gagal (*False Positive / False Negative*) saat dipindah ke MEMS ADXL345 `800 Hz` di pompa PBR ber-rangka PVC. AlgaOps memakai **Baseline per-aset (`Z-Score` & `Regularized Mahalanobis`)** ditambah **rasio fisika tanpa satuan** (`1X/Overall`, `2X/1X`, `Axial/Radial`, `Kurtosis`, `Non-Sync Ratio`) yang adaptif lintas mesin.
  3. **100% Transparan & Dapat Diaudit (*Glass-Box*, Bukan *Black-Box*):** Teknisi lapangan tidak butuh angka misterius *"skor AI 0,87"*. Mesin C11 AlgaOps mengeluarkan bukti fisik eksak beserta bagian spesifik yang perlu dicek (*Motor–Shaft Coupling*, *Suction Line & Impeller Chamber*, *Rotor/Impeller*, *Baseplate Bolts*) dengan status jujur **`Advisory Only` (`PROP-009`)** — termasuk batas sadar **≤ 50% untuk Bearing** karena plafon `800 Hz` ADXL345.
  4. **Deterministik & Ringan di *Edge Offline-First*:** Seluruh mesin analisis ditulis dalam **C11 *zero-dependency*** tanpa GPU, tanpa Python ML runtime berat, dan tanpa *cloud* — latensi keputusan **`< 25 ms` (p95)** dengan penggunaan memori statis yang dapat diprediksi.
  5. **Jaminan Matematis Invarian Keamanan (`PROP-002`):** Jaringan saraf *black-box* sulit dijamin tidak salah bereaksi saat input korup. Aturan *Trust Gate* deterministik AlgaOps menjamin **`0` alarm peralatan pada data tidak tepercaya**.
  6. **Siap Evolusi Berbasis Data Lapangan Nyata (*Human-in-the-Loop*):** Fitur *Technician Feedback* (`True alarm` / `False alarm` + kode kerusakan terkonfirmasi) otomatis membangun `calibration_dataset.v1.json` untuk kalibrasi ambang batas nyata pada fase TKT 4–5.
- **Visual:** Tabel perbandingan ringkas **Black-Box ML (Dataset Publik)** vs **AlgaOps Physics + Adaptive Baseline C11** (6 baris: *Kebutuhan Data Rusak, Risiko Domain Shift, Explainability, Kebutuhan Komputasi Edge, Jaminan Trust Gate, Kesiapan Hari-1*).

---

### Slide 07 — Inovasi Inti #3: Rantai Audit Kriptografi `Ascon-Hash256` & Carbon-MRV (`0:45`)
- **Headline:** **Integritas Bukti *Tamper-Evident* Standar NIST SP 800-232**
- **Isi Slide:**
  - **Komitmen Atomik:** Setiap paket telemetri, keputusan `TrustGuard`, perubahan alert, *baseline*, dan umpan balik teknisi disimpan atomik di **SQLite WAL (`synchronous=FULL`)** dan dirangkai dengan **Ascon-Hash256 (NIST SP 800-232)** menggunakan pemisah domain `"AlgaOps/audit/v1\0"`.
  - **Jangkar Eksternal (`checkpoints.jsonl`) & Verifikasi Mandiri:** Paket bukti `.zip` dapat diaudit di PC mana pun tanpa menginstal Gateway lewat `tools/verify_evidence.py`.
  - **Kejujuran Teknis (`PROP-010`):** Kami mendeskripsikannya secara akurat sebagai ***tamper-evident*** (langsung mendeteksi pengubahan/penghapusan di bawah *checkpoint* eksternal), bukan *tamper-proof* absolut terhadap pengambilalihan penuh sistem + *checkpoint*.
  - **Dukungan Carbon-MRV:** Mencatat *duty-cycle* dan jam operasi pompa/blower terverifikasi *trust* sebagai bukti operasional pendukung sistem CCU.
- **Visual:** Screenshot tab **`Audit & Export`** (`CHAIN VERIFIED`, `Ascon-Hash256`) + diagram blok rantai hash `H(domain || prev_hash || seq || canonical_json)`.

---

### Slide 08 — Bukti Prototipe Hardware & Demo Live (`1:30`)
- **Headline:** **Bukan Sekadar Mockup: Hardware Fisik `800 Hz` + Dashboard & 3D Twin Berjalan Real-Time**
- **Isi Slide (3 Bukti Nyata yang Ditampilkan / Didemokan):**
  1. **Hardware Bench Nyata (ESP32-32U + ADXL345 + DS18B20):**
     - `ADXL345` `800 Hz ±8 g` (*self-test* lulus `338 / -333 / 658 LSB`), `DS18B20` `12-bit` terverifikasi CRC-8, CPU `240 MHz` dengan FreeRTOS *double-buffering* → **`0` FIFO overrun, `0` error I2C/CRC, `TrustScore = 100` stabil**.
     - Dilengkapi fitur *self-healing* otomatis bila terjadi kedip daya (*brown-out*) pada ADXL345.
  2. **Demo Live / Rekaman Video Singkat (30–45 detik):**
     - **Momen 1 (`OFF → STARTUP 20s → STEADY`):** Tunjukkan progress bar 20 detik di kartu Dashboard baru.
     - **Momen 2 (`CHECK EQUIPMENT` + Bagian Spesifik):** Getaran pada mode `STEADY` memunculkan panel *latched* komponen spesifik (*Motor–Shaft Coupling*, *Suction Line & Impeller Chamber*) + instruksi inspeksi teknisi.
     - **Momen 3 (`Trust Gate Lock`):** Cabut 1 kabel sensor → sistem langsung beralih ke `CHECK SENSOR` (`Gate locked`) tanpa alarm palsu pompa rusak.
  3. **3D Digital Twin WebGL2 (`/3d/`) Tanpa Internet:** Mempermudah teknisi melihat letak fisik sensor & zona PBR.
- **Visual:** Foto rangkaian fisik bench + screenshot Dashboard `Overview` baru (dengan mode track & kartu diagnosis *latched*) + screenshot `3D Rig`.

---

### Slide 09 — Hasil Evaluasi Kuantitatif & Transparansi Taksonomi Bukti (`0:50`)
- **Headline:** **Terverifikasi Terukur: 29 Skenario (29.761 Window) dengan `0` Kesalahan Atribusi**
- **Isi Slide (Tabel Hasil Resmi `var/eval/full_evaluation.json` — Engine `v2.1.0`, Label Jelas: `E3 Synthetic`):**

| Metode / Metrik (29 Skenario · 29.761 Window) | Precision | Recall | FPR | F1-Score | Catatan Kunci |
| :--- | :---: | :---: | :---: | :---: | :--- |
| `B0` Naive Ungated *(tanpa Trust Gate)* | `94,29%` | `51,20%` | `0,14%` | `66,37%` | **40 alarm palsu** saat sensor rusak |
| `B1` Gated Fixed *(dengan Trust Gate)* | `100,0%` | `51,20%` | `0,00%` | `67,73%` | Aman dari sensor rusak, kurang peka |
| **AlgaOps `Z-Score` *(default STEADY)*** | **`95,76%`** | **`78,90%`** | **`0,20%`** | **`86,52%`** | Adaptif per-aset, `0` alert palsu 8 jam |
| **AlgaOps `Regularized Mahalanobis`** | **`99,41%`** | **`78,98%`** | **`0,03%`** | **`88,02%`** | FPR terendah (`6` window FP dari `22.086`) |

- **KPI Utama Lainnya:**
  - **Episode Detection Rate (`EDR`):** **`100%`** (`32/32` episode; `17/17` episode kerusakan mesin).
  - **Akurasi Hipotesis Komponen (9 Kelas, *Synthetic* `E3`):** **Top-1 `92,49%`** (`887/959`), **Top-3 `92,91%`** (`891/959`).
  - **Invarian Keamanan (`PROP-002`):** `untrusted_check_equipment = 0`, `untrusted_with_hypotheses = 0`, `attribution_errors = 0`.
  - **Kejujuran Sumber Bukti:** Beri badge jelas pada slide: *Metrik tabel = Simulasi Sintetis (`E3`); Bench ESP32+ADXL345+DS18B20 = Hardware Nyata (`E4`).*

---

### Slide 10 — Peta Jalan Validasi TKT 2 → TKT 3 → TKT 4–5 (`0:45`)
- **Headline:** **Disiplin Validasi Bertahap: Dari Bench ke Rig Pompa Lab hingga Lapangan PBR**
- **Isi Slide (3 Tahap Konkret):**
  1. **Status Saat Ini — TKT 2 Terverifikasi + Progres HIL Bench (`E1–E4`):**
     - Seluruh kode C11, firmware ESP32, Gateway Python, Dashboard, 3D Viewer, pengujian otomatis, dan koneksi *live* sensor fisik ESP32 telah berjalan end-to-end.
  2. **Target Jangka Pendek — TKT 3 Penuh (*Proof-of-Concept* Skala Lab, `E5–E6 mini`):**
     - Migrasi Gateway + Mosquitto + `chrony` NTP lokal ke **Raspberry Pi 5** (*100% standalone offline*).
     - Uji fisik terkendali & aman pada **rig pompa sirkulasi / aerator skala lab**: (a) Rekam Baseline `STEADY` sehat (`0` FP), (b) Cabut sensor (`Trust Gate` lock), (c) Simulasi *cavitation/air-lock* aman (batasi *intake* air), (d) Dudukan longgar (*looseness*).
  3. **Target TKT 4–5 — Validasi Lapangan Industri (Mitra Prospektif PT. Algatek Karbon Nusantara):**
     - Pengemasan IP65 tahan lembap/panas tropis + opsional sensor arus CT terisolasi (*line splitter*).
     - Pengumpulan umpan balik teknisi lapangan (`Feedback Calibration`) untuk menyetel ambang batas nyata jangka panjang.
- **Visual:** Diagram alir 3 kolom TKT 2 (Hijau) → TKT 3 (Teal Aktif) → TKT 4–5 (Biru Laut).

---

### Slide 11 — Penutup & Dampak Strategis (`0:35`)
- **Headline:** **Retrofit Murah, Nol Risiko Operasi, Data Terpercaya untuk Industri CCU Indonesia**
- **Isi Slide (3 Nilai Utama):**
  - **Ekonomis & Mudah Diadopsi:** Komponen komersial (*off-the-shelf* ESP32 + MEMS + Raspi), retrofit eksternal *plug-on* tanpa hentikan pabrik atau ubah PLC eksisting.
  - **Memutus *Alarm Fatigue*:** Hanya membangunkan teknisi saat data benar-benar tepercaya — dan langsung memberi tahu *apakah kabel sensornya yang kendor atau komponen pompanya yang perlu dicek*.
  - **Siap Diaudit:** Rekam jejak *Ascon-Hash256* lokal mendukung transparansi operasional dan Carbon-MRV industri mikroalga.
- **Kalimat Penutup:** *"Dengan AlgaOps, teknologi DeepTech bukan berarti menumpuk AI yang rumit di cloud — melainkan memastikan setiap keputusan di tepi pabrik didasari data yang jujur, fisika yang transparan, dan bukti yang bisa diaudit. Terima kasih."*

---

## Slide Cadangan (*Appendix* untuk Sesi Tanya-Jawab Juri)

### Appendix A — Pertanyaan Kritis: *"Bagaimana Jika Terjadi False Positive / False Negative di Pompa Asli?"*
- **Jawaban Kunci:**
  1. Kami **tidak** mengklaim angka simulasi `E3` (`92,49%`) langsung berlaku otomatis di pompa pabrik tanpa kalibrasi.
  2. Setiap pompa wajib melewati **Baseline Capture (`STEADY`, min 30 window)** di lokasi agar `Z-Score / Mahalanobis` menyesuaikan getaran alami mesin tersebut.
  3. Di sisi UI & CLI tersedia **`Feedback Calibration` (`True alarm` / `False alarm`)** yang menghitung *empirical FDR* & simulasi *counterfactual* ambang batas dari hasil cek fisik teknisi.
  4. Semua keluaran dibatasi secara sadar sebagai **peringatan inspeksi teknisi (`PROP-009`)**, bukan *interlock* pemutus pompa otomatis.

### Appendix B — Pertanyaan Kritis: *"Kenapa Pakai ADXL345 `800 Hz`, Padahal Kerusakan Bearing Butuh Frekuensi Tinggi?"*
- **Jawaban Kunci:**
  - Kami **jujur terhadap hukum fisika Nyquist (`400 Hz`)**: ADXL345 `800 Hz` sangat mumpuni untuk mode kerusakan dominan pompa/blower PBR di frekuensi rendah-menengah (**`1X` unbalance `25–50 Hz`, `2X` misalignment `50–100 Hz`, `2×fL` elektrikal `100 Hz`, harmonisa kelonggaran, `BPF` sudu, dan kavitasi *broadband* + *kurtosis***).
  - Untuk indikasi *bearing* (`BEARING_SUSPECT`), mesin C11 **secara sengaja membatasi *confidence* maksimal ≤ 50%** dan menyertakan catatan wajib verifikasi instrumen frekuensi tinggi — menunjukkan integritas ilmiah (*engineering honesty*).

### Appendix C — Pertanyaan Kritis: *"Apakah Sistem Bisa Diretas untuk Mematikan Pompa PBR?"*
- **Jawaban Kunci (`PROP-001`):**
  - **Secara fisik tidak mungkin.** Node ESP32 memiliki **`0` GPIO aktuator/relay**, **`0` panggilan `esp_mqtt_client_subscribe`**, dan Mosquitto ACL membatasi node hanya boleh *publish* ke topik `telemetry` dan `status`. Bahkan jika jaringan Wi-Fi lokal diambil alih, AlgaOps tidak memiliki jalur listrik maupun perintah menuju pompa, blower, atau PLC PBR.
