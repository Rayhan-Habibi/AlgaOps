# Analisis Realitas Industri Fotobioreaktor (PBR) PT. Algatek Karbon Nusantara & Evolusi Arsitektur AlgaOps

**Penulis:** Autonomous Lead Engineer & R&D Architect  
**Perspektif:** *First-Principles Plant Owner & Chief Engineer Photobioreactor CCU*  
**Konteks Mitra Sasaran:** PT. Algatek Karbon Nusantara (Pilot PLTGU PLN Nusantara Power Muara Karang, Outdoor CCU PBR PT Zekindo Cikarang, dan Upstream Migas Pertamina EP SP Subang)

---

## 1. Pertanyaan Kritis: "Apakah PT Algatek Sebenarnya Butuh AlgaOps, atau Tidak?"

Mari kita jawab secara **jujur, tajam, dan tanpa bias pembuat produk** — seolah-olah kita sendiri adalah pemilik pabrik dan Kepala Operasi Fotobioreaktor (PBR) di **PT. Algatek Karbon Nusantara**.

### A. Realitas Peralatan PBR Mikroalga di Lapangan (PT Algatek)
Berdasarkan publikasi resmi PT Algatek Karbon Nusantara dan dua studi empiris ITB pada sistem Algatek (Fathin 2026 di PLTGU Muara Karang; Vercellino 2026 tentang model bisnis CCU mikroalga):
1. **Profil Instalasi Nyata:** Algatek mengoperasikan **Outdoor Industrial Photobioreactors** (kolom vertikal / tubular transparan) di lingkungan industri berat dan terpencil: dekat cerobong *flue gas* pembangkit listrik (**UP Muara Karang**), kawasan industri kimia (**Cikarang**), hingga fasilitas hulu migas (**SP Subang Pertamina EP**).
2. **Sistem yang Sudah Dimiliki Algatek:** Algatek **sudah memiliki** *IoT Smart Monitoring System* untuk parameter proses biologi-kimia kultur: **intensitas cahaya, $\text{CO}_2$, pH, dan temperatur media**, serta pencahayaan terotomasi.
3. **Titik Kritis Fisika-Biologi PBR:**
   - Mikroalga tidak mati dalam 5 detik jika pH bergeser sedikit, **tetapi kultur mikroalga akan kolaps (*culture crash*) jika sirkulasi atau aerasi $\text{CO}_2$ berhenti/menurun drastis di siang hari**: terjadi stratifikasi termal di bawah terik matahari tropis, akumulasi oksigen terlarut ($\text{O}_2$ *inhibition*), kelaparan $\text{CO}_2$, dan *biofouling* dinding reaktor.
   - Sebaliknya, menurut tesis ITB (Fathin 2026), meski efisiensi serapan $\text{CO}_2$ mencapai rata-rata **77,27%**, nilai *Global Warming Potential* (GWP) masih **8,49 kg $\text{CO}_2$-eq per kg $\text{CO}_2$ tertangkap**, dengan **konsumsi listrik peralatan bantu budidaya (blower aerasi & pompa sirkulasi 24/7) sebagai penyumbang beban karbon/biaya terbesar!**
   - Menurut studi bisnis ITB (Vercellino 2026), klien B2B industri (PLN, Pertamina, pabrik kimia) menuntut **data kinerja operasi dan pengurangan emisi yang valid, transparan, dan dapat diaudit (MRV — *Measurement, Reporting, and Verification*)**.

---

### B. Vonis Jujur: Kapan AlgaOps DITOLAK vs Kapan AlgaOps SANGAT DIBUTUHKAN?

#### ❌ AlgaOps AKAN DITOLAK jika hanya dijual sebagai *"Alat Deteksi Kerusakan Bearing Satu Pompa Kecil"*:
Jika kita datang ke tim engineering Algatek hanya menawarkan *"pendeteksi getaran pompa seharga Rp4,75 juta untuk satu pompa air/blower kecil"*, reaksi jujur pemilik PBR adalah:
1. *"Blower aerasi / pompa sirkulasi skala modul PBR harganya hanya Rp1,5 – Rp7 juta dan kami punya unit cadangan di gudang. Untuk apa memasang gateway terpisah hanya demi getaran bearing?"*
2. *"Masalah harian kami di lapangan BUKAN sekadar bearing pompa aus setelah 2 tahun! Masalah mingguan kami adalah **sparger/diffuser $\text{CO}_2$ mampet oleh kerak kalsium & biofilm alga**, **pompa sirkulasi kemasukan udara (air-lock/kavitasi)**, **panas terik matahari Cikarang/Muara Karang ($39\text{–}42\,^\circ\text{C}$) yang memicu alarm suhu palsu**, serta **sensor lapangan yang ngaco terkena embun/biofilm**!"*

