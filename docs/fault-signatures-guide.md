# Panduan Operator — Fault-Signature Inspection Hypotheses (AlgaOps v2.1.0)

> **Batas Keselamatan & Non-Diagnostik (`PROP-009`):**  
> Hipotesis gangguan (*inspection hypotheses*) yang ditampilkan AlgaOps berfungsi semata-mata sebagai **panduan inspeksi teknisi berbasis fisika sinyal**, **bukan** diagnosis kerusakan bantalan tersertifikasi ISO 20816 / ISO 13373 dan **bukan** interlock keselamatan otomatis.  
> Seluruh hipotesis hanya dievaluasi setelah data lolos **Layer 1: TrustGuard (`is_trusted == true`)** pada mode operasi **`STEADY`**. Jika data tidak tepercaya (`CHECK_SENSOR`), hipotesis wajib diblokir (`hyp_status = SKIPPED`, 0 hipotesis).

---

## 1. Sembilan Hipotesis Gangguan & Tindakan Inspeksi

| Kode | Komponen Target | Ciri Fisika Utama (Bukti Numerik) | Tindakan Inspeksi Teknisi yang Disarankan |
| :--- | :--- | :--- | :--- |
| **`UNBALANCE`** | `ROTOR_IMPELLER` | Energi dominan di frekuensi putar radial `1×` (`ratio_1x_overall`), harmonik `2×/1×` rendah, rasio aksial/radial rendah, kurtosis rendah | Periksa impeller pompa/blower dari penumpukan biofilm/endapan mikroalga, kerak mineral, atau ketidakseimbangan massa rotor. |
| **`MISALIGNMENT`** | `COUPLING` | Harmonik `2×/1×` tinggi dan/atau getaran aksial relatif terhadap radial (`axial_radial_1x`, `axial_radial_2x`) meningkat | Periksa keselarasan (*alignment*) poros motor–pompa, kondisi kopling fleksibel, serta kemungkinan *soft foot* pada kaki motor. |
| **`LOOSENESS`** | `MOUNTING` | Harmonik tinggi (`3×..12×`, `harmonics_ratio`) dan sub-harmonik (`0.5×`) meningkat disertai *crest factor* tinggi | Periksa kekencangan baut angkur pondasi, rangka dudukan pompa, rumah bantalan, serta klem pipa suction/discharge. |
| **`CAVITATION_AIRLOCK`** | `HYDRAULIC` | Energi broadband non-sinkron tinggi (`nonsync_ratio`), kurtosis & *crest factor* melonjak, **arus motor turun** (`current_z <= -1.0`) | Periksa saringan isap (*suction strainer*), jebakan udara (*air-lock*), kebocoran pipa isap, atau level kultur PBR yang rendah. |
| **`IMPELLER_BPF`** | `IMPELLER_BLADES` | Lonjakan puncak sempit pada frekuensi lewat sudu `BPF = Z × 1×` (`bpf_baseline_ratio`, `bpf_1x_ratio`) di atas lantai derau HF | Periksa sudu impeller dari sumbatan parsial, serpihan padat, atau pertumbuhan biofilm yang tidak merata. |
| **`ELECTRICAL_2LF`** | `MOTOR_ELECTRICAL` | Puncak jelas pada `2×` frekuensi jaringan AC (`100 Hz` untuk PLN `50 Hz`, `a2lf_1x_ratio`) saat tidak tumpang-tindih dengan `2×RPM` | Periksa keseimbangan tegangan fasa, sambungan terminal kotak motor, eksentrisitas celah udara stator, atau laminasi longgar (oleh teknisi listrik berwenang). |
| **`HYDRAULIC_OVERLOAD`** | `PROCESS_LOAD` | **Arus motor naik signifikan** (`current_z >= +1.5`), suhu cenderung naik, sementara getaran masih dekat baseline (`vib_z` rendah) | Periksa sparger/diffuser $\text{CO}_2$ PBR dari *biofouling* atau kerak, katup keluar (*discharge valve*) yang setengah tertutup, atau beban gesek pipa. |
| **`COOLING_THERMAL`** | `MOTOR_COOLING` | Suhu casing mendekati/melewati batas atas, sementara getaran **dan** arus motor tetap dekat baseline | Periksa kipas pendingin motor, tutup kipas (*fan shroud*) yang tersumbat, ventilasi sekitar, atau paparan panas matahari langsung pada instalasi luar ruang. |
| **`BEARING_SUSPECT`** | `BEARING` | Energi frekuensi tinggi (`200–380 Hz`) dan kurtosis melonjak **tanpa** penurunan arus motor (*confidence* **dikunci ≤ 50%**) | Lakukan inspeksi pelumasan/suara bantalan dan konfirmasi dengan alat ukur getaran frekuensi tinggi (*envelope analyzer* ≥ 10 kHz). |

---

## 2. Orientasi Sumbu Aksial ADXL345 (Penting untuk `UNBALANCE` vs `MISALIGNMENT`)

Agar rasio **aksial vs radial** akurat:
1. Saat memasang pod **GY-291 (ADXL345)** secara kaku pada rumah pompa/motor, catat sumbu PCB (`X`, `Y`, atau `Z`) yang sejajar dengan **poros putar (sumbu aksial)**.
2. Konfigurasikan indeks sumbu tersebut secara konsisten pada:
   - Firmware ESP32: `CONFIG_ALGAOPS_AXIAL_AXIS` (`0=X`, `1=Y`, `2=Z`, default `0=X`).
   - Kebijakan Gateway (`gateway/config/policy.default.toml`): `[spectral] axial_axis = 0`.
3. Jika jumlah sudu impeller pompa diketahui (mis. `6` sudu), atur `CONFIG_ALGAOPS_IMPELLER_BLADES = 6` dan `[spectral] impeller_blades = 6`. Jika tidak diketahui, biarkan `0` agar aturan `IMPELLER_BPF` nonaktif dengan aman.

---

## 3. Batasan Fisika yang Wajib Diketahui

1. **Batas Lebar Pita 800 Hz (ADXL345):** Dengan frekuensi sampling 800 Hz (Nyquist 400 Hz), sistem **tidak dapat** melakukan demodulasi selubung frekuensi tinggi (2–20 kHz) yang dibutuhkan untuk mendiagnosis cacat bantalan dini (BPFO/BPFI/BSF/FTF). Karena itu, keyakinan `BEARING_SUSPECT` **selalu dibatasi maksimal 50% (`0.50`)** dan tidak pernah mengklaim diagnosis bantalan tersertifikasi.
2. **Tanpa Sensor Fase / Takometer:** Penentuan frekuensi putar `1×` mengandalkan puncak spektrum dominan dengan syarat `SNR >= 4.0`. Pada motor ~3000 RPM (50 Hz) dengan jala-jala PLN 50 Hz, `2×RPM` (~100 Hz) tumpang-tindih dengan `2×LF` (100 Hz); sistem otomatis menandai `SPEC_2X_LF_AMBIGUOUS` dan menonaktifkan `ELECTRICAL_2LF` agar tidak salah tebak.
3. **Status Validasi Saat Ini (TKT 2 / Evidence E1–E3):** Seluruh aturan fisika telah diverifikasi pada unit test C11, host test firmware, 10 skenario sintetis simulator, dan pemutaran ulang gelombang ADXL345 pada host PC. Validasi pada pompa dan PBR fisik (`E4`–`E6`) tetap menunggu otorisasi Stage 4B.