#### ✅ Mengapa Konsep Inti AlgaOps SEBENARNYA SANGAT BERGUNA — dan Bagaimana Mengubahnya Menjadi **"Wajib Punya" (*Must-Have*)** bagi Algatek:
Ketika kita membedah masalah operasional Algatek di Muara Karang, Cikarang, dan SP Subang, **empat pilar inti AlgaOps justru menyentuh titik buta (*blind spot*) yang belum dimiliki *Smart Monitoring System* Algatek**, asalkan kecerdasannya diperluas ke konteks proses PBR:

| Titik Sakit Nyata Pemilik PBR (Algatek) | Apa yang Terjadi Tanpa AlgaOps | Mengapa AlgaOps (Versi Evolusi) Sangat Dibutuhkan |
|---|---|---|
| **1. *Alarm Fatigue* & Sensor Lapangan Ngaco di Lingkungan Basah/Panas** | Konektor lembap, I2C longgar, Wi-Fi terputus di area pipa baja/migas $\rightarrow$ data *stuck* tampak normal atau memicu alarm palsu $\rightarrow$ teknisi dikirim sia-sia ke lokasi terpencil (mis. SP Subang). | **TrustGuard + Sensor Path Health Index (`0–100`)** memisahkan secara tegas *"kabel/sensor/Wi-Fi bermasalah"* (`CHECK_SENSOR`) dari *"peralatan bantu PBR bermasalah"* (`CHECK_EQUIPMENT`). Teknisi membawa alat yang tepat! |
| **2. Sparger Mampet (*Biofouling*) vs Kavitasi / *Air-Lock* Pompa** | Sensor pH/DO baru bereaksi *setelah* transfer massa $\text{CO}_2$ gagal dan kultur mulai stres. Monitor getaran biasa tidak bisa membedakan pompa kosong (*air-lock*) vs pipa/sparger tersumbat. | **Bivariate PBR Auxiliary Signature (Getaran + Arus CT + Suhu + Crest Ratio)** pada jendela `STEADY` terpercaya membedakan indikasi **Air-Lock/Kavitasi** (*getaran/crest naik, arus motor TURUN karena impeller kehilangan beban fluida*) vs **Sparger Mampet/Head-Loss** (*arus & suhu motor NAIK akibat tekanan balik*). |
| **3. Cuaca Panas Outdoor Tropis vs Motor Overheat** | Di siang hari outdoor PBR, suhu casing naik karena radiasi matahari sehingga alarm ambang tetap ($45\,^\circ\text{C}$) terus berbunyi palsu. | **Multi-Feature Thermal Context** membedakan kenaikan suhu casing *tanpa* kenaikan arus/getaran (efek termal lingkungan/ventilasi) dari kenaikan suhu *disertai* lonjakan beban arus motor. |
| **4. Risiko Kultur Kolaps Saat Siang (*Photoperiod Aeration Loss*)** | Blower/pompa mati (`OFF`) saat siang hari ketika fotosintesis & injeksi $\text{CO}_2$ aktif $\rightarrow$ kultur mengalami *photo-oxidative crash* dalam hitungan jam. | **Read-Only PBR Context Correlation** menyilangkan status mode pompa (`OFF`/`STEADY`) dengan CSV PBR berizin (cahaya/aliran $\text{CO}_2$) tanpa menyentuh PLC, memberi peringatan dini jika aerasi mati saat *photoperiod* aktif. |
| **5. Beban Listrik Parasitik (Isu #1 GWP ITB) & Bukti Audit Karbon B2B (MRV)** | Klien industri (PLN/Pertamina) butuh bukti tak terbantahkan berapa jam reaktor benar-benar beroperasi aktif dan berapa listrik parasitik yang diserap pompa/blower. | **Ascon-Hash256 Carbon-MRV Operational & Energy Ledger**: mengubah rantai audit kriptografi menjadi bukti *Trust-Verified Uptime Ratio*, *Duty Cycle*, dan *Conditional Specific Electrical Energy (Wh/jam aktif)* yang tahan manipulasi (*tamper-evident*) untuk laporan ESG/karbon! |
| **6. Aturan Keselamatan HSE Ketat di Pembangkit & Migas (PLN / Pertamina)** | Dilarang keras memotong kabel panel PLC eksisting, melubangi pipa kultur steril, atau mengirim data operasi internal ke cloud publik. | **100% Non-Invasive Read-Only Retrofit + Offline-First Local LAN**: pemasangan luar casing + *split-core CT* via *line splitter* + operasi penuh tanpa internet di Raspberry Pi 4 lokal. |

---

## 2. Kesimpulan Strategis: Transformasi Posisi Produk AlgaOps

Agar langsung diterima oleh direksi teknis dan tim lapangan PT Algatek Karbon Nusantara, posisi AlgaOps dipertajam dari:
- **Posisi Lama (Sempit):** *"Modul deteksi anomali getaran satu pompa/blower pendukung PBR."*
- **Posisi Evolusi (Solusi Industri PBR Utuh):**  
  **"Sistem *Trust-Gated Operational, Hydraulic & Carbon-MRV Assurance* untuk Peralatan Bantu Fotobioreaktor: Menjamin Keandalan Aerasi/Sirkulasi Pencegahan *Culture Crash* sekaligus Menyediakan Bukti Jam Operasi & Energi Parasitik yang Dapat Diaudit Kriptografi tanpa Mengintervensi PLC."**

Keunggulan perubahan ini: **100% konsisten dengan seluruh batasan Proposal resmi** (tetap *read-only*, tetap *offline-first*, tetap memakai ESP32 + ADXL345 + DS18B20 + CT opsional + Raspberry Pi 4 + C11 TrustGuard + Ascon-Hash256, dan tetap tidak mengklaim penghematan $\text{CO}_2$ tanpa data pembanding), namun **nilai jualnya bagi Algatek meningkat berkali-kali lipat**.

---

## 3. Implementasi Teknis Nyata yang Dikembangkan ke Dalam Sistem (Wave 2)

Berdasarkan analisis di atas, arsitektur AlgaOps langsung dikembangkan lebih lanjut melalui empat kapabilitas baru yang terintegrasi penuh:

1. **PBR Process-Auxiliary & Carbon-MRV Operational Assurance Engine (`gateway/algaops_gateway/analytics/pbr_assurance.py`):**
   - **MRV Operational & Trust-Verified Uptime Ledger:** Menghitung durasi terpantau, jam aerasi/sirkulasi aktif (`STARTUP` + `STEADY`), *duty cycle*, serta **`trust_verified_uptime_ratio`** (proporsi waktu aktif yang tervalidasi penuh oleh TrustGuard & rantai Ascon).
   - **Conditional Parasitic Energy Assurance (`Performance & Energy Assurance`):** Menghitung arus rata-rata `STEADY`, daya semu (`VA`), dan estimasi energi listrik (`kWh` & `Wh/jam operasi aktif`) **hanya bila** sensor CT (`current_a`) tersedia, terpercaya, dan tegangan nominal dikonfigurasi secara eksplisit (tanpa fabrikasi angka penghematan $\text{CO}_2$).
   - **PBR-Specific Bivariate Inspection Hypotheses (Read-Only, `PROP-009` Compliant):** Memetakan pola deviasi multivariat `(vib_rms_g, current_a, temp_c, crest_ratio)` pada jendela `STEADY` terpercaya ke hipotesis inspeksi spesifik PBR:
     - `unloaded_cavitation_or_airlock_watch` (getaran/crest naik + arus motor turun)
     - `sparger_fouling_or_headloss_watch` (arus motor & termal naik akibat beban balik sparger/pipa)
     - `ambient_or_cooling_thermal_watch` (suhu casing tinggi tanpa lonjakan arus/getaran — efek radiasi panas outdoor)
     - `aeration_interruption_during_photoperiod_watch` (pompa `OFF` saat konteks CSV PBR menunjukkan fase pencahayaan/injeksi $\text{CO}_2$ aktif)
   - Diekspos melalui REST API (`GET /api/analytics/pbr-assurance`), CLI (`algaops-gateway pbr-assurance`), dan halaman analitik Dashboard (`#/models`).

2. **Diagram Arsitektur Sistem Berevolusi Resolusi Tinggi (`assets/design/AlgaOps_Evolved_Architecture.svg` & `.png`):**
   - Memvisualisasikan arsitektur 5-lapis dari rig pompa & kolom PBR Algatek $\rightarrow$ akuisisi ESP32 $\rightarrow$ MQTT lokal ber-ACL $\rightarrow$ C11 Core Trust Gate + SQLite Ascon-Hash256 + Engine Analitik Wave 1 & 2 (Prognostics, Feedback Calibration, PBR & Carbon-MRV Assurance) $\rightarrow$ Dashboard & 3D Digital Twin.

3. **Aplikasi Web Khusus Visualisasi 3D Interaktif Alat AlgaOps (`viewer3d/` & Endpoint `/3d/`):**
   - Mesin WebGL2 3D *zero-dependency* (100% *offline-first* & patuh CSP ketat tanpa CDN luar) yang memodelkan secara tiga dimensi seluruh komponen fisik AlgaOps + rak Fotobioreaktor 6-kolom mikroalga bergelembung $\text{CO}_2$:
     - Dapat **diputar 360° (*orbit*), digeser (*pan*), diperbesar (*zoom*)** dengan mouse maupun layar sentuh.
     - Dilengkapi **Exploded View Slider** (membuka tutup akrilik IP65 ESP32 & memperlihatkan susunan internal sensor), **X-Ray Glass Cutaway** (melihat putaran impeller tembaga di dalam rumah pompa), **Component Picking** (klik komponen 3D untuk membaca spesifikasi pinout/fungsi), serta **Simulator Skenario Live** (`Normal`, `Sensor Stuck / Loose Wire`, `Pump Cavitation / Air-Lock`, `Sparger Biofouling Head-Loss`).
