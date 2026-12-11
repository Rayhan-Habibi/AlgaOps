/* AlgaOps Assurance — Photorealistic Studio-Lit PBR WebGL2 3D Hardware & PBR Digital Twin
 * Engine: Cook-Torrance GGX PBR + Analytical Studio Softbox IBL + ACES Filmic Tone Mapping
 *         + Real-Time 1536x1536 Adaptive PCF Soft Shadow Map + 16x Anisotropic Canvas Textures.
 * Hardware CAD Fidelity:
 *   - Bare Raspberry Pi 5 Model B (exact IRL layout: rounded emerald PCB + copper traces,
 *     BCM2712 beveled brushed-silver IHS, Micron LPDDR4X, RP1-C0 with berry logo, Wi-Fi RF can,
 *     DA9091 PMIC + SMD inductors, PCIe + 2x MIPI FFC latches, white JST FAN/RTC/UART headers,
 *     4-pin PoE, 40-pin GPIO, hollow USB-C / 2x micro-HDMI / USB 2.0 / USB 3.0 / Trxcom RJ45)
 *     + toggleable Official Active Cooler with spinning blower fan.
 *   - ESP32-WROOM-32U DevKitC (laser-etched RF shield, U.FL -> brass SMA external antenna,
 *     CP2102, AMS1117, tactile EN/BOOT, signal conditioning + green screw terminal, IP65 box + PG7).
 *   - GY-291 ADXL345 pod, SUS304 DS18B20 + pipe clip, YHDC SCT-013-030 CT + orange AC Line Splitter,
 *     bolted centrifugal pump + PVC flanges + red ball valve + glycerin pressure gauge,
 *     2020 extruded aluminum 6-column tubular PBR + spargers + rotameter + IP66 PLC HMI.
 * Strict CSP compliant (script-src 'self'), 100% offline, 0 external libraries.
 */
(function () {
  "use strict";

  const PARTS = [
    {
      id: "pump_motor",
      label: "1 · Pompa Sirkulasi & Impeller",
      zone: "ZONA 1 · SENSORS ON ASSET",
      title: "Centrifugal Circulation Pump & Copper Impeller",
      desc: "Pompa sirkulasi/aerasi industri lengkap dengan kaki angkur baut hex, kotak terminal AC, flens PVC 4-baut + gasket EPDM, ball valve, dan glycerin pressure gauge 0–6 BAR.",
      anchor: [-5.45, 1.05, 0.25],
      pickRadius: 1.35,
      cam: { target: [-5.20, 1.12, 0.15], yaw: 0.44, pitch: 0.34, dist: 4.4 },
      specs: {
        "Peran PBR": "Sirkulasi kultur & pencampuran nutrien/CO2",
        "Mode Operasi": "OFF | STARTUP (20 s) | STEADY",
        "Intervensi": "ZERO (tidak ada relai / kontrol daya)",
        "Hipotesis PBR": "Kavitasi/Air-Lock vs Head-Loss Sparger"
      }
    },
    {
      id: "adxl345",
      label: "ADXL345 (GY-291) Vib Pod",
      zone: "ZONA 1 · SENSORS ON ASSET",
      title: "GY-291 ADXL345 3-Axis Digital MEMS Accelerometer",
      desc: "PCB biru GY-291 sudut membulat bersilkscreen lengkap (sumbu X/Y/Z & 8-pin I2C) dengan chip LGA-14 ADXL345, regulator SOT-23, SMD pasif, dan blok aluminium baut M3.",
      anchor: [-5.28, 1.85, 0.35],
      pickRadius: 0.55,
      cam: { target: [-5.28, 1.50, 0.35], yaw: 0.52, pitch: 0.52, dist: 1.9 },
      specs: {
        "Bus & Alamat": "I2C (GPIO21 SDA, GPIO22 SCL) · 0x53",
        "Sampling": "800 Hz · Jendela 1024 sampel (1.28 s)",
        "Fitur Edge": "rms_mag_g, rms_axis_g[3], p2p_g[3]",
        "TrustGuard": "VIB_STUCK, OUT_OF_RANGE, SELF_TEST_FAIL"
      }
    },
    {
      id: "ds18b20",
      label: "DS18B20 Stainless Probe",
      zone: "ZONA 1 · SENSORS ON ASSET",
      title: "DS18B20 Waterproof SUS304 Casing Thermal Probe",
      desc: "Probe tabung stainless SUS304 kilap cermin berujung bulat dengan boot PVC, pasta termal, dan klem pipa stainless berbaut M4 menempel pada rumah motor.",
      anchor: [-5.45, 0.92, 0.96],
      pickRadius: 0.55,
      cam: { target: [-5.45, 0.92, 0.72], yaw: 0.25, pitch: 0.26, dist: 2.2 },
      specs: {
        "Protokol": "1-Wire External VDD (GPIO4 + 4.7 kOhm)",
        "Resolusi": "0.0625 °C · Validasi CRC-8 perangkat keras",
        "Batas Aman": "Mengukur suhu casing, bukan media kultur",
        "TrustGuard": "TEMP_STUCK, SPIKE, TEMP_CRC, POR (85 °C)"
      }
    },
    {
      id: "ct_clamp",
      label: "SCT-013-030 CT + Line Splitter",
      zone: "ZONA 1 · SENSORS ON ASSET",
      title: "YHDC SCT-013-030 Split-Core Current Transformer (Opsional)",
      desc: "CT split-core biru YHDC 30A/1V (internal burden) berinti ferit menjepit satu konduktor berisolasi pada AC line splitter oranye + kabel daya AC motor.",
      anchor: [-6.58, 1.62, 0.35],
      pickRadius: 0.65,
      cam: { target: [-6.48, 1.44, 0.35], yaw: -0.64, pitch: 0.32, dist: 2.4 },
      specs: {
        "Tipe Sensor": "YHDC SCT-013-030 voltage-output (30A / 1V)",
        "Antarmuka": "Bias DC 1.65 V (10k/10k + 10uF) -> GPIO34 ADC1",
        "Fungsi Silang": "TrustGuard CROSS_SENSOR (Getaran vs Arus)",
        "Carbon-MRV": "Estimasi kWh parasitik kondisional"
      }
    },
    {
      id: "esp32_node",
      label: "2 · ESP32-WROOM-32U + SMA",
      zone: "ZONA 2 · ESP32-32U SENSOR NODE",
      title: "ESP32-WROOM-32U Edge Node + Antena SMA Eksternal (IP65)",
      desc: "DevKitC hitam sudut membulat 38-pin dengan perisai RF laser-etched ESP32-WROOM-32U, CP2102, AMS1117, konektor emas U.FL -> pigtail -> SMA eksternal 2.4 GHz, blok terminal hijau, & 3 gland PG7.",
      anchor: [-2.10, 1.25, 0.25],
      pickRadius: 1.25,
      cam: { target: [-2.08, 0.56, 0.28], yaw: 0.34, pitch: 0.58, dist: 2.6 },
      specs: {
        "Modul RF": "ESP32-WROOM-32U · U.FL -> SMA 2.4 GHz eksternal",
        "Firmware": "ESP-IDF v5.4 C · 0 pin aktuator · 0 subscribe",
        "Identitas": "boot_id acak per boot + RFC1982 sequence_id",
        "Diagnostik Bus": "i2c_errors, ow_crc_errors, rssi_dbm, ring buffer"
      }
    },
    {
      id: "mqtt_link",
      label: "3 · Local Wi-Fi / MQTT QoS 1",
      zone: "ZONA 3 · LOCAL TRANSPORT",
      title: "Authenticated Local Wi-Fi & Mosquitto ACL Conduit",
      desc: "Jaringan lokal tertutup tanpa ketergantungan cloud. Paket yang hilang, terlambat, atau duplikat dicatat di tabel gaps dan tidak pernah dipoles palsu.",
      anchor: [-0.35, 1.55, 0.2],
      pickRadius: 0.95,
      cam: { target: [-0.35, 1.25, 0.2], yaw: 0.1, pitch: 0.32, dist: 4.2 },
      specs: {
        "Topik MQTT": "algaops/v1/nodes/{node_id}/telemetry & status",
        "Keamanan ACL": "Node hanya publish; Gateway hanya read-only",
        "PUBACK": "Dikirim hanya setelah komit atomik SQLite WAL",
        "Metrik": "GLR (Gap Logging Rate) & Completeness 10-menit"
      }
    },
    {
      id: "rpi4_gateway",
      label: "4 · Raspberry Pi 5 Gateway",
      zone: "ZONA 4 · EDGE ASSURANCE GATEWAY",
      title: "Raspberry Pi 5 Model B (BCM2712 + RP1-C0) & C11 Core",
      desc: "Raspberry Pi 5 detail IRL: PCB hijau membulat + trace tembaga, IHS logam BCM2712, LPDDR4X, RP1-C0, perisai Wi-Fi, PMIC DA9091 + induktor SMD, PCIe & 2x MIPI FFC, 3x JST putih (FAN/RTC/UART), USB-C, 2x micro-HDMI, USB 2.0/3.0, & Trxcom RJ45.",
      anchor: [1.85, 0.95, 0.55],
      pickRadius: 1.35,
      cam: { target: [1.86, 0.42, 0.56], yaw: -0.50, pitch: 0.62, dist: 2.45 },
      specs: {
        "Perangkat": "Raspberry Pi 5 (BCM2712, RP1-C0, 40-pin, PCIe, GbE)",
        "Core Engine": "C11 murni v2.0.0 (ARM64 ABI v2 verified)",
        "Metode Layer 2": "Fixed Threshold, Z-Score, Regularized Mahalanobis",
        "Audit Trail": "Ascon-Hash256 (NIST SP 800-232) + checkpoints"
      }
    },
    {
      id: "trust_gate",
      label: "The Trust Gate Barrier",
      zone: "ZONA 4 · CORE ARCHITECTURAL INVARIANT",
      title: "Gerbang Kepercayaan (PROP-002 Trust Gate Invariant)",
      desc: "Palang pengaman logika utama AlgaOps: jika TrustGuard mendeteksi cacat integritas data, evaluasi mesin wajib diblokir dan sistem mengeluarkan CHECK_SENSOR.",
      anchor: [1.35, 1.75, -0.55],
      pickRadius: 0.75,
      cam: { target: [1.65, 1.35, -0.4], yaw: -0.15, pitch: 0.3, dist: 3.5 },
      specs: {
        "Invarian": "is_trusted == false => outcome = CHECK_SENSOR",
        "Bukti Sintetis": "untrusted_check_equipment = 0 (27.960 jendela)",
        "Proteksi": "Mencegah baseline & tren mekanis tercemar glitch",
        "Manfaat PBR": "Mencegah pembongkaran pompa sehat akibat sensor"
      }
    },
    {
      id: "pbr_columns",
      label: "5 · Fotobioreaktor Mikroalga (6 Kolom)",
      zone: "ZONA 5 · EXISTING PT ALGATEK PBR",
      title: "Outdoor Vertical Tubular Microalgae Photobioreactor",
      desc: "6 kolom borosilikat dalam rangka profil aluminium 2020 dengan manifold 316L tri-clamp, sparger keramik CO2, rotameter 0–5 L/min, dan lampu PAR LED.",
      anchor: [5.60, 2.45, -0.35],
      pickRadius: 1.85,
      cam: { target: [5.45, 1.85, -0.2], yaw: -0.48, pitch: 0.28, dist: 5.6 },
      specs: {
        "Konteks Mitra": "PT. Algatek Karbon Nusantara (calon mitra)",
        "Konstruksi": "6 kolom borosilikat + rangka 2020 + 316L tri-clamp",
        "Risiko Utama": "Sparger biofouling & aerasi mati saat siang hari",
        "Status Fisik": "Sistem eksisting — TIDAK dimodifikasi AlgaOps"
      }
    },
    {
      id: "pbr_plc",
      label: "PBR Smart Monitoring / PLC",
      zone: "ZONA 5 · SAFETY BOUNDARY",
      title: "Panel HMI Pemantauan Proses PBR Eksisting (Read-Only CSV)",
      desc: "Kabinet baja IP66 dengan engsel stainless, sakelar isolator putar, lampu pilot, dan HMI layar sentuh. AlgaOps hanya membaca ekspor CSV satu arah tanpa perintah balik.",
      anchor: [4.30, 1.15, 1.15],
      pickRadius: 0.85,
      cam: { target: [4.30, 0.9, 1.0], yaw: -0.35, pitch: 0.34, dist: 3.3 },
      specs: {
        "Akses Data": "open('rb') tailer · pbr.permission_confirmed=true",
        "Korelasi": "Peringatan pompa OFF saat photoperiod aktif",
        "Isolasi": "Tidak pernah menulis file atau mengirim sinyal PLC",
        "Klaim CO2": "Tidak mengklaim penghematan tanpa pembanding sah"
      }
    }
  ];

  const SCENARIOS = {
    normal: {
      outcome: "NORMAL",
      cls: "ok",
      trustScore: 100,
      trustText: "100 / 100 (TRUSTED)",
      gateText: "OPEN -> LAYER 2 ACTIVE",
      gateOpen: true,
      vibText: "0.420 g · CF 3.2",
      elecText: "31.4 °C · 1.80 A",
      regime: "nominal_pbr_auxiliary",
      impellerSpeed: 7.5,
      pumpShake: 0.005,
      bubbleSpeed: 1.0,
      pktColor: [0.14, 0.84, 0.70],
      motorHeat: 0.0,
      sensorAlert: false,
      plcSparger: "NOMINAL"
    },
    sensor_fault: {
      outcome: "CHECK SENSOR",
      cls: "sensor",
      trustScore: 0,
      trustText: "0 / 100 (VIB_STUCK)",
      gateText: "LOCKED (LAYER 2 SUPPRESSED)",
      gateOpen: false,
      vibText: "0.419 g (FROZEN) · —",
      elecText: "31.5 °C · 1.80 A",
      regime: "quarantined_by_trust_gate",
      impellerSpeed: 7.5,
      pumpShake: 0.005,
      bubbleSpeed: 1.0,
      pktColor: [0.96, 0.64, 0.12],
      motorHeat: 0.0,
      sensorAlert: true,
      plcSparger: "NOMINAL"
    },
    cavitation: {
      outcome: "CHECK EQUIPMENT",
      cls: "equip",
      trustScore: 100,
      trustText: "100 / 100 (TRUSTED)",
      gateText: "OPEN -> ANOMALY Z=5.4",
      gateOpen: true,
      vibText: "0.685 g (+3.5σ) · CF 5.8",
      elecText: "33.1 °C · 1.38 A (-2.6σ)",
      regime: "unloaded_cavitation_or_airlock_watch",
      impellerSpeed: 11.2,
      pumpShake: 0.048,
      bubbleSpeed: 0.45,
      pktColor: [0.92, 0.32, 0.30],
      motorHeat: 0.25,
      sensorAlert: false,
      plcSparger: "LOW FLOW"
    },
    sparger_fouling: {
      outcome: "CHECK EQUIPMENT",
      cls: "equip",
      trustScore: 100,
      trustText: "100 / 100 (TRUSTED)",
      gateText: "OPEN -> LOAD Z=4.1",
      gateOpen: true,
      vibText: "0.465 g (+1.9σ) · CF 3.5",
      elecText: "43.8 °C · 2.26 A (+2.9σ)",
      regime: "sparger_fouling_or_headloss_watch",
      impellerSpeed: 4.8,
      pumpShake: 0.020,
      bubbleSpeed: 0.16,
      pktColor: [0.92, 0.32, 0.30],
      motorHeat: 0.85,
      sensorAlert: false,
      plcSparger: "BIOFOULING"
    }
  };

  // --- Draggable Resizable Left & Right Sidebars ---
  (function initResizers() {
    const workspace = document.querySelector(".workspace");
    const leftResizer = document.getElementById("resizer-left");
    const rightResizer = document.getElementById("resizer-right");
    if (!workspace || !leftResizer || !rightResizer) return;

    const DEFAULT_LEFT = 316;
    const DEFAULT_RIGHT = 336;
    let leftW = DEFAULT_LEFT;
    let rightW = DEFAULT_RIGHT;

    function applyWidths() {
      const maxTotal = Math.max(480, window.innerWidth - 360);
      if (leftW + rightW > maxTotal) {
        const ratio = maxTotal / (leftW + rightW);
        leftW = Math.max(220, Math.round(leftW * ratio));
        rightW = Math.max(240, Math.round(rightW * ratio));
      }
      workspace.style.setProperty("--left-w", `${leftW}px`);
      workspace.style.setProperty("--right-w", `${rightW}px`);
    }

    function wireHandle(handle, side) {
      let dragging = false;
      let startX = 0;
      let startW = 0;

      handle.addEventListener("pointerdown", (e) => {
        dragging = true;
        startX = e.clientX;
        startW = side === "left" ? leftW : rightW;
        handle.setPointerCapture(e.pointerId);
        handle.classList.add("dragging");
        workspace.classList.add("is-resizing");
        e.preventDefault();
      });
      handle.addEventListener("pointermove", (e) => {
        if (!dragging) return;
        const dx = e.clientX - startX;
        if (side === "left") {
          leftW = Math.max(220, Math.min(580, Math.round(startW + dx)));
        } else {
          rightW = Math.max(240, Math.min(620, Math.round(startW - dx)));
        }
        applyWidths();
      });
      const stop = () => {
        if (!dragging) return;
        dragging = false;
        handle.classList.remove("dragging");
        workspace.classList.remove("is-resizing");
      };
      handle.addEventListener("pointerup", stop);
      handle.addEventListener("pointercancel", stop);
      handle.addEventListener("dblclick", () => {
        if (side === "left") leftW = DEFAULT_LEFT;
        else rightW = DEFAULT_RIGHT;
        applyWidths();
      });
      handle.addEventListener("keydown", (e) => {
        const step = e.shiftKey ? 40 : 18;
        if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
          const dir = e.key === "ArrowRight" ? 1 : -1;
          if (side === "left") leftW = Math.max(220, Math.min(580, leftW + dir * step));
          else rightW = Math.max(240, Math.min(620, rightW - dir * step));
          applyWidths();
          e.preventDefault();
        }
      });
    }

    wireHandle(leftResizer, "left");
    wireHandle(rightResizer, "right");
    window.addEventListener("resize", applyWidths);
  })();

  // --- Minimal 4x4 Matrix Math (Column-Major for WebGL) ---
  function mat4Identity() {
    const m = new Float32Array(16);
    m[0] = m[5] = m[10] = m[15] = 1;
    return m;
  }
  function mat4Mul(a, b) {
    const o = new Float32Array(16);
    for (let c = 0; c < 4; c++) {
      for (let r = 0; r < 4; r++) {
        o[c * 4 + r] =
          a[0 * 4 + r] * b[c * 4 + 0] +
          a[1 * 4 + r] * b[c * 4 + 1] +
          a[2 * 4 + r] * b[c * 4 + 2] +
          a[3 * 4 + r] * b[c * 4 + 3];
      }
    }
    return o;
  }
  function mat4Perspective(fovy, aspect, near, far) {
    const f = 1.0 / Math.tan(fovy * 0.5);
    const nf = 1.0 / (near - far);
    const m = new Float32Array(16);
    m[0] = f / aspect;
    m[5] = f;
    m[10] = (far + near) * nf;
    m[11] = -1;
    m[14] = 2 * far * near * nf;
    return m;
  }
  function mat4Ortho(left, right, bottom, top, near, far) {
    const rl = 1.0 / (right - left);
    const tb = 1.0 / (top - bottom);
    const fn = 1.0 / (far - near);
    const m = new Float32Array(16);
    m[0] = 2 * rl;
    m[5] = 2 * tb;
    m[10] = -2 * fn;
    m[12] = -(right + left) * rl;
    m[13] = -(top + bottom) * tb;
    m[14] = -(far + near) * fn;
    m[15] = 1;
    return m;
  }
  function mat4LookAt(eye, target, up) {
    let zx = eye[0] - target[0], zy = eye[1] - target[1], zz = eye[2] - target[2];
    let zl = Math.hypot(zx, zy, zz) || 1;
    zx /= zl; zy /= zl; zz /= zl;
    let xx = up[1] * zz - up[2] * zy;
    let xy = up[2] * zx - up[0] * zz;
    let xz = up[0] * zy - up[1] * zx;
    let xl = Math.hypot(xx, xy, xz) || 1;
    xx /= xl; xy /= xl; xz /= xl;
    const yx = zy * xz - zz * xy, yy = zz * xx - zx * xz, yz = zx * xy - zy * xx;
    const m = mat4Identity();
    m[0] = xx; m[4] = xy; m[8] = xz;
    m[1] = yx; m[5] = yy; m[9] = yz;
    m[2] = zx; m[6] = zy; m[10] = zz;
    m[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
    m[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
    m[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
    return m;
  }
  function mat4TRS(tx, ty, tz, rx, ry, rz, sx, sy, sz) {
    const cx = Math.cos(rx), s_x = Math.sin(rx);
    const cy = Math.cos(ry), s_y = Math.sin(ry);
    const cz = Math.cos(rz), s_z = Math.sin(rz);
    const m = new Float32Array(16);
    m[0] = cy * cz * sx;
    m[1] = (cx * s_z + cz * s_x * s_y) * sx;
    m[2] = (s_x * s_z - cx * cz * s_y) * sx;
    m[4] = -cy * s_z * sy;
    m[5] = (cx * cz - s_x * s_y * s_z) * sy;
    m[6] = (cz * s_x + cx * s_y * s_z) * sy;
    m[8] = s_y * sz;
    m[9] = -cy * s_x * sz;
    m[10] = cx * cy * sz;
    m[12] = tx; m[13] = ty; m[14] = tz; m[15] = 1;
    return m;
  }
  function projectPoint(vp, p, w, h) {
    const x = p[0], y = p[1], z = p[2];
    const cx = vp[0] * x + vp[4] * y + vp[8] * z + vp[12];
    const cy = vp[1] * x + vp[5] * y + vp[9] * z + vp[13];
    const cz = vp[2] * x + vp[6] * y + vp[10] * z + vp[14];
    const cw = vp[3] * x + vp[7] * y + vp[11] * z + vp[15];
    if (cw <= 0.05) return null;
    const ndcX = cx / cw, ndcY = cy / cw, ndcZ = cz / cw;
    return {
      x: (ndcX * 0.5 + 0.5) * w,
      y: (1.0 - (ndcY * 0.5 + 0.5)) * h,
      depth: ndcZ
    };
  }

  // --- Interleaved CAD Geometry Builders (8 floats/vert: px,py,pz, nx,ny,nz, u,v) ---
  function pushQuad(out, a, b, c, d, n) {
    for (const p of [a, b, c, a, c, d]) {
      out.push(p[0], p[1], p[2], n[0], n[1], n[2], p[3], p[4]);
    }
  }

  function buildUnitBox() {
    const faces = [
      { n: [0, 0, 1], v: [[-0.5,-0.5,0.5,0,1],[0.5,-0.5,0.5,1,1],[0.5,0.5,0.5,1,0],[-0.5,0.5,0.5,0,0]] },
      { n: [0, 0,-1], v: [[0.5,-0.5,-0.5,0,1],[-0.5,-0.5,-0.5,1,1],[-0.5,0.5,-0.5,1,0],[0.5,0.5,-0.5,0,0]] },
      { n: [0, 1, 0], v: [[-0.5,0.5,0.5,0,1],[0.5,0.5,0.5,1,1],[0.5,0.5,-0.5,1,0],[-0.5,0.5,-0.5,0,0]] },
      { n: [0,-1, 0], v: [[-0.5,-0.5,-0.5,0,1],[0.5,-0.5,-0.5,1,1],[0.5,-0.5,0.5,1,0],[-0.5,-0.5,0.5,0,0]] },
      { n: [1, 0, 0], v: [[0.5,-0.5,0.5,0,1],[0.5,-0.5,-0.5,1,1],[0.5,0.5,-0.5,1,0],[0.5,0.5,0.5,0,0]] },
      { n: [-1,0, 0], v: [[-0.5,-0.5,-0.5,0,1],[-0.5,-0.5,0.5,1,1],[-0.5,0.5,0.5,1,0],[-0.5,0.5,-0.5,0,0]] }
    ];
    const out = [];
    for (const f of faces) pushQuad(out, f.v[0], f.v[1], f.v[2], f.v[3], f.n);
    return new Float32Array(out);
  }

  // Chamfered CAD Box: top face maps full (0..1) UV for laser-etched chip/shield labels;
  // beveled & side faces sample clean corner UV (0.03, 0.03) to prevent label bleed on edges!
  function buildBeveledBox(b) {
    const o = 0.5, i = 0.5 - (b || 0.06);
    const out = [];
    const s2 = Math.SQRT1_2;
    const c = 0.03;
    // Top face (exact 0..1 UV mapping for laser-etched chip/shield textures!)
    pushQuad(out, [-i, o, i, 0, 1], [i, o, i, 1, 1], [i, o, -i, 1, 0], [-i, o, -i, 0, 0], [0, 1, 0]);
    // Bottom face
    pushQuad(out, [-o, -o, -o, c, c], [o, -o, -o, c, c], [o, -o, o, c, c], [-o, -o, o, c, c], [0, -1, 0]);
    // 4 Side faces (clean edge material, no text bleed)
    pushQuad(out, [-i, -o, o, c, c], [i, -o, o, c, c], [i, i, o, c, c], [-i, i, o, c, c], [0, 0, 1]);
    pushQuad(out, [i, -o, -o, c, c], [-i, -o, -o, c, c], [-i, i, -o, c, c], [i, i, -o, c, c], [0, 0, -1]);
    pushQuad(out, [o, -o, i, c, c], [o, -o, -i, c, c], [o, i, -i, c, c], [o, i, i, c, c], [1, 0, 0]);
    pushQuad(out, [-o, -o, -i, c, c], [-o, -o, i, c, c], [-o, i, i, c, c], [-o, i, -i, c, c], [-1, 0, 0]);
    // 4 Top bevel strips
    pushQuad(out, [-i, i, o, c, c], [i, i, o, c, c], [i, o, i, c, c], [-i, o, i, c, c], [0, s2, s2]);
    pushQuad(out, [i, i, -o, c, c], [-i, i, -o, c, c], [-i, o, -i, c, c], [i, o, -i, c, c], [0, s2, -s2]);
    pushQuad(out, [o, i, i, c, c], [o, i, -i, c, c], [i, o, -i, c, c], [i, o, i, c, c], [s2, s2, 0]);
    pushQuad(out, [-o, i, -i, c, c], [-o, i, i, c, c], [-i, o, i, c, c], [-i, o, -i, c, c], [-s2, s2, 0]);
    // 4 Vertical corner bevel strips
    pushQuad(out, [i, -o, o, c, c], [o, -o, i, c, c], [o, i, i, c, c], [i, i, o, c, c], [s2, 0, s2]);
    pushQuad(out, [o, -o, -i, c, c], [i, -o, -o, c, c], [i, i, -o, c, c], [o, i, -i, c, c], [s2, 0, -s2]);
    pushQuad(out, [-i, -o, -o, c, c], [-o, -o, -i, c, c], [-o, i, -i, c, c], [-i, i, -o, c, c], [-s2, 0, -s2]);
    pushQuad(out, [-o, -o, i, c, c], [-i, -o, o, c, c], [-i, i, o, c, c], [-o, i, i, c, c], [-s2, 0, s2]);
    // 4 Top corner triangles
    const s3 = 1 / Math.sqrt(3);
    const tri = (p0, p1, p2, n) => {
      for (const p of [p0, p1, p2]) out.push(p[0], p[1], p[2], n[0], n[1], n[2], c, c);
    };
    tri([i, i, o], [o, i, i], [i, o, i], [s3, s3, s3]);
    tri([o, i, -i], [i, i, -o], [i, o, -i], [s3, s3, -s3]);
    tri([-i, i, -o], [-o, i, -i], [-i, o, -i], [-s3, s3, -s3]);
    tri([-o, i, i], [-i, i, o], [-i, o, i], [-s3, s3, s3]);
    return new Float32Array(out);
  }

  // Authentic Rounded-Corner PCB Plate (1x1x1) with planar top UV (0..1) and smooth rounded corners!
  function buildRoundedPlate(cornerR, segsPerCorner) {
    const r = cornerR || 0.065;
    const nSeg = segsPerCorner || 6;
    const pts = [];
    const corners = [
      { cx: 0.5 - r, cz: 0.5 - r, a0: 0, a1: Math.PI * 0.5 },
      { cx: -0.5 + r, cz: 0.5 - r, a0: Math.PI * 0.5, a1: Math.PI },
      { cx: -0.5 + r, cz: -0.5 + r, a0: Math.PI, a1: Math.PI * 1.5 },
      { cx: 0.5 - r, cz: -0.5 + r, a0: Math.PI * 1.5, a1: Math.PI * 2 }
    ];
    for (const c of corners) {
      for (let i = 0; i <= nSeg; i++) {
        const a = c.a0 + (i / nSeg) * (c.a1 - c.a0);
        const ca = Math.cos(a), sa = Math.sin(a);
        pts.push({ x: c.cx + ca * r, z: c.cz + sa * r, nx: ca, nz: sa });
      }
    }
    const out = [];
    const n = pts.length;
    for (let i = 0; i < n; i++) {
      const p0 = pts[i], p1 = pts[(i + 1) % n];
      // Top fan (note: CW winding looking from +Y -> CCW outward normal +Y: center, p1, p0)
      out.push(0, 0.5, 0, 0, 1, 0, 0.5, 0.5);
      out.push(p1.x, 0.5, p1.z, 0, 1, 0, p1.x + 0.5, p1.z + 0.5);
      out.push(p0.x, 0.5, p0.z, 0, 1, 0, p0.x + 0.5, p0.z + 0.5);
      // Bottom fan
      out.push(0, -0.5, 0, 0, -1, 0, 0.5, 0.5);
      out.push(p0.x, -0.5, p0.z, 0, -1, 0, p0.x + 0.5, p0.z + 0.5);
      out.push(p1.x, -0.5, p1.z, 0, -1, 0, p1.x + 0.5, p1.z + 0.5);
      // Side perimeter wall
      const u0 = i / n, u1 = (i + 1) / n;
      out.push(p0.x, -0.5, p0.z, p0.nx, 0, p0.nz, u0, 1);
      out.push(p0.x,  0.5, p0.z, p0.nx, 0, p0.nz, u0, 0);
      out.push(p1.x,  0.5, p1.z, p1.nx, 0, p1.nz, u1, 0);
      out.push(p0.x, -0.5, p0.z, p0.nx, 0, p0.nz, u0, 1);
      out.push(p1.x,  0.5, p1.z, p1.nx, 0, p1.nz, u1, 0);
      out.push(p1.x, -0.5, p1.z, p1.nx, 0, p1.nz, u1, 1);
    }
    return new Float32Array(out);
  }

  // Hollow 5-Sided Metallic Port Cage: top roof maps (0..1) UV for Trxcom / USB spring tabs;
  // vertical side walls sample clean brushed-steel corner UV (0.03, 0.03) with zero text repeat!
  function buildCavityPort(openAxis, wallT) {
    const t = wallT || 0.09;
    const box = buildUnitBox();
    const out = [];
    const addBox = (tx, ty, tz, sx, sy, sz, isRoof) => {
      for (let i = 0; i < box.length; i += 8) {
        const px = box[i] * sx + tx, py = box[i + 1] * sy + ty, pz = box[i + 2] * sz + tz;
        const topFace = isRoof && box[i + 4] > 0.9;
        const u = topFace ? (px + 0.5) : 0.03;
        const v = topFace ? (pz + 0.5) : 0.03;
        out.push(px, py, pz, box[i + 3], box[i + 4], box[i + 5], u, v);
      }
    };
    // Top roof & Bottom floor
    addBox(0, 0.5 - t * 0.5, 0, 1.0, t, 1.0, true);
    addBox(0, -0.5 + t * 0.5, 0, 1.0, t, 1.0, false);
    if (openAxis === "x") {
      addBox(-0.5 + t * 0.5, 0, 0, t, 1.0 - 2 * t, 1.0, false);
      addBox(0, 0, 0.5 - t * 0.5, 1.0, 1.0 - 2 * t, t, false);
      addBox(0, 0, -0.5 + t * 0.5, 1.0, 1.0 - 2 * t, t, false);
    } else {
      addBox(0, 0, -0.5 + t * 0.5, 1.0, 1.0 - 2 * t, t, false);
      addBox(0.5 - t * 0.5, 0, 0, t, 1.0 - 2 * t, 1.0, false);
      addBox(-0.5 + t * 0.5, 0, 0, t, 1.0 - 2 * t, 1.0, false);
    }
    return new Float32Array(out);
  }

  function buildUnitCylinder(segs) {
    const out = [];
    for (let i = 0; i < segs; i++) {
      const u0 = i / segs, u1 = (i + 1) / segs;
      const a0 = u0 * Math.PI * 2, a1 = u1 * Math.PI * 2;
      const c0 = Math.cos(a0) * 0.5, s0 = Math.sin(a0) * 0.5;
      const c1 = Math.cos(a1) * 0.5, s1 = Math.sin(a1) * 0.5;
      const nx0 = Math.cos(a0), nz0 = Math.sin(a0);
      const nx1 = Math.cos(a1), nz1 = Math.sin(a1);
      out.push(c0, -0.5, s0, nx0, 0, nz0, u0, 1);
      out.push(c1, -0.5, s1, nx1, 0, nz1, u1, 1);
      out.push(c1,  0.5, s1, nx1, 0, nz1, u1, 0);
      out.push(c0, -0.5, s0, nx0, 0, nz0, u0, 1);
      out.push(c1,  0.5, s1, nx1, 0, nz1, u1, 0);
      out.push(c0,  0.5, s0, nx0, 0, nz0, u0, 0);
      out.push(0, 0.5, 0, 0, 1, 0, 0.5, 0.5);
      out.push(c1, 0.5, s1, 0, 1, 0, 0.5 + c1, 0.5 + s1);
      out.push(c0, 0.5, s0, 0, 1, 0, 0.5 + c0, 0.5 + s0);
      out.push(0, -0.5, 0, 0, -1, 0, 0.5, 0.5);
      out.push(c0, -0.5, s0, 0, -1, 0, 0.5 + c0, 0.5 + s0);
      out.push(c1, -0.5, s1, 0, -1, 0, 0.5 + c1, 0.5 + s1);
    }
    return new Float32Array(out);
  }

  // Flat-faceted 6-sided Hex Prism (realistic hex bolt heads, brass standoffs, SMA & PG7 hex nuts)
  function buildHexPrism() {
    const out = [];
    for (let i = 0; i < 6; i++) {
      const a0 = (i / 6) * Math.PI * 2;
      const a1 = ((i + 1) / 6) * Math.PI * 2;
      const am = (a0 + a1) * 0.5;
      const nx = Math.cos(am), nz = Math.sin(am);
      const c0 = Math.cos(a0) * 0.5, s0 = Math.sin(a0) * 0.5;
      const c1 = Math.cos(a1) * 0.5, s1 = Math.sin(a1) * 0.5;
      out.push(c0, -0.5, s0, nx, 0, nz, 0, 1);
      out.push(c1, -0.5, s1, nx, 0, nz, 1, 1);
      out.push(c1,  0.5, s1, nx, 0, nz, 1, 0);
      out.push(c0, -0.5, s0, nx, 0, nz, 0, 1);
      out.push(c1,  0.5, s1, nx, 0, nz, 1, 0);
      out.push(c0,  0.5, s0, nx, 0, nz, 0, 0);
      out.push(0, 0.5, 0, 0, 1, 0, 0.5, 0.5);
      out.push(c1, 0.5, s1, 0, 1, 0, 0.5 + c1, 0.5 + s1);
      out.push(c0, 0.5, s0, 0, 1, 0, 0.5 + c0, 0.5 + s0);
      out.push(0, -0.5, 0, 0, -1, 0, 0.5, 0.5);
      out.push(c0, -0.5, s0, 0, -1, 0, 0.5 + c0, 0.5 + s0);
      out.push(c1, -0.5, s1, 0, -1, 0, 0.5 + c1, 0.5 + s1);
    }
    return new Float32Array(out);
  }

  // Hollow Annular Ring (gold PCB mounting hole collars, pipe gaskets, tri-clamp ferrules)
  function buildAnnularRing(rIn, rOut, segs) {
    const out = [];
    for (let i = 0; i < segs; i++) {
      const a0 = (i / segs) * Math.PI * 2;
      const a1 = ((i + 1) / segs) * Math.PI * 2;
      const c0 = Math.cos(a0), s0 = Math.sin(a0);
      const c1 = Math.cos(a1), s1 = Math.sin(a1);
      // Top ring face
      pushQuad(out,
        [c0 * rIn, 0.5, s0 * rIn, 0, 0], [c0 * rOut, 0.5, s0 * rOut, 1, 0],
        [c1 * rOut, 0.5, s1 * rOut, 1, 1], [c1 * rIn, 0.5, s1 * rIn, 0, 1], [0, 1, 0]);
      // Outer cylinder
      out.push(c0 * rOut, -0.5, s0 * rOut, c0, 0, s0, 0, 1);
      out.push(c1 * rOut, -0.5, s1 * rOut, c1, 0, s1, 1, 1);
      out.push(c1 * rOut,  0.5, s1 * rOut, c1, 0, s1, 1, 0);
      out.push(c0 * rOut, -0.5, s0 * rOut, c0, 0, s0, 0, 1);
      out.push(c1 * rOut,  0.5, s1 * rOut, c1, 0, s1, 1, 0);
      out.push(c0 * rOut,  0.5, s0 * rOut, c0, 0, s0, 0, 0);
      // Inner hole cylinder
      out.push(c1 * rIn, -0.5, s1 * rIn, -c1, 0, -s1, 0, 1);
      out.push(c0 * rIn, -0.5, s0 * rIn, -c0, 0, -s0, 1, 1);
      out.push(c0 * rIn,  0.5, s0 * rIn, -c0, 0, -s0, 1, 0);
      out.push(c1 * rIn, -0.5, s1 * rIn, -c1, 0, -s1, 0, 1);
      out.push(c0 * rIn,  0.5, s0 * rIn, -c0, 0, -s0, 1, 0);
      out.push(c1 * rIn,  0.5, s1 * rIn, -c1, 0, -s1, 0, 0);
    }
    return new Float32Array(out);
  }

  function buildUnitSphere(latSegs, lonSegs) {
    const out = [];
    for (let lat = 0; lat < latSegs; lat++) {
      const v0 = lat / latSegs, v1 = (lat + 1) / latSegs;
      const t0 = v0 * Math.PI, t1 = v1 * Math.PI;
      for (let lon = 0; lon < lonSegs; lon++) {
        const u0 = lon / lonSegs, u1 = (lon + 1) / lonSegs;
        const p0 = u0 * Math.PI * 2, p1 = u1 * Math.PI * 2;
        const pt = (th, ph, u, v) => {
          const st = Math.sin(th), ct = Math.cos(th);
          const sp = Math.sin(ph), cp = Math.cos(ph);
          const nx = st * cp, ny = ct, nz = st * sp;
          return [nx * 0.5, ny * 0.5, nz * 0.5, nx, ny, nz, u, v];
        };
        const a = pt(t0, p0, u0, v0), b = pt(t1, p0, u0, v1), c = pt(t1, p1, u1, v1), d = pt(t0, p1, u1, v0);
        for (const q of [a, b, c, a, c, d]) out.push(...q);
      }
    }
    return new Float32Array(out);
  }

  function buildUnitTorus(majSegs, minSegs, rMaj, rMin) {
    const out = [];
    for (let i = 0; i < majSegs; i++) {
      const uu0 = i / majSegs, uu1 = (i + 1) / majSegs;
      const u0 = uu0 * Math.PI * 2, u1 = uu1 * Math.PI * 2;
      for (let j = 0; j < minSegs; j++) {
        const vv0 = j / minSegs, vv1 = (j + 1) / minSegs;
        const v0 = vv0 * Math.PI * 2, v1 = vv1 * Math.PI * 2;
        const pt = (u, v, tu, tv) => {
          const cu = Math.cos(u), su = Math.sin(u);
          const cv = Math.cos(v), sv = Math.sin(v);
          const r = rMaj + rMin * cv;
          return [r * cu, r * su, rMin * sv, cv * cu, cv * su, sv, tu, tv];
        };
        const p00 = pt(u0, v0, uu0, vv0), p10 = pt(u1, v0, uu1, vv0), p11 = pt(u1, v1, uu1, vv1), p01 = pt(u0, v1, uu0, vv1);
        for (const p of [p00, p10, p11, p00, p11, p01]) out.push(...p);
      }
    }
    return new Float32Array(out);
  }

  function buildPinStrip(rows, cols, dx, dz, pw, ph, pd) {
    const box = buildUnitBox();
    const out = [];
    const ox = ((cols - 1) * dx) * 0.5;
    const oz = ((rows - 1) * dz) * 0.5;
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const tx = c * dx - ox;
        const tz = r * dz - oz;
        for (let i = 0; i < box.length; i += 8) {
          out.push(
            box[i] * pw + tx, box[i + 1] * ph, box[i + 2] * pd + tz,
            box[i + 3], box[i + 4], box[i + 5],
            box[i + 6], box[i + 7]
          );
        }
      }
    }
    return new Float32Array(out);
  }

  // Smooth 3D swept cylindrical tube along polyline (parallel-transport normal frame)
  function buildTubePath(points, radius, radialSegs) {
    const segs = radialSegs || 10;
    const rings = [];
    const norm3 = (v) => {
      const l = Math.hypot(v[0], v[1], v[2]) || 1;
      return [v[0] / l, v[1] / l, v[2] / l];
    };
    const cross3 = (a, b) => [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0]
    ];
    let prevN = null;
    for (let i = 0; i < points.length; i++) {
      const p = points[i];
      const pPrev = points[Math.max(0, i - 1)];
      const pNext = points[Math.min(points.length - 1, i + 1)];
      const T = norm3([pNext[0] - pPrev[0], pNext[1] - pPrev[1], pNext[2] - pPrev[2]]);
      let N;
      if (prevN) {
        const dot = prevN[0] * T[0] + prevN[1] * T[1] + prevN[2] * T[2];
        const proj = [prevN[0] - dot * T[0], prevN[1] - dot * T[1], prevN[2] - dot * T[2]];
        if (Math.hypot(proj[0], proj[1], proj[2]) > 0.001) N = norm3(proj);
      }
      if (!N) {
        const ref = Math.abs(T[1]) < 0.92 ? [0, 1, 0] : [1, 0, 0];
        N = norm3(cross3(T, ref));
      }
      const B = norm3(cross3(T, N));
      prevN = N;
      const ring = [];
      for (let j = 0; j <= segs; j++) {
        const ang = (j / segs) * Math.PI * 2;
        const ca = Math.cos(ang), sa = Math.sin(ang);
        const nx = N[0] * ca + B[0] * sa;
        const ny = N[1] * ca + B[1] * sa;
        const nz = N[2] * ca + B[2] * sa;
        ring.push([
          p[0] + nx * radius, p[1] + ny * radius, p[2] + nz * radius,
          nx, ny, nz,
          j / segs, i / Math.max(1, points.length - 1)
        ]);
      }
      rings.push(ring);
    }
    const out = [];
    for (let i = 0; i < rings.length - 1; i++) {
      const r0 = rings[i], r1 = rings[i + 1];
      for (let j = 0; j < segs; j++) {
        const a = r0[j], b = r0[j + 1], c = r1[j + 1], d = r1[j];
        for (const q of [a, b, c, a, c, d]) out.push(...q);
      }
    }
    return new Float32Array(out);
  }

  function smoothCurve(ctrl, stepsPerSeg) {
    const out = [];
    const n = ctrl.length;
    for (let i = 0; i < n - 1; i++) {
      const p0 = ctrl[Math.max(0, i - 1)];
      const p1 = ctrl[i];
      const p2 = ctrl[i + 1];
      const p3 = ctrl[Math.min(n - 1, i + 2)];
      for (let s = 0; s < stepsPerSeg; s++) {
        const t = s / stepsPerSeg;
        const t2 = t * t, t3 = t2 * t;
        const pt = [0, 0, 0];
        for (let k = 0; k < 3; k++) {
          pt[k] = 0.5 * (
            (2 * p1[k]) +
            (-p0[k] + p2[k]) * t +
            (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 +
            (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3
          );
        }
        out.push(pt);
      }
    }
    out.push(ctrl[n - 1]);
    return out;
  }

  // --- DOM Wiring ---
  const canvas = document.getElementById("gl-canvas");
  const hudCanvas = document.getElementById("hud-canvas");
  const hudCtx = hudCanvas.getContext("2d");
  const partTreeEl = document.getElementById("part-tree");
  const detZone = document.getElementById("det-zone");
  const detTitle = document.getElementById("det-title");
  const detDesc = document.getElementById("det-desc");
  const detSpecs = document.getElementById("det-specs");
  const explodeSlider = document.getElementById("explode-slider");
  const explodeVal = document.getElementById("explode-val");
  const chkXray = document.getElementById("chk-xray");
  const chkCooler = document.getElementById("chk-cooler");
  const chkStudio = document.getElementById("chk-studio");
  const chkLabels = document.getElementById("chk-labels");
  const chkSpin = document.getElementById("chk-spin");
  const chkLive = document.getElementById("chk-live");
  const modeDot = document.getElementById("mode-dot");
  const provBadge = document.getElementById("prov-badge");

  const hudOutcome = document.getElementById("hud-outcome");
  const hudTrust = document.getElementById("hud-trust");
  const hudGate = document.getElementById("hud-gate");
  const hudVib = document.getElementById("hud-vib");
  const hudElec = document.getElementById("hud-elec");
  const hudRegime = document.getElementById("hud-regime");

  let activeScenario = "normal";
  let selectedPartId = "pump_motor";
  let explodeAmount = 0.0;
  let impellerAngle = 0.0;
  let fanAngle = 0.0;
  let gateAngle = 1.15;

  const cam = {
    target: [0.10, 1.20, 0.0],
    goalTarget: [0.10, 1.20, 0.0],
    yaw: 0.14,
    goalYaw: 0.14,
    pitch: 0.39,
    goalPitch: 0.39,
    dist: 17.0,
    goalDist: 17.0
  };

  const CAM_PRESETS = {
    overview: { target: [0.10, 1.20, 0.0], yaw: 0.14, pitch: 0.39, dist: 17.0 },
    pump: PARTS[0].cam,
    esp32: PARTS[4].cam,
    gateway: PARTS[6].cam,
    pbr: PARTS[8].cam
  };

  function setCameraGoal(preset) {
    cam.goalTarget = preset.target.slice();
    cam.goalYaw = preset.yaw;
    cam.goalPitch = preset.pitch;
    cam.goalDist = preset.dist;
  }

  function selectPart(id, focusCam) {
    selectedPartId = id;
    const part = PARTS.find((p) => p.id === id) || PARTS[0];
    detZone.textContent = part.zone;
    detTitle.textContent = part.title;
    detDesc.textContent = part.desc;
    detSpecs.textContent = "";
    for (const [k, v] of Object.entries(part.specs)) {
      const dt = document.createElement("dt");
      dt.textContent = k;
      const dd = document.createElement("dd");
      dd.textContent = v;
      detSpecs.append(dt, dd);
    }
    for (const btn of partTreeEl.querySelectorAll("button")) {
      btn.classList.toggle("active", btn.dataset.part === id);
    }
    if (focusCam && part.cam) setCameraGoal(part.cam);
  }

  let refreshDynamicTextures = () => {};

  function applyScenarioUI(scKey) {
    activeScenario = scKey;
    const sc = SCENARIOS[scKey];
    hudOutcome.textContent = sc.outcome;
    hudOutcome.className = "v " + sc.cls;
    modeDot.className = "dot-badge " + (sc.cls === "ok" ? "" : sc.cls);
    hudTrust.textContent = sc.trustText;
    hudGate.textContent = sc.gateText;
    hudVib.textContent = sc.vibText;
    hudElec.textContent = sc.elecText;
    hudRegime.textContent = sc.regime;
    for (const b of document.querySelectorAll(".sc-btn")) {
      b.classList.toggle("active", b.dataset.sc === scKey);
    }
    refreshDynamicTextures();
  }

  for (const p of PARTS) {
    const li = document.createElement("li");
    const btn = document.createElement("button");
    btn.type = "button";
    btn.dataset.part = p.id;
    btn.textContent = p.label;
    btn.addEventListener("click", () => selectPart(p.id, true));
    li.appendChild(btn);
    partTreeEl.appendChild(li);
  }

  document.getElementById("scenario-buttons").addEventListener("click", (ev) => {
    const btn = ev.target.closest(".sc-btn");
    if (btn && btn.dataset.sc) {
      chkLive.checked = false;
      provBadge.textContent = "INTERACTIVE 3D SIMULATION · READ-ONLY";
      applyScenarioUI(btn.dataset.sc);
    }
  });

  document.getElementById("camera-presets").addEventListener("click", (ev) => {
    const btn = ev.target.closest("button[data-cam]");
    if (!btn) return;
    const key = btn.dataset.cam;
    if (CAM_PRESETS[key]) {
      setCameraGoal(CAM_PRESETS[key]);
      for (const b of document.querySelectorAll("#camera-presets button[data-cam]")) {
        b.classList.toggle("active", b === btn);
      }
    }
  });

  document.getElementById("reset-cam").addEventListener("click", () => {
    setCameraGoal(CAM_PRESETS.overview);
  });

  explodeSlider.addEventListener("input", () => {
    explodeAmount = Number(explodeSlider.value) / 100.0;
    explodeVal.textContent = explodeSlider.value + "%";
  });

  const FAULT_COMPONENT_TO_PART = {
    ROTOR_IMPELLER: "pump_motor",
    COUPLING: "pump_motor",
    MOUNTING: "pump_motor",
    HYDRAULIC: "pump_motor",
    IMPELLER_BLADES: "pump_motor",
    BEARING: "pump_motor",
    MOTOR_ELECTRICAL: "ct_clamp",
    MOTOR_COOLING: "ds18b20",
    PROCESS_LOAD: "pbr_columns",
  };

  let liveTimer = null;
  async function syncFromGateway() {
    if (!chkLive.checked) return;
    try {
      const [stRes, nodesRes] = await Promise.all([fetch("/api/status"), fetch("/api/nodes")]);
      if (!stRes.ok || !nodesRes.ok) throw new Error("API unavailable");
      const st = await stRes.json();
      const nd = await nodesRes.json();
      provBadge.textContent = (st.data && st.data.label ? st.data.label : "GATEWAY SYNC") + " · LIVE API";
      const first = (nd.nodes || [])[0];
      if (first && first.latest) {
        const d = first.latest;
        const oc = d.outcome || "NORMAL";
        const cls = oc === "CHECK_SENSOR" ? "sensor" : oc === "CHECK_EQUIPMENT" ? "equip" : "ok";
        hudOutcome.textContent = oc.replace("_", " ");
        hudOutcome.className = "v " + cls;
        modeDot.className = "dot-badge " + (cls === "ok" ? "" : cls);
        hudTrust.textContent = `${d.trust.score} / 100 (${d.trust.trusted ? "TRUSTED" : "BLOCKED"})`;
        hudGate.textContent = d.trust.trusted ? `OPEN (${d.mode})` : "LOCKED -> CHECK_SENSOR";
        const v = d.features && d.features.vib_rms_g != null ? d.features.vib_rms_g.toFixed(3) + " g" : "—";
        const tc = d.features && d.features.temp_c != null ? d.features.temp_c.toFixed(1) + " °C" : "—";
        const ca = d.features && d.features.current_a != null ? d.features.current_a.toFixed(2) + " A" : "no CT";
        hudVib.textContent = v;
        hudElec.textContent = `${tc} · ${ca}`;
        const topHyp = (d.trust.trusted && Array.isArray(d.fault_hypotheses) && d.fault_hypotheses.length)
          ? d.fault_hypotheses[0] : null;
        if (topHyp) {
          hudPbr.textContent = `${topHyp.code} (${Math.round(topHyp.confidence * 100)}%) · ${topHyp.component}`;
          const mappedPart = FAULT_COMPONENT_TO_PART[topHyp.component];
          if (mappedPart && mappedPart !== selectedPartId) selectPart(mappedPart, false);
        } else {
          hudPbr.textContent = d.trust.trusted ? d.mode : "quarantined_by_trust_gate";
        }
        if (oc === "CHECK_SENSOR") {
          activeScenario = "sensor_fault";
        } else if (oc === "CHECK_EQUIPMENT") {
          activeScenario = topHyp && topHyp.code === "CAVITATION_AIRLOCK" ? "cavitation" : "sparger_fouling";
        } else {
          activeScenario = "normal";
        }
        refreshDynamicTextures();
      }
    } catch (_err) {
      provBadge.textContent = "OFFLINE STANDALONE 3D · GATEWAY UNREACHABLE";
    }
  }
  chkLive.addEventListener("change", () => {
    if (chkLive.checked) {
      void syncFromGateway();
      liveTimer = setInterval(syncFromGateway, 3000);
    } else {
      if (liveTimer) clearInterval(liveTimer);
      provBadge.textContent = "INTERACTIVE 3D SIMULATION · READ-ONLY";
      applyScenarioUI(activeScenario);
    }
  });

  // --- Mouse & Touch Orbit / Pan / Zoom + Click Picking ---
  let dragMode = null;
  let lastX = 0, lastY = 0, downX = 0, downY = 0;
  let lastPinchDist = 0;

  canvas.addEventListener("contextmenu", (e) => e.preventDefault());
  canvas.addEventListener("pointerdown", (e) => {
    canvas.setPointerCapture(e.pointerId);
    downX = lastX = e.clientX;
    downY = lastY = e.clientY;
    dragMode = (e.button === 2 || e.button === 1 || e.shiftKey) ? "pan" : "orbit";
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!dragMode) return;
    const dx = e.clientX - lastX;
    const dy = e.clientY - lastY;
    lastX = e.clientX;
    lastY = e.clientY;
    if (dragMode === "orbit") {
      cam.goalYaw -= dx * 0.0075;
      cam.goalPitch = Math.max(0.06, Math.min(1.42, cam.goalPitch + dy * 0.0065));
      cam.yaw = cam.goalYaw;
      cam.pitch = cam.goalPitch;
    } else if (dragMode === "pan") {
      const scale = cam.dist * 0.0014;
      const rightX = Math.cos(cam.yaw), rightZ = -Math.sin(cam.yaw);
      cam.goalTarget[0] -= dx * scale * rightX;
      cam.goalTarget[2] -= dx * scale * rightZ;
      cam.goalTarget[1] += dy * scale;
      cam.target[0] = cam.goalTarget[0];
      cam.target[1] = cam.goalTarget[1];
      cam.target[2] = cam.goalTarget[2];
    }
  });
  canvas.addEventListener("pointerup", (e) => {
    const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
    dragMode = null;
    if (moved < 5 && lastVP) {
      const rect = canvas.getBoundingClientRect();
      const mx = e.clientX - rect.left;
      const my = e.clientY - rect.top;
      let best = null, bestScore = 54;
      for (const p of PARTS) {
        const sp = projectPoint(lastVP, currentAnchor(p), rect.width, rect.height);
        if (!sp) continue;
        const d = Math.hypot(sp.x - mx, sp.y - my);
        if (d < bestScore) { bestScore = d; best = p; }
      }
      if (best) selectPart(best.id, false);
    }
  });
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault();
    cam.goalDist = Math.max(1.25, Math.min(24.0, cam.goalDist * (1 + e.deltaY * 0.001)));
  }, { passive: false });

  canvas.addEventListener("touchstart", (e) => {
    if (e.touches.length === 2) {
      dragMode = null;
      lastPinchDist = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
    }
  }, { passive: true });
  canvas.addEventListener("touchmove", (e) => {
    if (e.touches.length === 2 && lastPinchDist > 0) {
      const d = Math.hypot(
        e.touches[0].clientX - e.touches[1].clientX,
        e.touches[0].clientY - e.touches[1].clientY
      );
      cam.goalDist = Math.max(1.25, Math.min(24.0, cam.goalDist * (lastPinchDist / (d || 1))));
      lastPinchDist = d;
    }
  }, { passive: true });

  function currentAnchor(p) {
    const ex = explodeAmount;
    const a = p.anchor.slice();
    if (p.id === "adxl345") a[1] += ex * 1.1;
    if (p.id === "ds18b20") { a[2] += ex * 0.9; a[1] += ex * 0.3; }
    if (p.id === "ct_clamp") { a[0] -= ex * 0.9; a[1] += ex * 0.5; }
    if (p.id === "esp32_node") a[1] += ex * 0.5;
    return a;
  }

  // --- WebGL2 PBR Engine + Adaptive Soft Shadow Map + Studio IBL + ACES Filmic ---
  const gl = canvas.getContext("webgl2", { antialias: true, alpha: false })
          || canvas.getContext("webgl", { antialias: true, alpha: false });

  let lastVP = null;
  selectPart("pump_motor", false);

  if (!gl) {
    applyScenarioUI("normal");
    const ctx2d = canvas.getContext("2d");
    function drawFallback() {
      const rect = canvas.getBoundingClientRect();
      canvas.width = rect.width; canvas.height = rect.height;
      ctx2d.fillStyle = "#071D2B";
      ctx2d.fillRect(0, 0, canvas.width, canvas.height);
      ctx2d.fillStyle = "#2DD4BF";
      ctx2d.font = "700 15px 'Plus Jakarta Sans Variable', system-ui, sans-serif";
      ctx2d.fillText("AlgaOps 3D Rig Schematic View (WebGL unavailable in browser)", 24, 40);
      requestAnimationFrame(drawFallback);
    }
    requestAnimationFrame(drawFallback);
    return;
  }

  const isGL2 = typeof WebGL2RenderingContext !== "undefined" && gl instanceof WebGL2RenderingContext;
  const anisoExt = gl.getExtension("EXT_texture_filter_anisotropic")
                || gl.getExtension("MOZ_EXT_texture_filter_anisotropic")
                || gl.getExtension("WEBKIT_EXT_texture_filter_anisotropic");
  const maxAniso = anisoExt ? Math.min(16, gl.getParameter(anisoExt.MAX_TEXTURE_MAX_ANISOTROPY_EXT) || 4) : 1;

  const vsSrc = isGL2 ? `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec2 aUV;
    uniform mat4 uVP;
    uniform mat4 uModel;
    uniform mat4 uLightVP;
    out vec3 vNorm;
    out vec3 vWorld;
    out vec2 vUV;
    out vec4 vLightPos;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorld = wp.xyz;
      vNorm = normalize(transpose(inverse(mat3(uModel))) * aNorm);
      vUV = aUV;
      vLightPos = uLightVP * wp;
      gl_Position = uVP * wp;
    }` : `
    attribute vec3 aPos;
    attribute vec3 aNorm;
    attribute vec2 aUV;
    uniform mat4 uVP;
    uniform mat4 uModel;
    varying vec3 vNorm;
    varying vec3 vWorld;
    varying vec2 vUV;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorld = wp.xyz;
      vNorm = mat3(uModel) * aNorm;
      vUV = aUV;
      gl_Position = uVP * wp;
    }`;

  const fsSrc = isGL2 ? `#version 300 es
    precision highp float;
    in vec3 vNorm;
    in vec3 vWorld;
    in vec2 vUV;
    in vec4 vLightPos;
    uniform vec4 uColor;
    uniform vec3 uEye;
    uniform float uEmissive;
    uniform float uHighlight;
    uniform float uMetal;
    uniform float uRough;
    uniform float uUseTex;
    uniform float uUseShadow;
    uniform float uStudioBright;
    uniform sampler2D uTex;
    uniform sampler2D uShadowMap;
    out vec4 fragColor;

    const float PI = 3.14159265359;

    float D_GGX(float NdotH, float a) {
      float a2 = a * a;
      float d = (NdotH * NdotH) * (a2 - 1.0) + 1.0;
      return a2 / max(PI * d * d, 0.0001);
    }
    float G_SchlickGGX(float NdotV, float k) {
      return NdotV / max(NdotV * (1.0 - k) + k, 0.0001);
    }
    float G_Smith(float NdotV, float NdotL, float rough) {
      float r = rough + 1.0;
      float k = (r * r) / 8.0;
      return G_SchlickGGX(NdotV, k) * G_SchlickGGX(NdotL, k);
    }
    vec3 F_Schlick(float cosTheta, vec3 F0) {
      return F0 + (1.0 - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
    }
    vec3 F_SchlickRough(float cosTheta, vec3 F0, float rough) {
      return F0 + (max(vec3(1.0 - rough), F0) - F0) * pow(clamp(1.0 - cosTheta, 0.0, 1.0), 5.0);
    }

    // Analytical 360-degree Photography Studio Softbox Environment Reflection
    vec3 evalStudioEnv(vec3 R, float rough, float bright) {
      float up = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
      vec3 floorCol = mix(vec3(0.03, 0.06, 0.09), vec3(0.18, 0.20, 0.23), bright);
      vec3 horizCol = mix(vec3(0.10, 0.18, 0.24), vec3(0.42, 0.45, 0.49), bright);
      vec3 ceilCol  = mix(vec3(0.32, 0.44, 0.52), vec3(0.86, 0.89, 0.92), bright);
      vec3 env = mix(floorCol, horizCol, smoothstep(0.0, 0.46, up));
      env = mix(env, ceilCol, smoothstep(0.52, 1.0, up));

      // Crisp dark studio reflection band near horizon for photorealistic chrome contrast!
      float darkBand = exp(-pow((R.y - 0.12) * 5.0, 2.0)) * (1.0 - rough * 0.75);
      env *= (1.0 - darkBand * 0.52);

      // Overhead Main Softbox + Left Fill Strip + Back Rim Strip
      float sharpness = mix(28.0, 2.4, rough * rough);
      float box1 = pow(max(dot(R, normalize(vec3(0.38, 0.86, 0.48))), 0.0), sharpness);
      float box2 = pow(max(dot(R, normalize(vec3(-0.74, 0.58, 0.34))), 0.0), sharpness * 0.7);
      float strip3 = pow(max(dot(R, normalize(vec3(-0.18, 0.42, -0.88))), 0.0), sharpness * 0.85);
      float steelBand = smoothstep(0.58 - rough * 0.32, 0.84, dot(R, normalize(vec3(0.42, 0.82, 0.38))))
                      * (1.0 - rough * 0.76);
      env += vec3(1.75, 1.74, 1.70) * (box1 * 1.25 + steelBand * 1.55);
      env += vec3(0.95, 1.06, 1.18) * (box2 * 0.75);
      env += vec3(0.78, 1.10, 1.16) * (strip3 * 0.54);
      return env;
    }

    float calcShadow(vec4 lp, float NdotL) {
      if (uUseShadow < 0.5) return 1.0;
      vec3 proj = lp.xyz / max(lp.w, 0.0001);
      proj = proj * 0.5 + 0.5;
      if (proj.x < 0.005 || proj.x > 0.995 || proj.y < 0.005 || proj.y > 0.995 || proj.z > 0.999) return 1.0;
      float bias = max(0.0019 * (1.0 - NdotL), 0.00045);
      vec2 texel = 1.0 / vec2(textureSize(uShadowMap, 0));
      float vis = 0.0;
      for (int x = -1; x <= 1; x++) {
        for (int y = -1; y <= 1; y++) {
          float d = texture(uShadowMap, proj.xy + vec2(float(x), float(y)) * texel * 1.25).r;
          vis += (proj.z - bias <= d) ? 1.0 : 0.0;
        }
      }
      return mix(0.28, 1.0, vis / 9.0);
    }

    vec3 evalDirectLight(vec3 L, vec3 radiance, vec3 N, vec3 V, vec3 albedo, float metal, float rough, vec3 F0) {
      float NdotL = max(dot(N, L), 0.0);
      if (NdotL <= 0.0) return vec3(0.0);
      vec3 H = normalize(V + L);
      float NdotV = max(dot(N, V), 0.001);
      float NdotH = max(dot(N, H), 0.0);
      float HdotV = max(dot(H, V), 0.0);
      float a = max(rough * rough, 0.04);
      float D = D_GGX(NdotH, a);
      float G = G_Smith(NdotV, NdotL, rough);
      vec3 F = F_Schlick(HdotV, F0);
      vec3 spec = (D * G * F) / max(4.0 * NdotV * NdotL, 0.001);
      vec3 kD = (vec3(1.0) - F) * (1.0 - metal);
      return (kD * albedo / PI + spec) * radiance * NdotL;
    }

    vec3 acesFilm(vec3 x) {
      return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    }

    void main() {
      vec4 texel = uUseTex > 0.5 ? texture(uTex, vUV) : vec4(1.0);
      vec3 srgbAlbedo = uColor.rgb * texel.rgb;
      float alpha = uColor.a * texel.a;
      vec3 albedo = pow(max(srgbAlbedo, vec3(0.0005)), vec3(2.2));

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uEye - vWorld);
      float NdotV = max(dot(N, V), 0.001);
      vec3 R = reflect(-V, N);

      float metal = clamp(uMetal, 0.0, 1.0);
      float rough = clamp(uRough, 0.08, 0.96);
      vec3 F0 = mix(vec3(0.04), albedo, metal);

      vec3 Lkey  = normalize(vec3(0.46, 0.88, 0.54));
      vec3 Lfill = normalize(vec3(-0.74, 0.50, 0.36));
      vec3 Lrim  = normalize(vec3(-0.22, 0.58, -0.82));

      float shadow = calcShadow(vLightPos, max(dot(N, Lkey), 0.0));
      float gain = mix(1.0, 1.15, uStudioBright);

      vec3 direct = evalDirectLight(Lkey,  vec3(2.45, 2.42, 2.36) * gain, N, V, albedo, metal, rough, F0) * shadow
                  + evalDirectLight(Lfill, vec3(0.95, 1.04, 1.14) * gain, N, V, albedo, metal, rough, F0)
                  + evalDirectLight(Lrim,  vec3(0.70, 0.96, 1.02) * gain, N, V, albedo, metal, rough, F0);

      // Studio Softbox IBL (Diffuse Hemisphere + Specular Metallic Reflection)
      vec3 F_ibl = F_SchlickRough(NdotV, F0, rough);
      vec3 kD_ibl = (vec3(1.0) - F_ibl) * (1.0 - metal);
      vec3 irrad = mix(vec3(0.14, 0.19, 0.23), vec3(0.46, 0.50, 0.54), N.y * 0.5 + 0.5)
                 * mix(0.92, 1.48, uStudioBright);
      vec3 envSpec = evalStudioEnv(R, rough, uStudioBright);
      float specEnergy = mix(0.85, 0.25, rough);
      vec3 ambient = kD_ibl * albedo * irrad + envSpec * F_ibl * specEnergy;

      // Subtle grounded contact ambient occlusion near tabletop plane (y ~ 0)
      float groundAO = mix(0.84, 1.0, smoothstep(-0.02, 0.24, vWorld.y));
      vec3 lit = ambient * groundAO + direct + albedo * (uEmissive * 2.1);

      if (uHighlight > 0.5) {
        float fres = pow(1.0 - NdotV, 3.0);
        lit += vec3(0.10, 0.88, 0.76) * (0.04 + fres * 0.45);
      }

      vec3 mapped = acesFilm(lit * 1.02);
      vec3 outSRGB = pow(mapped, vec3(1.0 / 2.2));
      fragColor = vec4(outSRGB, alpha);
    }` : `
    precision mediump float;
    varying vec3 vNorm;
    varying vec3 vWorld;
    varying vec2 vUV;
    uniform vec4 uColor;
    uniform vec3 uEye;
    uniform float uEmissive;
    uniform float uHighlight;
    uniform float uMetal;
    uniform float uUseTex;
    uniform sampler2D uTex;
    void main() {
      vec4 texel = uUseTex > 0.5 ? texture2D(uTex, vUV) : vec4(1.0);
      vec3 albedo = uColor.rgb * texel.rgb;
      vec3 N = normalize(vNorm);
      vec3 V = normalize(uEye - vWorld);
      vec3 L1 = normalize(vec3(0.48, 0.88, 0.54));
      float d1 = max(dot(N, L1), 0.0);
      float hemi = 0.34 + 0.20 * (N.y * 0.5 + 0.5);
      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), mix(24.0, 72.0, uMetal)) * mix(0.22, 0.68, uMetal);
      vec3 base = albedo * (hemi + d1 * 0.78) + vec3(spec) + albedo * uEmissive;
      if (uHighlight > 0.5) base = mix(base, vec3(0.25, 0.92, 0.82), 0.14);
      gl_FragColor = vec4(base, uColor.a * texel.a);
    }`;

  function compile(type, src) {
    const s = gl.createShader(type);
    gl.shaderSource(s, src);
    gl.compileShader(s);
    return s;
  }
  const prog = gl.createProgram();
  gl.attachShader(prog, compile(gl.VERTEX_SHADER, vsSrc));
  gl.attachShader(prog, compile(gl.FRAGMENT_SHADER, fsSrc));
  if (!isGL2) {
    gl.bindAttribLocation(prog, 0, "aPos");
    gl.bindAttribLocation(prog, 1, "aNorm");
    gl.bindAttribLocation(prog, 2, "aUV");
  }
  gl.linkProgram(prog);
  gl.useProgram(prog);

  const uVP = gl.getUniformLocation(prog, "uVP");
  const uModel = gl.getUniformLocation(prog, "uModel");
  const uLightVP = gl.getUniformLocation(prog, "uLightVP");
  const uColor = gl.getUniformLocation(prog, "uColor");
  const uEye = gl.getUniformLocation(prog, "uEye");
  const uEmissive = gl.getUniformLocation(prog, "uEmissive");
  const uHighlight = gl.getUniformLocation(prog, "uHighlight");
  const uMetal = gl.getUniformLocation(prog, "uMetal");
  const uRough = gl.getUniformLocation(prog, "uRough");
  const uUseTex = gl.getUniformLocation(prog, "uUseTex");
  const uUseShadow = gl.getUniformLocation(prog, "uUseShadow");
  const uStudioBright = gl.getUniformLocation(prog, "uStudioBright");
  const uTex = gl.getUniformLocation(prog, "uTex");
  const uShadowMap = gl.getUniformLocation(prog, "uShadowMap");
  gl.uniform1i(uTex, 0);
  if (uShadowMap) gl.uniform1i(uShadowMap, 1);

  // --- Adaptive 1536x1536 WebGL2 Shadow Map FBO ---
  const SHADOW_SIZE = 1536;
  let shadowProg = null, shadowFBO = null, shadowTex = null, suLightVP = null, suModel = null;
  let shadowReady = false;
  if (isGL2) {
    const svs = `#version 300 es
      layout(location=0) in vec3 aPos;
      uniform mat4 uLightVP;
      uniform mat4 uModel;
      void main() { gl_Position = uLightVP * uModel * vec4(aPos, 1.0); }`;
    const sfs = `#version 300 es
      precision highp float;
      void main() {}`;
    shadowProg = gl.createProgram();
    gl.attachShader(shadowProg, compile(gl.VERTEX_SHADER, svs));
    gl.attachShader(shadowProg, compile(gl.FRAGMENT_SHADER, sfs));
    gl.linkProgram(shadowProg);
    suLightVP = gl.getUniformLocation(shadowProg, "uLightVP");
    suModel = gl.getUniformLocation(shadowProg, "uModel");

    shadowTex = gl.createTexture();
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, shadowTex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.DEPTH_COMPONENT24, SHADOW_SIZE, SHADOW_SIZE, 0,
                  gl.DEPTH_COMPONENT, gl.UNSIGNED_INT, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

    shadowFBO = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, shadowTex, 0);
    gl.drawBuffers([gl.NONE]);
    gl.readBuffer(gl.NONE);
    shadowReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.activeTexture(gl.TEXTURE0);
  }

  // --- High-Resolution Procedural Hardware Texture Generator (Zero Network / CSP Safe) ---
  function uploadCanvasTexture(cvs, existingTex) {
    const tex = existingTex || gl.createTexture();
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, cvs);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    if (isGL2) {
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
    } else {
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    if (anisoExt) {
      gl.texParameterf(gl.TEXTURE_2D, anisoExt.TEXTURE_MAX_ANISOTROPY_EXT, maxAniso);
    }
    return tex;
  }

  function makeCanvasTex(w, h, painter) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    painter(c.getContext("2d"), w, h);
    return uploadCanvasTexture(c);
  }

  // Helper: Draw crisp vector Raspberry Pi berry crest on Canvas2D
  function drawRaspberryCrest(g, cx, cy, scale, strokeCol) {
    g.save();
    g.translate(cx, cy);
    g.scale(scale, scale);
    g.strokeStyle = strokeCol;
    g.lineWidth = 4.2;
    g.lineJoin = "round";
    // Crown leaves
    g.beginPath();
    g.ellipse(-15, -34, 15, 8, -0.35, 0, Math.PI * 2);
    g.ellipse(15, -34, 15, 8, 0.35, 0, Math.PI * 2);
    g.stroke();
    // Drupelets cluster
    const drupes = [
      [0, -18, 10], [-18, -10, 10], [18, -10, 10],
      [-24, 9, 10], [0, 4, 11], [24, 9, 10],
      [-15, 25, 10], [15, 25, 10], [0, 34, 10]
    ];
    for (const [dx, dy, dr] of drupes) {
      g.beginPath(); g.arc(dx, dy, dr, 0, Math.PI * 2); g.stroke();
    }
    g.restore();
  }

  // 1. PHOTOREALISTIC RASPBERRY PI 5 MODEL B PCB (1536x1024 — Matches IRL Reference Photo!)
  const TEX_RPI5_PCB = makeCanvasTex(1536, 1024, (g, w, h) => {
    // Rich glossy emerald soldermask with subtle radial depth
    const bg = g.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, "#19a44b");
    bg.addColorStop(0.5, "#159242");
    bg.addColorStop(1, "#117e39");
    g.fillStyle = bg;
    g.fillRect(0, 0, w, h);

    // Realistic lighter-green copper ground planes & high-speed differential trace routing
    g.fillStyle = "rgba(62, 214, 114, 0.14)";
    g.fillRect(140, 200, 1120, 620);
    g.strokeStyle = "rgba(74, 224, 124, 0.34)";
    g.lineWidth = 3.5;
    for (let i = 0; i < 46; i++) {
      const y = 78 + i * 19;
      g.beginPath();
      g.moveTo(95, y);
      g.lineTo(420 + (i % 7) * 58, y);
      g.lineTo(490 + (i % 5) * 62, y + ((i % 2) ? 34 : -34));
      g.lineTo(w - 130, y + ((i % 2) ? 34 : -34));
      g.stroke();
    }
    // Diagonal DDR / PCIe bus meanders
    g.strokeStyle = "rgba(88, 236, 138, 0.32)";
    g.lineWidth = 3;
    for (let i = 0; i < 14; i++) {
      g.beginPath();
      g.moveTo(520 + i * 14, 240);
      g.lineTo(520 + i * 14, 480);
      g.lineTo(620 + i * 12, 580);
      g.stroke();
    }

    // Gold plated micro-vias scattered authentically across PCB
    for (let i = 0; i < 110; i++) {
      const vx = 110 + ((i * 197 + 43) % (w - 220));
      const vy = 110 + ((i * 131 + 29) % (h - 220));
      g.fillStyle = "#e6bf52";
      g.beginPath(); g.arc(vx, vy, 5.5, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#0a3b1c";
      g.beginPath(); g.arc(vx, vy, 2.4, 0, Math.PI * 2); g.fill();
    }

    // 4 Authentic RPi 5 Gold Mounting Holes (left-top, left-bot, mid-right-top, mid-right-bot)
    const holes = [[96, 98], [96, h - 98], [1124, 98], [1124, h - 98]];
    for (const [hx, hy] of holes) {
      g.fillStyle = "#f0c850";
      g.beginPath(); g.arc(hx, hy, 44, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "#b88a1c"; g.lineWidth = 4; g.stroke();
      g.fillStyle = "#082914";
      g.beginPath(); g.arc(hx, hy, 22, 0, Math.PI * 2); g.fill();
    }

    // 40-pin GPIO silkscreen outline & HAT+ GPIO INTERFACE label
    g.strokeStyle = "#f4fcf6";
    g.lineWidth = 4;
    g.strokeRect(184, 34, 836, 118);
    g.fillStyle = "#f4fcf6";
    g.font = "800 32px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("Raspberry Pi", 365, 212);
    // Crisp white square pill "5"
    g.strokeStyle = "#f4fcf6"; g.lineWidth = 3.5;
    g.strokeRect(584, 182, 34, 36);
    g.font = "800 28px 'JetBrains Mono Variable', monospace";
    g.fillText("5", 593, 211);

    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.fillText("HAT+ GPIO INTERFACE", 662, 206);
    g.fillText("MEMORY", 726, 260);
    g.strokeStyle = "#f4fcf6"; g.lineWidth = 2.5;
    g.strokeRect(722, 272, 92, 62);
    for (let r = 0; r < 3; r++) {
      g.fillRect(732, 282 + r * 18, 22, 10);
      g.fillRect(776, 282 + r * 18, 22, 10);
    }

    // Prominent White Raspberry Pi Berry Crest on Left Side (just like reference JPEG!)
    drawRaspberryCrest(g, 245, 578, 1.42, "#f4fcf6");
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.fillStyle = "#f4fcf6";
    g.fillText("Made in the UK", 272, 466);

    // Bold "HDMI" Silkscreen between the 2 micro-HDMI ports (exact reference photo detail!)
    g.font = "900 44px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("HDMI", 605, 868);
    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.fillText("UART", 698, 976);
    g.fillText("STAT", 142, 984);
    g.fillText("PCIe", 42, 650);
    g.fillText("CAM/DISP 1", 928, 768);
    g.fillText("CAM/DISP 0", 1046, 860);
    g.fillText("ETHERNET", 1318, 964);
    g.fillText("FAN", 1184, 152);
    g.fillText("BAT", 424, 986);

    // Fine SMD solder pads & tiny passive component rows around PMIC & HDMI
    for (let i = 0; i < 20; i++) {
      const sx = 240 + i * 24;
      g.fillStyle = "#d9c28a"; g.fillRect(sx, 770, 12, 22);
      g.fillStyle = "#473524"; g.fillRect(sx + 2, 775, 8, 12);
    }
    for (let i = 0; i < 12; i++) {
      const sy = 560 + i * 22;
      g.fillStyle = "#d9c28a"; g.fillRect(424, sy, 22, 12);
      g.fillStyle = "#3a3028"; g.fillRect(429, sy + 2, 12, 8);
    }
  });

  // 1B. Laser-Etched Broadcom BCM2712 Brushed Silver Metal IHS Lid (512x512)
  const TEX_BCM2712 = makeCanvasTex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#d8dfe4");
    grad.addColorStop(0.45, "#f0f4f7");
    grad.addColorStop(1, "#bcc6ce");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Fine brushed metal micro-lines
    g.strokeStyle = "rgba(40, 52, 64, 0.07)";
    g.lineWidth = 2;
    for (let y = 0; y < h; y += 5) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    // Outer machined bevel frame
    g.strokeStyle = "rgba(70, 82, 92, 0.35)";
    g.lineWidth = 10;
    g.strokeRect(20, 20, w - 40, h - 40);
    // Pin-1 laser triangle
    g.fillStyle = "#4b5563";
    g.beginPath(); g.moveTo(46, 46); g.lineTo(86, 46); g.lineTo(46, 86); g.closePath(); g.fill();
    // Authentic Broadcom laser etching
    g.fillStyle = "#334155";
    g.font = "800 38px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("BROADCOM", 74, 178);
    g.font = "700 32px 'JetBrains Mono Variable', monospace";
    g.fillText("BCM2712C0KFBG", 74, 238);
    g.font = "600 28px 'JetBrains Mono Variable', monospace";
    g.fillStyle = "#475569";
    g.fillText("TN2342 P11", 74, 294);
    g.fillText("2816-24 13", 74, 342);
  });

  // 1C. Matte Black RP1-C0 I/O Controller IC with Raspberry Logo (512x512)
  const TEX_CHIP_RP1 = makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#1c2026";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2d343d"; g.lineWidth = 10;
    g.strokeRect(12, 12, w - 24, h - 24);
    drawRaspberryCrest(g, 256, 172, 1.55, "#94a3b8");
    g.fillStyle = "#cbd5e1";
    g.font = "700 42px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    g.fillText("RP1-C0  23/44", 256, 340);
    g.fillStyle = "#94a3b8";
    g.font = "600 34px 'JetBrains Mono Variable', monospace";
    g.fillText("P854920.00", 256, 400);
    g.textAlign = "left";
  });

  // 1D. Matte Black Micron LPDDR4X RAM IC (512x320)
  const TEX_CHIP_RAM = makeCanvasTex(512, 320, (g, w, h) => {
    g.fillStyle = "#1b1f25";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#2c333c"; g.lineWidth = 8;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#94a3b8";
    g.font = "700 44px 'JetBrains Mono Variable', monospace";
    g.fillText("3CT77", 54, 134);
    g.fillText("D8CJG", 54, 206);
    g.font = "600 28px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillStyle = "#64748b";
    g.fillText("LPDDR4X-4267", 54, 266);
  });

  // 1E. Laser-Etched Stainless RJ45 Shield Top ("Trxcom TRJG0926HENL" — exact reference detail!)
  const TEX_RJ45_TOP = makeCanvasTex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#cfd6dc");
    grad.addColorStop(0.5, "#eef2f5");
    grad.addColorStop(1, "#b4bec6");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(40, 50, 60, 0.14)";
    g.lineWidth = 3;
    for (let x = 0; x < w; x += 6) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = "#27313d";
    g.font = "800 56px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("Trxcom", 56, 178);
    g.font = "700 34px 'JetBrains Mono Variable', monospace";
    g.fillText("TRJG0926HENL", 56, 250);
    g.font = "600 30px 'JetBrains Mono Variable', monospace";
    g.fillStyle = "#475569";
    g.fillText("China K 2328", 56, 316);
    // Stamped EMI grounding tabs on edge
    g.fillStyle = "#64748b";
    g.fillRect(w - 58, 90, 26, 76);
    g.fillRect(w - 58, 340, 26, 76);
  });

  // 1F. Stamped Stainless USB Cage Top with Spring-Finger Cutouts
  const TEX_USB_TOP = makeCanvasTex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#d2d9df");
    grad.addColorStop(0.5, "#f1f5f8");
    grad.addColorStop(1, "#b8c2ca");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Two stamped EMI spring-finger cutouts like IRL USB cages
    g.fillStyle = "#334155";
    g.fillRect(w - 110, 96, 66, 78);
    g.fillRect(w - 110, 338, 66, 78);
    g.fillStyle = "#cbd5e1";
    g.fillRect(w - 102, 112, 56, 46);
    g.fillRect(w - 102, 354, 56, 46);
  });

  // 2. Authentic ESP32-WROOM-32U DevKitC Matte-Black PCB Silkscreen (1024x512)
  const TEX_ESP32_PCB = makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#12171d";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(42, 110, 134, 0.36)";
    g.lineWidth = 3;
    for (let i = 0; i < 19; i++) {
      const x = 60 + i * 48;
      g.beginPath(); g.moveTo(x, 38); g.lineTo(x, 126); g.lineTo(x + 18, 212); g.stroke();
      g.beginPath(); g.moveTo(x, h - 38); g.lineTo(x, h - 126); g.lineTo(x + 18, h - 212); g.stroke();
      // Gold plated through-hole solder pads around every pin!
      g.fillStyle = "#e8c052";
      g.beginPath(); g.arc(x, 38, 14, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x, h - 38, 14, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#0b0f14";
      g.beginPath(); g.arc(x, 38, 6, 0, Math.PI * 2); g.fill();
      g.beginPath(); g.arc(x, h - 38, 6, 0, Math.PI * 2); g.fill();
    }
    const topPins = ["3V3","EN","VP","VN","34","35","32","33","25","26","27","14","12","GND","13","D2","D3","CMD","5V"];
    const botPins = ["GND","23","22","TX","RX","21","19","18","5","17","16","4","0","2","15","D1","D0","CLK","GND"];
    g.fillStyle = "#eef6f8";
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    for (let i = 0; i < 19; i++) {
      const x = 60 + i * 48;
      g.fillText(topPins[i], x, 86);
      g.fillText(botPins[i], x, h - 70);
    }
    g.textAlign = "left";
    g.fillStyle = "#5eead4";
    g.font = "800 26px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("ESP32-DevKitC V4", 160, 248);
    g.fillStyle = "#cbd5e1";
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.fillText("EN      BOOT", 148, 314);
  });

  // 3. Laser-Etched Metallic ESP32-WROOM-32U RF Shield Can (512x512 — High-Contrast Laser Etch)
  const TEX_ESP32_SHIELD = makeCanvasTex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#aeb8c2");
    grad.addColorStop(0.5, "#cfd8e0");
    grad.addColorStop(1, "#95a2ae");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(24, 34, 46, 0.10)";
    for (let y = 0; y < h; y += 4) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "#1e293b"; g.lineWidth = 8;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#0f172a";
    g.font = "800 38px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("ESPRESSIF", 44, 108);
    g.font = "800 36px 'JetBrains Mono Variable', monospace";
    g.fillText("ESP32-WROOM", 44, 178);
    g.fillStyle = "#08445c";
    g.font = "800 46px 'JetBrains Mono Variable', monospace";
    g.fillText("-32U", 44, 232);
    g.fillStyle = "#1e293b";
    g.font = "700 22px 'JetBrains Mono Variable', monospace";
    g.fillText("Wi-Fi / BLE 2.4GHz", 44, 290);
    g.fillText("FCC ID: 2AC7Z-ESP32U", 44, 326);
    g.font = "800 26px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("CE   FC   RoHS", 44, 448);
    g.fillStyle = "#0f172a";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if ((r * 7 + c * 11 + r * c) % 3 !== 0) g.fillRect(344 + c * 12, 344 + r * 12, 10, 10);
      }
    }
  });

  // 4. Authentic Blue GY-291 ADXL345 Breakout Silkscreen (512x384)
  const TEX_ADXL345 = makeCanvasTex(512, 384, (g, w, h) => {
    g.fillStyle = "#124bb2";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(130, 195, 255, 0.35)";
    g.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      const px = 54 + i * 57;
      g.beginPath(); g.moveTo(px, h - 22); g.lineTo(px, 220); g.lineTo(256, 180); g.stroke();
      g.fillStyle = "#e8c052";
      g.beginPath(); g.arc(px, h - 22, 12, 0, Math.PI * 2); g.fill();
    }
    g.fillStyle = "#ffffff";
    g.font = "800 34px 'JetBrains Mono Variable', monospace";
    g.fillText("GY-291", 34, 68);
    g.font = "700 26px 'JetBrains Mono Variable', monospace";
    g.fillText("ADXL345", 336, 68);
    g.strokeStyle = "#ffffff"; g.lineWidth = 4;
    g.beginPath(); g.moveTo(56, 200); g.lineTo(56, 128); g.stroke();
    g.beginPath(); g.moveTo(56, 200); g.lineTo(128, 200); g.stroke();
    g.font = "800 24px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("X", 48, 118); g.fillText("Y", 136, 208); g.fillText("Z ⊙", 390, 198);
    const pins = ["GND","VCC","CS","INT1","INT2","SDO","SDA","SCL"];
    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    for (let i = 0; i < 8; i++) g.fillText(pins[i], 54 + i * 57, h - 46);
  });

  // 5. Authentic YHDC SCT-013-030 Blue Split-Core CT Label (512x256)
  const TEX_CT_LABEL = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#1055a6";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d8ecff"; g.lineWidth = 6;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#ffffff";
    g.font = "800 44px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("YHDC  SCT-013-030", 38, 92);
    g.font = "700 30px 'JetBrains Mono Variable', monospace";
    g.fillText("30A / 1V · INTERNAL BURDEN", 38, 152);
    g.fillStyle = "#93c5fd";
    g.font = "700 24px 'JetBrains Mono Variable', monospace";
    g.fillText("K  ────────▶  L   SPLIT-CORE", 38, 204);
  });

  // 6. Industrial Pump Motor Stainless Nameplate (512x256)
  const TEX_PUMP_PLATE = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#d6dee3";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#0b3a54";
    g.fillRect(14, 14, w - 28, 66);
    g.strokeStyle = "#0b3a54"; g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#ffffff";
    g.font = "800 28px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("PBR AUX CIRCULATION PUMP", 32, 56);
    g.fillStyle = "#092232";
    g.font = "700 23px 'JetBrains Mono Variable', monospace";
    g.fillText("POWER: 0.37 kW   SPEED: 2900 RPM", 32, 126);
    g.fillText("INSUL: CLASS F   ENCL: IP55", 32, 166);
    g.fillStyle = "#0d6b65";
    g.fillText("ALGAOPS READ-ONLY RETROFIT", 32, 212);
  });

  // 6B. Glycerin Pressure Gauge Dial Texture (512x512)
  const TEX_GAUGE = makeCanvasTex(512, 512, (g, w, h) => {
    const cx = w * 0.5, cy = h * 0.5;
    g.fillStyle = "#f4f7f9";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#0f172a"; g.lineWidth = 10;
    g.beginPath(); g.arc(cx, cy, 224, 0, Math.PI * 2); g.stroke();
    // Red overpressure arc (4.5 - 6 BAR)
    g.strokeStyle = "#dc2626"; g.lineWidth = 16;
    g.beginPath(); g.arc(cx, cy, 184, -0.35, 0.65); g.stroke();
    // Graduations 0..6 BAR
    for (let i = 0; i <= 24; i++) {
      const a = 2.45 + (i / 24) * 4.55;
      const major = i % 4 === 0;
      g.strokeStyle = "#0f172a";
      g.lineWidth = major ? 6 : 3;
      g.beginPath();
      g.moveTo(cx + Math.cos(a) * (major ? 162 : 178), cy + Math.sin(a) * (major ? 162 : 178));
      g.lineTo(cx + Math.cos(a) * 204, cy + Math.sin(a) * 204);
      g.stroke();
      if (major) {
        g.fillStyle = "#0f172a";
        g.font = "800 36px 'JetBrains Mono Variable', monospace";
        g.textAlign = "center"; g.textBaseline = "middle";
        g.fillText(String(i / 4), cx + Math.cos(a) * 130, cy + Math.sin(a) * 130);
      }
    }
    g.fillStyle = "#0b5e78";
    g.font = "800 34px 'Plus Jakarta Sans Variable', sans-serif";
    g.textAlign = "center";
    g.fillText("BAR", cx, cy + 92);
    // Needle pointing at ~2.4 BAR
    const na = 2.45 + (2.4 / 6.0) * 4.55;
    g.strokeStyle = "#dc2626"; g.lineWidth = 10;
    g.beginPath(); g.moveTo(cx - Math.cos(na) * 38, cy - Math.sin(na) * 38);
    g.lineTo(cx + Math.cos(na) * 155, cy + Math.sin(na) * 155); g.stroke();
    g.fillStyle = "#1e293b";
    g.beginPath(); g.arc(cx, cy, 22, 0, Math.PI * 2); g.fill();
  });

  // 6C. Acrylic CO2 Rotameter Scale Texture (256x512)
  const TEX_ROTAMETER = makeCanvasTex(256, 512, (g, w, h) => {
    g.fillStyle = "#e8f2f5";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#0f2c3f"; g.lineWidth = 6;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#083a54";
    g.font = "800 28px 'JetBrains Mono Variable', monospace";
    g.fillText("CO2 L/m", 58, 52);
    for (let i = 0; i <= 10; i++) {
      const y = 448 - i * 36;
      const major = i % 2 === 0;
      g.strokeStyle = "#0f172a"; g.lineWidth = major ? 4 : 2;
      g.beginPath(); g.moveTo(42, y); g.lineTo(major ? 124 : 94, y); g.stroke();
      if (major) {
        g.fillStyle = "#0f172a";
        g.font = "700 26px 'JetBrains Mono Variable', monospace";
        g.fillText(String(i / 2), 144, y + 9);
      }
    }
  });

  // 7. Industrial ESD Lab Workbench Surface with CAD Grid & Zone Markings (1024x512)
  const TEX_BENCH = makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#15232e";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(45, 212, 191, 0.11)";
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(45, 212, 191, 0.24)";
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = "rgba(196, 232, 238, 0.72)";
    g.font = "700 16px 'JetBrains Mono Variable', monospace";
    g.fillText("ZONE 1 · PUMP & SENSORS", 36, h - 22);
    g.fillText("ZONE 2 · ESP32-32U", 312, h - 22);
    g.fillText("ZONE 4 · RPi 5 GATEWAY", 538, h - 22);
    g.fillText("ZONE 5 · 6-COL PBR", 808, h - 22);
  });

  // 8. 4 Labeled Architectural Assurance Stage Cards (512x512 each)
  const STAGE_SPECS = [
    { num: "01", title: "FIELD SENSORS", sub: "ADXL345 · DS18B20 · CT", col: "#0369a1", bar: "#38bdf8" },
    { num: "02", title: "TRUSTGUARD", sub: "22 RULES · LAYER 1 GATE", col: "#0284c7", bar: "#2dd4bf" },
    { num: "03", title: "EQUIP HEALTH", sub: "FIXED · Z · MAHALANOBIS", col: "#0d9488", bar: "#5eead4" },
    { num: "04", title: "ASCON AUDIT", sub: "NIST SP 800-232 WAL", col: "#059669", bar: "#6ee7b7" }
  ];
  const TEX_STAGES = STAGE_SPECS.map((st) => makeCanvasTex(512, 512, (g, w, h) => {
    g.fillStyle = "#0a2538";
    g.fillRect(0, 0, w, h);
    g.fillStyle = st.col;
    g.fillRect(0, 0, w, 92);
    g.strokeStyle = st.bar; g.lineWidth = 10;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffffff";
    g.font = "800 58px 'JetBrains Mono Variable', monospace";
    g.fillText(st.num, 36, 68);
    g.font = "800 44px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText(st.title, 36, 210);
    g.fillStyle = "#bae6fd";
    g.font = "700 28px 'JetBrains Mono Variable', monospace";
    g.fillText(st.sub, 36, 276);
    g.fillStyle = st.bar;
    for (let i = 0; i < 6; i++) {
      const bh = 45 + ((i * 37 + Number(st.num) * 23) % 90);
      g.fillRect(42 + i * 72, h - 42 - bh, 48, bh);
    }
  }));

  function makeBarrierTex(bg, stripe) {
    return makeCanvasTex(512, 128, (g, w, h) => {
      g.fillStyle = bg;
      g.fillRect(0, 0, w, h);
      g.fillStyle = stripe;
      for (let x = -h; x < w + h; x += 64) {
        g.beginPath();
        g.moveTo(x, h); g.lineTo(x + 32, h); g.lineTo(x + 32 + h, 0); g.lineTo(x + h, 0);
        g.closePath(); g.fill();
      }
    });
  }
  const TEX_GATE_OPEN = makeBarrierTex("#0d9488", "#e6fffb");
  const TEX_GATE_LOCKED = makeBarrierTex("#f59e0b", "#111827");

  // 10 & 11. Dynamic Live Operator Monitor Texture & PBR PLC HMI Texture
  const monCvs = document.createElement("canvas");
  monCvs.width = 1024; monCvs.height = 600;
  const monCtx = monCvs.getContext("2d");
  let TEX_MONITOR = null;

  const plcCvs = document.createElement("canvas");
  plcCvs.width = 512; plcCvs.height = 384;
  const plcCtx = plcCvs.getContext("2d");
  let TEX_PLC = null;

  refreshDynamicTextures = () => {
    const sc = SCENARIOS[activeScenario] || SCENARIOS.normal;
    const g = monCtx;
    g.fillStyle = "#f2f8f8";
    g.fillRect(0, 0, 1024, 600);
    const hdrGrad = g.createLinearGradient(0, 0, 1024, 0);
    hdrGrad.addColorStop(0, "#083a54"); hdrGrad.addColorStop(0.55, "#0b5e78"); hdrGrad.addColorStop(1, "#0d9488");
    g.fillStyle = hdrGrad;
    g.fillRect(0, 0, 1024, 78);
    g.fillStyle = "#ffffff";
    g.font = "800 32px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("AlgaOps Assurance · Live Edge Monitor", 32, 50);
    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.fillText("READ-ONLY · ASCON-HASH256", 690, 48);

    const stCol = sc.cls === "sensor" ? "#d97706" : sc.cls === "equip" ? "#dc2626" : "#059669";
    const stBg  = sc.cls === "sensor" ? "#fef5e6" : sc.cls === "equip" ? "#feecec" : "#e6f7f1";
    g.fillStyle = "#ffffff"; g.fillRect(32, 104, 460, 464);
    g.strokeStyle = stCol; g.lineWidth = 4; g.strokeRect(32, 104, 460, 464);
    g.fillStyle = stBg; g.fillRect(34, 106, 456, 76);
    g.fillStyle = stCol;
    g.font = "800 36px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText(sc.outcome, 56, 156);
    g.fillStyle = "#092232";
    g.font = "800 26px 'JetBrains Mono Variable', monospace";
    g.fillText(`TRUST: ${sc.trustScore} / 100`, 56, 232);
    g.fillText(`GATE:  ${sc.gateOpen ? "OPEN" : "LOCKED"}`, 56, 276);
    g.font = "700 22px 'JetBrains Mono Variable', monospace";
    g.fillStyle = "#2b4c5e";
    g.fillText(`VIB:   ${sc.vibText}`, 56, 344);
    g.fillText(`ELEC:  ${sc.elecText}`, 56, 386);
    g.beginPath(); g.arc(410, 480, 54, 0, Math.PI * 2);
    g.strokeStyle = "#cde2e2"; g.lineWidth = 12; g.stroke();
    g.beginPath(); g.arc(410, 480, 54, -Math.PI * 0.5, -Math.PI * 0.5 + (sc.trustScore / 100) * Math.PI * 2);
    g.strokeStyle = stCol; g.lineWidth = 12; g.stroke();
    g.fillStyle = "#092232";
    g.font = "800 28px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center"; g.fillText(String(sc.trustScore), 410, 490); g.textAlign = "left";

    g.fillStyle = "#ffffff"; g.fillRect(520, 104, 472, 464);
    g.strokeStyle = "#c4dede"; g.lineWidth = 3; g.strokeRect(520, 104, 472, 464);
    g.fillStyle = "#083a54";
    g.font = "800 26px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("Vibration & Current Trend", 548, 152);
    g.strokeStyle = "#d9ecec"; g.lineWidth = 2;
    for (let gy = 200; gy <= 480; gy += 70) {
      g.beginPath(); g.moveTo(548, gy); g.lineTo(964, gy); g.stroke();
    }
    g.strokeStyle = stCol; g.lineWidth = 6;
    g.beginPath();
    for (let i = 0; i <= 28; i++) {
      const px = 548 + i * 14.8;
      const py = sc.cls === "sensor"
        ? (i > 12 ? 360 : 360 + Math.sin(i * 1.4) * 24)
        : sc.cls === "equip"
          ? 410 - i * 6.2 + Math.sin(i * 2.1) * 18
          : 350 + Math.sin(i * 1.3) * 16;
      if (i === 0) g.moveTo(px, py); else g.lineTo(px, py);
    }
    g.stroke();
    g.fillStyle = "#0b6b65";
    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.fillText(`REGIME: ${sc.regime.slice(0, 26)}`, 548, 538);
    TEX_MONITOR = uploadCanvasTexture(monCvs, TEX_MONITOR);

    const p = plcCtx;
    p.fillStyle = "#082534"; p.fillRect(0, 0, 512, 384);
    p.fillStyle = "#0d9488"; p.fillRect(0, 0, 512, 58);
    p.fillStyle = "#ffffff";
    p.font = "800 24px 'Plus Jakarta Sans Variable', sans-serif";
    p.fillText("PT ALGATEK · PBR PLC HMI", 22, 38);
    p.font = "700 26px 'JetBrains Mono Variable', monospace";
    p.fillStyle = "#5eead4";
    p.fillText("PAR LIGHT : 480 µmol/m²s", 26, 114);
    p.fillText("CULTURE pH: 7.42 pH", 26, 162);
    p.fillText("CO2 FLOW  : 1.80 L/min", 26, 210);
    p.fillStyle = sc.plcSparger === "NOMINAL" ? "#6ee7b7" : "#fca5a5";
    p.fillText(`SPARGER   : ${sc.plcSparger}`, 26, 258);
    p.fillStyle = "#0369a1"; p.fillRect(24, 296, 464, 58);
    p.fillStyle = "#ffffff";
    p.font = "800 22px 'JetBrains Mono Variable', monospace";
    p.fillText("READ-ONLY CSV EXPORT · NO WRITE", 44, 333);
    TEX_PLC = uploadCanvasTexture(plcCvs, TEX_PLC);
  };

  function makeMesh(data) {
    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
    return { buf, count: data.length / 8 };
  }

  // --- Core + High-Precision CAD Mesh Library ---
  const MESH_BOX = makeMesh(buildUnitBox());
  const MESH_BEVEL = makeMesh(buildBeveledBox(0.065));
  const MESH_BEVEL_CHIP = makeMesh(buildBeveledBox(0.095));
  const MESH_PCB_RPI = makeMesh(buildRoundedPlate(0.055, 7));
  const MESH_PCB_SMALL = makeMesh(buildRoundedPlate(0.08, 6));
  const MESH_PORT_X = makeMesh(buildCavityPort("x", 0.08));
  const MESH_PORT_Z = makeMesh(buildCavityPort("z", 0.09));
  const MESH_HEX = makeMesh(buildHexPrism());
  const MESH_RING = makeMesh(buildAnnularRing(0.24, 0.50, 20));
  const MESH_CYL = makeMesh(buildUnitCylinder(30));
  const MESH_SPHERE = makeMesh(buildUnitSphere(10, 14));
  const MESH_TORUS = makeMesh(buildUnitTorus(28, 12, 0.5, 0.046));
  const MESH_CT = makeMesh(buildUnitTorus(28, 12, 0.25, 0.068));

  // Batched Pin & Fin Arrays (sharp macro pins with single draw call!)
  const MESH_GPIO40 = makeMesh(buildPinStrip(2, 20, 0.052, 0.052, 0.015, 0.145, 0.015));
  const MESH_POE4 = makeMesh(buildPinStrip(2, 2, 0.048, 0.048, 0.014, 0.11, 0.014));
  const MESH_ESP38 = makeMesh(buildPinStrip(2, 19, 0.056, 0.455, 0.016, 0.072, 0.016));
  const MESH_ADXL8 = makeMesh(buildPinStrip(1, 8, 0.040, 0.0, 0.016, 0.050, 0.016));
  const MESH_FINS13 = makeMesh(buildPinStrip(1, 13, 0.040, 0.0, 0.016, 0.14, 0.66));
  const MESH_SMD_BANK = makeMesh(buildPinStrip(2, 5, 0.042, 0.046, 0.024, 0.018, 0.014));

  // REALISTIC DRAPED CURVED CABLES & PIPING (100% cleared of motor fins!)
  const MESH_CABLE_I2C = makeMesh(buildTubePath(smoothCurve([
    [-5.28, 1.50, 0.50], [-5.06, 1.46, 0.80], [-4.72, 1.12, 1.04], [-4.32, 0.24, 1.10], [-3.30, 0.18, 1.09], [-2.55, 0.22, 1.05], [-2.46, 0.24, 0.90]
  ], 5), 0.024, 8));
  const MESH_CABLE_OW = makeMesh(buildTubePath(smoothCurve([
    [-5.12, 0.92, 0.87], [-4.72, 0.44, 1.12], [-4.10, 0.18, 1.24], [-2.95, 0.18, 1.22], [-2.18, 0.22, 1.14], [-2.10, 0.24, 0.90]
  ], 5), 0.024, 8));
  const MESH_CABLE_CT = makeMesh(buildTubePath(smoothCurve([
    [-6.54, 1.24, 0.35], [-6.45, 0.30, 0.96], [-5.60, 0.18, 1.40], [-3.70, 0.18, 1.44], [-2.10, 0.18, 1.38], [-1.74, 0.24, 0.90]
  ], 5), 0.024, 8));
  // Heavy Black AC Motor Power Cord (Splitter -> Pump Top Junction Box)
  const MESH_CABLE_AC = makeMesh(buildTubePath(smoothCurve([
    [-6.86, 1.48, 0.35], [-6.54, 1.54, 0.35], [-6.24, 1.54, 0.35], [-6.08, 1.50, 0.35]
  ], 4), 0.038, 10));
  // Smooth Curved Coax Pigtail (ESP32-32U U.FL -> Brass SMA Bulkhead)
  const MESH_COAX_SMA = makeMesh(buildTubePath(smoothCurve([
    [-1.53, 0.50, 0.12], [-1.44, 0.53, 0.12], [-1.37, 0.44, 0.12], [-1.31, 0.36, 0.12]
  ], 5), 0.015, 8));
  // Smooth Curved 4-Pin Black PWM Fan Lead (RPi5 Active Cooler -> White FAN JST)
  const MESH_RPI_FAN_WIRE = makeMesh(buildTubePath(smoothCurve([
    [2.16, 0.47, 0.52], [2.32, 0.44, 0.24], [2.30, 0.36, 0.06]
  ], 4), 0.013, 7));
  // Smooth Curved Blue Read-Only CSV Data Cable (PBR PLC -> RPi 5 RJ45 Ethernet)
  const MESH_CABLE_CSV = makeMesh(buildTubePath(smoothCurve([
    [3.89, 0.22, 1.14], [3.55, 0.10, 1.18], [3.10, 0.12, 1.04], [2.80, 0.44, 0.92]
  ], 5), 0.026, 8));
  // Smooth Curved Swept 90-Degree PVC Suction & Discharge Pipes
  const MESH_PIPE_SUCTION = makeMesh(buildTubePath(smoothCurve([
    [-4.55, 0.92, 0.35], [-3.98, 0.92, 0.35], [-3.78, 0.92, 0.15], [-3.78, 0.92, -0.88]
  ], 5), 0.115, 16));
  const MESH_PIPE_DISCHARGE = makeMesh(buildTubePath(smoothCurve([
    [-4.68, 1.32, 0.35], [-4.68, 2.08, 0.35], [-4.68, 2.28, 0.12], [-4.68, 2.28, -0.95]
  ], 5), 0.105, 16));
  // Clear Silicone CO2 Supply Hose (Rotameter -> PBR Bottom Sparger Manifold)
  const MESH_HOSE_CO2 = makeMesh(buildTubePath(smoothCurve([
    [4.12, 0.88, -0.35], [4.12, 0.42, -0.35], [4.26, 0.30, -0.35], [4.45, 0.30, -0.35]
  ], 4), 0.026, 8));

  const BUBBLES = [];
  for (let col = 0; col < 6; col++) {
    for (let b = 0; b < 6; b++) {
      BUBBLES.push({
        col,
        phase: (col * 0.17 + b * 0.167) % 1.0,
        ox: Math.sin(col * 3.1 + b * 2.1) * 0.085,
        oz: Math.cos(col * 2.3 + b * 2.7) * 0.085,
        size: 0.038 + (b % 3) * 0.014
      });
    }
  }

  function bindMesh(mesh, shadowPass) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    if (!shadowPass) {
      gl.enableVertexAttribArray(1);
      gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
      gl.enableVertexAttribArray(2);
      gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
    }
  }

  let boundMesh = null;
  let boundTex = null;
  let currentPassIsShadow = false;

  function draw(mesh, model, rgba, partId, emissive, metal, tex, rough) {
    if (boundMesh !== mesh) {
      bindMesh(mesh, currentPassIsShadow);
      boundMesh = mesh;
    }
    if (currentPassIsShadow) {
      gl.uniformMatrix4fv(suModel, false, model);
      gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
      return;
    }
    if (tex) {
      if (boundTex !== tex) {
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, tex);
        boundTex = tex;
      }
      gl.uniform1f(uUseTex, 1.0);
    } else {
      gl.uniform1f(uUseTex, 0.0);
    }
    const m = metal || 0.0;
    const r = rough !== undefined ? rough : (m > 0.7 ? 0.24 : 0.46);
    gl.uniformMatrix4fv(uModel, false, model);
    gl.uniform4fv(uColor, rgba);
    gl.uniform1f(uEmissive, emissive || 0.0);
    gl.uniform1f(uHighlight, partId && partId === selectedPartId ? 1.0 : 0.0);
    gl.uniform1f(uMetal, m);
    if (uRough) gl.uniform1f(uRough, r);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  const WHITE = [1, 1, 1, 1];
  const MAT = {
    pcbGreen: [0.09, 0.56, 0.28, 1],
    icBlack: [0.12, 0.13, 0.16, 1],
    darkHousing: [0.09, 0.11, 0.14, 1],
    chrome: [0.88, 0.90, 0.92, 1],
    silver: [0.80, 0.84, 0.88, 1],
    brushedIHS: [0.84, 0.86, 0.88, 1],
    steel: [0.70, 0.75, 0.80, 1],
    aluminum: [0.76, 0.80, 0.84, 1],
    gold: [0.95, 0.77, 0.28, 1],
    brass: [0.88, 0.70, 0.28, 1],
    copper: [0.88, 0.52, 0.28, 1],
    jstCream: [0.94, 0.90, 0.80, 1],
    ffcLatch: [0.36, 0.26, 0.18, 1],
    smdInductor: [0.42, 0.45, 0.48, 1],
    usbBlue: [0.06, 0.48, 0.92, 1],
    ctBlue: [0.08, 0.42, 0.78, 1],
    splitterOrange: [0.94, 0.46, 0.10, 1],
    rubber: [0.10, 0.12, 0.14, 1],
    gasketTeal: [0.08, 0.62, 0.58, 1],
    termGreen: [0.08, 0.56, 0.34, 1],
    valveRed: [0.84, 0.16, 0.18, 1]
  };

  function renderOpaqueScene(t, sc, ex, jx, jy, showCooler, studioBright) {
    // =================== STUDIO WORKBENCH & ZONE MATS ===================
    if (studioBright) {
      draw(MESH_BOX, mat4TRS(0.2, -0.20, 0.0, 0, 0, 0, 17.6, 0.30, 6.2), [0.76, 0.78, 0.81, 1], null, 0, 0.05, null, 0.72);
      draw(MESH_BOX, mat4TRS(0.2, -0.05, 3.09, 0, 0, 0, 17.6, 0.05, 0.05), MAT.aluminum, null, 0, 0.82, null, 0.32);
    } else {
      draw(MESH_BOX, mat4TRS(0.2, -0.20, 0.0, 0, 0, 0, 16.6, 0.30, 5.6), WHITE, null, 0.02, 0.12, TEX_BENCH, 0.55);
      draw(MESH_BOX, mat4TRS(0.2, -0.05, 2.79, 0, 0, 0, 16.6, 0.045, 0.045), [0.06, 0.62, 0.56, 1], null, 0.22, 0.45, null, 0.3);
      draw(MESH_BOX, mat4TRS(-5.3, -0.02, -0.1, 0, 0, 0, 4.2, 0.05, 4.2), [0.08, 0.22, 0.34, 1], null, 0, 0.10, null, 0.62);
      draw(MESH_BOX, mat4TRS(-2.1, -0.02, -0.1, 0, 0, 0, 1.95, 0.05, 4.2), [0.06, 0.28, 0.28, 1], null, 0, 0.10, null, 0.62);
      draw(MESH_BOX, mat4TRS(1.85, -0.02, -0.1, 0, 0, 0, 3.65, 0.05, 4.2), [0.07, 0.18, 0.32, 1], null, 0, 0.10, null, 0.62);
      draw(MESH_BOX, mat4TRS(5.55, -0.02, -0.1, 0, 0, 0, 3.3, 0.05, 4.2), [0.06, 0.26, 0.19, 1], null, 0, 0.10, null, 0.62);
    }

    // =================== ZONA 1: INDUSTRIAL PUMP, FLANGED PIPING & 3 SENSORS ===================
    draw(MESH_BEVEL, mat4TRS(-5.3, 0.07, 0.05, 0, 0, 0, 3.6, 0.12, 3.5), [0.07, 0.09, 0.11, 1], "pump_motor", 0, 0.22, null, 0.62);
    draw(MESH_BEVEL, mat4TRS(-5.60 + jx, 0.30 + jy, 0.35, 0, 0, 0, 1.44, 0.30, 0.92), [0.11, 0.16, 0.20, 1], "pump_motor", 0, 0.45, null, 0.42);
    for (const bx of [-6.22, -4.98]) {
      for (const bz of [-0.02, 0.72]) {
        draw(MESH_CYL, mat4TRS(bx + jx, 0.16 + jy, bz, 0, 0, 0, 0.14, 0.02, 0.14), MAT.rubber, "pump_motor", 0, 0.05, null, 0.85);
        draw(MESH_HEX, mat4TRS(bx + jx, 0.20 + jy, bz, 0, 0, 0, 0.095, 0.07, 0.095), MAT.chrome, "pump_motor", 0, 0.94, null, 0.18);
      }
    }

    // Cast Finned Motor Stator (13 Cooling Fins) + Top Junction Box + Riveted Nameplate
    const heatR = 0.06 + sc.motorHeat * 0.52;
    const heatG = 0.36 - sc.motorHeat * 0.16;
    const heatB = 0.42 - sc.motorHeat * 0.24;
    draw(MESH_CYL, mat4TRS(-5.65 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.94, 1.48, 0.94),
         [heatR, heatG, heatB, 1], "pump_motor", sc.motorHeat * 0.25, 0.55, null, 0.38);
    for (let r = -6; r <= 6; r++) {
      draw(MESH_CYL, mat4TRS(-5.65 + r * 0.105 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 1.05, 0.032, 1.05),
           [heatR * 0.86, heatG * 0.86, heatB * 0.86, 1], "pump_motor", 0, 0.62, null, 0.36);
    }
    // Riveted stainless motor nameplate
    draw(MESH_BOX, mat4TRS(-5.88 + jx, 1.24 + jy, 0.76, -0.62, 0, 0, 0.46, 0.22, 0.02), WHITE, "pump_motor", 0.04, 0.72, TEX_PUMP_PLATE, 0.28);
    // Rear ventilated aluminum fan cowl & front cast bearing shield
    draw(MESH_CYL, mat4TRS(-6.45 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.88, 0.18, 0.88), MAT.aluminum, "pump_motor", 0, 0.88, null, 0.28);
    draw(MESH_CYL, mat4TRS(-6.54 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.64, 0.04, 0.64), MAT.darkHousing, "pump_motor", 0, 0.35, null, 0.55);
    draw(MESH_CYL, mat4TRS(-4.92 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 1.02, 0.11, 1.02), MAT.steel, "pump_motor", 0, 0.86, null, 0.26);
    // Cast electrical terminal box on top + 4 corner screws + PG11 AC gland
    draw(MESH_BEVEL, mat4TRS(-5.90 + jx, 1.48 + jy, 0.35, 0, 0, 0, 0.48, 0.24, 0.46), [0.10, 0.13, 0.16, 1], "pump_motor", 0, 0.42, null, 0.45);
    for (const sx of [-0.18, 0.18]) {
      for (const sz of [-0.17, 0.17]) {
        draw(MESH_HEX, mat4TRS(-5.90 + sx + jx, 1.61 + jy, 0.35 + sz, 0, 0, 0, 0.04, 0.025, 0.04), MAT.chrome, "pump_motor", 0, 0.94, null, 0.18);
      }
    }
    draw(MESH_HEX, mat4TRS(-6.16 + jx, 1.50 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.11, 0.10, 0.11), MAT.rubber, "pump_motor", 0, 0.15, null, 0.72);

    // Stainless Pump Shaft & Rotating 6-Blade Copper Impeller + 6 Hex Flange Bolts
    const impX = -4.68 + jx + ex * 0.35;
    draw(MESH_CYL, mat4TRS(-4.84 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.12, 0.45, 0.12), MAT.chrome, "pump_motor", 0, 0.96, null, 0.14);
    draw(MESH_CYL, mat4TRS(impX, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.28, 0.28, 0.28), MAT.copper, "pump_motor", 0.04, 0.94, null, 0.22);
    for (let b = 0; b < 6; b++) {
      const ang = impellerAngle + (b / 6) * Math.PI * 2;
      const by = 0.92 + Math.cos(ang) * 0.24 + jy;
      const bz = 0.35 + Math.sin(ang) * 0.24;
      draw(MESH_BEVEL, mat4TRS(impX, by, bz, ang, 0, 0, 0.22, 0.34, 0.048), [0.92, 0.58, 0.30, 1], "pump_motor", 0.04, 0.94, null, 0.22);
    }
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      draw(MESH_HEX, mat4TRS(-4.48 + jx + ex * 0.65, 0.92 + Math.cos(ang) * 0.44 + jy, 0.35 + Math.sin(ang) * 0.44, 0, 0, Math.PI * 0.5, 0.065, 0.065, 0.065), MAT.chrome, "pump_motor", 0, 0.95, null, 0.16);
    }

    // Swept PVC Pipes + Bolted 4-Bolt PVC Companion Flanges + EPDM Gaskets + Red Ball Valve + Glycerin Gauge
    const pvc = [0.82, 0.87, 0.90, 1];
    draw(MESH_PIPE_SUCTION, mat4Identity(), pvc, "pump_motor", 0, 0.12, null, 0.34);
    draw(MESH_PIPE_DISCHARGE, mat4Identity(), pvc, "pump_motor", 0, 0.12, null, 0.34);
    // Suction bolted flange + EPDM gasket
    draw(MESH_CYL, mat4TRS(-4.36, 0.92, 0.35, 0, 0, Math.PI * 0.5, 0.42, 0.055, 0.42), [0.74, 0.80, 0.84, 1], "pump_motor", 0, 0.18, null, 0.36);
    draw(MESH_CYL, mat4TRS(-4.32, 0.92, 0.35, 0, 0, Math.PI * 0.5, 0.40, 0.025, 0.40), MAT.rubber, "pump_motor", 0, 0.05, null, 0.85);
    // Discharge flange + Red-Handle Isolation Ball Valve
    draw(MESH_CYL, mat4TRS(-4.68, 1.44, 0.35, 0, 0, 0, 0.38, 0.055, 0.38), [0.74, 0.80, 0.84, 1], "pump_motor", 0, 0.18, null, 0.36);
    draw(MESH_CYL, mat4TRS(-4.68, 1.48, 0.35, 0, 0, 0, 0.36, 0.022, 0.36), MAT.rubber, "pump_motor", 0, 0.05, null, 0.85);
    draw(MESH_CYL, mat4TRS(-4.68, 2.02, 0.35, 0, 0, 0, 0.28, 0.22, 0.28), [0.34, 0.40, 0.46, 1], "pump_motor", 0, 0.32, null, 0.42);
    draw(MESH_BEVEL, mat4TRS(-4.46, 2.02, 0.46, 0, 0.25, 0, 0.34, 0.045, 0.075), MAT.valveRed, "pump_motor", 0.04, 0.15, null, 0.35);
    // Detailed Glycerin Pressure Gauge (Brass Hex Stem + Chrome Case + Textured 0-6 BAR Dial!)
    draw(MESH_HEX, mat4TRS(-4.68, 1.72, 0.44, Math.PI * 0.5, 0, 0, 0.085, 0.11, 0.085), MAT.brass, "pump_motor", 0, 0.92, null, 0.22);
    draw(MESH_CYL, mat4TRS(-4.68, 1.72, 0.52, Math.PI * 0.5, 0, 0, 0.27, 0.09, 0.27), MAT.chrome, "pump_motor", 0, 0.96, null, 0.14);
    draw(MESH_CYL, mat4TRS(-4.68, 1.72, 0.568, Math.PI * 0.5, 0, 0, 0.23, 0.015, 0.23), WHITE, "pump_motor", 0.08, 0.08, TEX_GAUGE, 0.18);

    // ---- 1A. IRL GY-291 ADXL345 Breakout Pod + Aluminum Mount + M3 Hex Bolts + SMD Passives ----
    const adxlY = 1.46 + jy + ex * 1.1;
    const sensorBlink = sc.sensorAlert && (Math.sin(t * 10.0) > 0) ? 0.72 : 0.04;
    draw(MESH_BEVEL, mat4TRS(-5.28 + jx, adxlY - 0.04, 0.35, 0, 0, 0, 0.44, 0.055, 0.36), MAT.aluminum, "adxl345", 0, 0.90, null, 0.24);
    draw(MESH_PCB_SMALL, mat4TRS(-5.28 + jx, adxlY + 0.012, 0.35, 0, 0, 0, 0.40, 0.036, 0.30),
         sc.sensorAlert ? [1.0, 0.65, 0.20, 1] : WHITE, "adxl345", sensorBlink, 0.12, TEX_ADXL345, 0.26);
    for (const sx of [-0.15, 0.15]) {
      draw(MESH_RING, mat4TRS(-5.28 + sx + jx, adxlY + 0.034, 0.24, 0, 0, 0, 0.058, 0.014, 0.058), MAT.gold, "adxl345", 0, 0.95, null, 0.18);
      draw(MESH_HEX, mat4TRS(-5.28 + sx + jx, adxlY + 0.052, 0.24, 0, 0, 0, 0.038, 0.026, 0.038), MAT.chrome, "adxl345", 0, 0.96, null, 0.14);
    }
    // Center LGA-14 ADXL345 chip + Pin-1 dot + SOT-23 3.3V LDO + 0603 SMD passives + DuPont shroud
    draw(MESH_BEVEL_CHIP, mat4TRS(-5.28 + jx, adxlY + 0.044, 0.34, 0, 0, 0, 0.105, 0.032, 0.105), MAT.icBlack, "adxl345", 0, 0.12, null, 0.58);
    draw(MESH_SPHERE, mat4TRS(-5.31 + jx, adxlY + 0.062, 0.31, 0, 0, 0, 0.020, 0.010, 0.020), WHITE, "adxl345", 0.3, 0);
    draw(MESH_BEVEL_CHIP, mat4TRS(-5.15 + jx, adxlY + 0.040, 0.35, 0, 0, 0, 0.052, 0.022, 0.038), MAT.icBlack, "adxl345", 0, 0.12, null, 0.58);
    draw(MESH_BOX, mat4TRS(-5.28 + jx, adxlY + 0.028, 0.47, 0, 0, 0, 0.34, 0.032, 0.042), MAT.darkHousing, "adxl345", 0, 0.15, null, 0.55);
    draw(MESH_ADXL8, mat4TRS(-5.28 + jx, adxlY + 0.050, 0.47, 0, 0, 0, 1, 1, 1), MAT.gold, "adxl345", 0, 0.96, null, 0.18);
    draw(MESH_CABLE_I2C, mat4Identity(), [0.92, 0.50, 0.14, 1], "adxl345", 0, 0.08, null, 0.58);

    // ---- 1B. SUS304 DS18B20 Stainless Probe + Saddle Pipe Clip + Thermal Paste ----
    const dsZ = 0.87 + ex * 0.9;
    const dsY = 0.92 + jy + ex * 0.3;
    draw(MESH_BOX, mat4TRS(-5.45 + jx, dsY, dsZ - 0.055, 0, 0, 0, 0.42, 0.13, 0.026), [0.84, 0.87, 0.89, 1], "ds18b20", 0, 0.06, null, 0.65);
    draw(MESH_CYL, mat4TRS(-5.45 + jx, dsY, dsZ, 0, 0, Math.PI * 0.5, 0.115, 0.46, 0.115), MAT.chrome, "ds18b20", 0, 0.98, null, 0.10);
    draw(MESH_SPHERE, mat4TRS(-5.68 + jx, dsY, dsZ, 0, 0, 0, 0.115, 0.115, 0.115), MAT.chrome, "ds18b20", 0, 0.98, null, 0.10);
    draw(MESH_CYL, mat4TRS(-5.18 + jx, dsY, dsZ, 0, 0, Math.PI * 0.5, 0.125, 0.15, 0.125), MAT.rubber, "ds18b20", 0, 0.08, null, 0.78);
    draw(MESH_BEVEL, mat4TRS(-5.45 + jx, dsY, dsZ + 0.015, 0, 0, 0, 0.12, 0.21, 0.155), MAT.steel, "ds18b20", 0, 0.92, null, 0.22);
    draw(MESH_HEX, mat4TRS(-5.45 + jx, dsY + 0.12, dsZ + 0.02, 0, 0, 0, 0.055, 0.055, 0.055), MAT.chrome, "ds18b20", 0, 0.96, null, 0.14);
    draw(MESH_CABLE_OW, mat4Identity(), [0.88, 0.30, 0.36, 1], "ds18b20", 0, 0.08, null, 0.58);

    // ---- 1C. YHDC SCT-013-030 CT + Orange AC Line Splitter + Black AC Power Cord ----
    const ctX = -6.54 - ex * 0.9;
    const ctY = 1.54 + ex * 0.5;
    // Orange AC Line Splitter with recessed NEMA/Schuko face & brass plug body
    draw(MESH_BEVEL, mat4TRS(ctX - 0.34, ctY - 0.14, 0.35, 0, 0, 0, 0.28, 0.54, 0.32), MAT.splitterOrange, "ct_clamp", 0, 0.10, null, 0.38);
    draw(MESH_BOX, mat4TRS(ctX - 0.49, ctY - 0.14, 0.35, 0, 0, 0, 0.02, 0.24, 0.20), MAT.darkHousing, "ct_clamp", 0, 0.10, null, 0.65);
    draw(MESH_CABLE_AC, mat4Identity(), MAT.rubber, "ct_clamp", 0, 0.08, null, 0.76);
    // Split-Core CT Blue Housing + Ferrite Seam + Top Hinged Clasp + Label
    draw(MESH_CT, mat4TRS(ctX, ctY, 0.35, 0, Math.PI * 0.5, 0, 1.06, 1.06, 1.06), MAT.ctBlue, "ct_clamp", 0.02, 0.18, null, 0.36);
    draw(MESH_BEVEL, mat4TRS(ctX, ctY + 0.28, 0.35, 0, 0, 0, 0.22, 0.12, 0.24), MAT.icBlack, "ct_clamp", 0, 0.15, null, 0.52);
    draw(MESH_BEVEL, mat4TRS(ctX, ctY - 0.28, 0.35, 0, 0, 0, 0.26, 0.17, 0.27), WHITE, "ct_clamp", 0.04, 0.18, TEX_CT_LABEL, 0.34);
    draw(MESH_CABLE_CT, mat4Identity(), [0.94, 0.78, 0.20, 1], "ct_clamp", 0, 0.08, null, 0.58);

    // =================== ZONA 2: IRL ESP32-WROOM-32U + SIGNAL CONDITIONING + IP65 BOX ===================
    draw(MESH_BEVEL, mat4TRS(-2.10, 0.24, 0.25, 0, 0, 0, 1.48, 0.36, 1.22), [0.15, 0.20, 0.24, 1], "esp32_node", 0, 0.18, null, 0.52);
    for (const exx of [-2.88, -1.32]) {
      for (const ezz of [-0.26, 0.76]) {
        draw(MESH_BEVEL, mat4TRS(exx, 0.09, ezz, 0, 0, 0, 0.15, 0.07, 0.18), [0.13, 0.17, 0.21, 1], "esp32_node", 0, 0.18, null, 0.55);
        draw(MESH_HEX, mat4TRS(exx, 0.135, ezz, 0, 0, 0, 0.055, 0.03, 0.055), MAT.chrome, "esp32_node", 0, 0.94, null, 0.18);
      }
    }
    draw(MESH_BOX, mat4TRS(-2.10, 0.43, 0.25, 0, 0, 0, 1.44, 0.032, 1.18), MAT.gasketTeal, "esp32_node", 0.06, 0.08, null, 0.72);

    // Rounded Matte-Black ESP32-DevKitC PCB + 4 Brass Standoffs + 38 Gold Pins + Beveled ESP32-WROOM-32U Can
    const pcbY = 0.45 + ex * 0.48;
    for (const sx of [-2.64, -1.60]) {
      for (const sz of [-0.12, 0.36]) {
        draw(MESH_HEX, mat4TRS(sx, pcbY - 0.04, sz, 0, 0, 0, 0.045, 0.06, 0.045), MAT.brass, "esp32_node", 0, 0.94, null, 0.20);
      }
    }
    draw(MESH_PCB_SMALL, mat4TRS(-2.12, pcbY, 0.12, 0, 0, 0, 1.16, 0.044, 0.56), WHITE, "esp32_node", 0.02, 0.14, TEX_ESP32_PCB, 0.30);
    // Dual black pin-header bases + 38 bright gold pins
    draw(MESH_BOX, mat4TRS(-2.136, pcbY + 0.032, -0.108, 0, 0, 0, 1.07, 0.036, 0.052), MAT.darkHousing, "esp32_node", 0, 0.10, null, 0.62);
    draw(MESH_BOX, mat4TRS(-2.136, pcbY + 0.032, 0.348, 0, 0, 0, 1.07, 0.036, 0.052), MAT.darkHousing, "esp32_node", 0, 0.10, null, 0.62);
    draw(MESH_ESP38, mat4TRS(-2.136, pcbY + 0.058, 0.12, 0, 0, 0, 1, 1, 1), MAT.gold, "esp32_node", 0, 0.96, null, 0.16);
    // Beveled brushed-stainless ESP32-WROOM-32U RF Shield Can + Gold U.FL Jack
    draw(MESH_BEVEL_CHIP, mat4TRS(-1.76, pcbY + 0.056, 0.12, 0, 0, 0, 0.38, 0.068, 0.36), WHITE, "esp32_node", 0.02, 0.72, TEX_ESP32_SHIELD, 0.32);
    draw(MESH_RING, mat4TRS(-1.53, pcbY + 0.046, 0.12, 0, 0, 0, 0.060, 0.036, 0.060), MAT.gold, "esp32_node", 0.06, 0.96, null, 0.16);
    // Curved Coax Pigtail -> Hex Brass SMA Bulkhead -> Knurled Collar -> Articulated 2.4 GHz SMA Antenna
    draw(MESH_COAX_SMA, mat4Identity(), MAT.rubber, "esp32_node", 0, 0.10, null, 0.72);
    draw(MESH_HEX, mat4TRS(-1.31, 0.36, 0.12, 0, 0, Math.PI * 0.5, 0.125, 0.14, 0.125), MAT.brass, "esp32_node", 0, 0.95, null, 0.18);
    draw(MESH_CYL, mat4TRS(-1.22, 0.92, 0.12, 0, 0, 0, 0.084, 1.15, 0.084), MAT.rubber, "esp32_node", 0, 0.18, null, 0.65);
    draw(MESH_CYL, mat4TRS(-1.22, 0.44, 0.12, 0, 0, 0, 0.115, 0.13, 0.115), MAT.icBlack, "esp32_node", 0, 0.28, null, 0.48);
    draw(MESH_SPHERE, mat4TRS(-1.22, 1.49, 0.12, 0, 0, 0, 0.084, 0.084, 0.084), MAT.rubber, "esp32_node", 0, 0.18, null, 0.65);

    // Hollow Silver Micro-USB + Tactile EN/BOOT Switches + CP2102 QFN + AMS1117 SOT-223 + Glowing LEDs
    draw(MESH_PORT_X, mat4TRS(-2.67, pcbY + 0.044, 0.12, 0, Math.PI, 0, 0.13, 0.056, 0.16), MAT.chrome, "esp32_node", 0, 0.96, null, 0.14);
    for (const tz of [0.02, 0.22]) {
      draw(MESH_BEVEL, mat4TRS(-2.52, pcbY + 0.036, tz, 0, 0, 0, 0.068, 0.028, 0.068), MAT.chrome, "esp32_node", 0, 0.92, null, 0.20);
      draw(MESH_CYL, mat4TRS(-2.52, pcbY + 0.054, tz, 0, 0, 0, 0.036, 0.018, 0.036), MAT.icBlack, "esp32_node", 0, 0.12, null, 0.58);
    }
    draw(MESH_BEVEL_CHIP, mat4TRS(-2.28, pcbY + 0.036, 0.12, 0, 0, 0, 0.12, 0.028, 0.12), MAT.icBlack, "esp32_node", 0, 0.12, null, 0.58);
    // AMS1117-3.3 SOT-223 voltage regulator with silver heatsink tab
    draw(MESH_BEVEL_CHIP, mat4TRS(-2.40, pcbY + 0.036, 0.23, 0, 0, 0, 0.10, 0.030, 0.065), MAT.icBlack, "esp32_node", 0, 0.12, null, 0.58);
    draw(MESH_BOX, mat4TRS(-2.40, pcbY + 0.030, 0.27, 0, 0, 0, 0.06, 0.016, 0.032), MAT.chrome, "esp32_node", 0, 0.95, null, 0.16);
    // Glowing PWR & TX SMD LEDs
    draw(MESH_SPHERE, mat4TRS(-2.46, pcbY + 0.048, 0.12, 0, 0, 0, 0.038, 0.028, 0.038), [0.98, 0.20, 0.18, 1], "esp32_node", 0.90, 0);
    const txPulse = 0.55 + 0.45 * Math.sin(t * 7.0);
    draw(MESH_SPHERE, mat4TRS(-2.14, pcbY + 0.048, 0.24, 0, 0, 0, 0.040, 0.030, 0.040),
         sc.sensorAlert ? [0.98, 0.64, 0.12, 1] : [0.12, 0.94, 0.80, 1], "esp32_node", txPulse, 0);

    // Signal Conditioning Board + Green 3-Way Phoenix Screw Terminal + Resistors + 10uF Cap + 3.5mm Jack
    draw(MESH_PCB_SMALL, mat4TRS(-2.12, pcbY, 0.58, 0, 0, 0, 0.88, 0.038, 0.27), MAT.pcbGreen, "esp32_node", 0, 0.12, null, 0.30);
    draw(MESH_BEVEL, mat4TRS(-2.44, pcbY + 0.056, 0.58, 0, 0, 0, 0.24, 0.090, 0.13), MAT.termGreen, "esp32_node", 0, 0.10, null, 0.42);
    for (let s = -1; s <= 1; s++) {
      draw(MESH_CYL, mat4TRS(-2.44 + s * 0.072, pcbY + 0.102, 0.58, 0, 0, 0, 0.044, 0.012, 0.044), MAT.brass, "esp32_node", 0, 0.94, null, 0.18);
    }
    draw(MESH_CYL, mat4TRS(-2.18, pcbY + 0.042, 0.58, 0, 0, Math.PI * 0.5, 0.042, 0.13, 0.042), [0.86, 0.74, 0.52, 1], "esp32_node", 0, 0.12, null, 0.48);
    draw(MESH_CYL, mat4TRS(-2.00, pcbY + 0.042, 0.58, 0, 0, Math.PI * 0.5, 0.042, 0.13, 0.042), [0.86, 0.74, 0.52, 1], "esp32_node", 0, 0.12, null, 0.48);
    draw(MESH_CYL, mat4TRS(-1.80, pcbY + 0.090, 0.58, 0, 0, 0, 0.095, 0.14, 0.095), MAT.ctBlue, "esp32_node", 0, 0.38, null, 0.34);
    draw(MESH_CYL, mat4TRS(-1.80, pcbY + 0.162, 0.58, 0, 0, 0, 0.088, 0.012, 0.088), MAT.chrome, "esp32_node", 0, 0.96, null, 0.14);

    // 3x Hex PG7 Cable Glands with domed strain-relief nuts
    for (let g = -1; g <= 1; g++) {
      draw(MESH_CYL, mat4TRS(-2.10 + g * 0.36, 0.24, 0.93, Math.PI * 0.5, 0, 0, 0.13, 0.18, 0.13), MAT.rubber, "esp32_node", 0, 0.12, null, 0.65);
      draw(MESH_HEX, mat4TRS(-2.10 + g * 0.36, 0.24, 0.87, Math.PI * 0.5, 0, 0, 0.19, 0.07, 0.19), [0.16, 0.19, 0.22, 1], "esp32_node", 0, 0.25, null, 0.46);
    }
    draw(MESH_BEVEL, mat4TRS(-2.10, 0.24, -0.82, 0, 0, 0, 0.38, 0.28, 0.38), [0.92, 0.94, 0.96, 1], "esp32_node", 0, 0.12, null, 0.36);

    // =================== ZONA 3: WI-FI / MQTT RINGS & PACKETS ===================
    for (let ring = 0; ring < 3; ring++) {
      const rx = -0.82 + ring * 0.50;
      const pulse = 0.88 + 0.12 * Math.sin(t * 3.2 - ring * 0.9);
      draw(MESH_TORUS, mat4TRS(rx, 1.32, 0.2, 0, Math.PI * 0.5, 0, pulse, pulse, pulse),
           [0.14, 0.78, 0.86, 1], "mqtt_link", 0.35, 0.35, null, 0.25);
    }
    for (let p = 0; p < 3; p++) {
      const progP = ((t * 0.55 + p * 0.333) % 1.0);
      const px = -1.20 + progP * 1.82;
      const py = 1.32 + Math.sin(progP * Math.PI * 2) * 0.14;
      draw(MESH_BEVEL, mat4TRS(px, py, 0.2, 0, t * 1.2, 0, 0.22, 0.12, 0.15),
           [sc.pktColor[0], sc.pktColor[1], sc.pktColor[2], 1], "mqtt_link", 0.55, 0.22, null, 0.3);
    }

    // =================== ZONA 4: PHOTOREALISTIC IRL RASPBERRY PI 5 MODEL B ===================
    // Exact mechanical proportions (85 x 56 mm -> 1.84 x 1.21) & exact component layout matching reference photo!
    const piX = 1.85, piY = 0.32, piZ = 0.55;
    const piTop = piY + 0.024;

    // 4 Authentic Brass Standoffs & 3D Gold Annular Mounting Hole Collars (left edge & mid-right inner holes!)
    for (const [hx, hz] of [[-0.805, -0.49], [-0.805, 0.49], [0.425, -0.49], [0.425, 0.49]]) {
      draw(MESH_HEX, mat4TRS(piX + hx, piY - 0.15, piZ + hz, 0, 0, 0, 0.082, 0.26, 0.082), MAT.brass, "rpi4_gateway", 0, 0.94, null, 0.20);
      draw(MESH_RING, mat4TRS(piX + hx, piTop + 0.005, piZ + hz, 0, 0, 0, 0.105, 0.012, 0.105), MAT.gold, "rpi4_gateway", 0, 0.96, null, 0.18);
    }

    // Rounded-Corner Glossy Emerald Raspberry Pi 5 PCB with Copper Traces & Silkscreen
    draw(MESH_PCB_RPI, mat4TRS(piX, piY, piZ, 0, 0, 0, 1.84, 0.048, 1.21), WHITE, "rpi4_gateway", 0.01, 0.14, TEX_RPI5_PCB, 0.24);

    // 40-Pin GPIO Header (Black Shroud + 2x20 Sharp Metallic Chrome Square Pins)
    draw(MESH_BOX, mat4TRS(piX - 0.19, piTop + 0.026, piZ - 0.495, 0, 0, 0, 1.07, 0.052, 0.112), MAT.darkHousing, "rpi4_gateway", 0, 0.10, null, 0.62);
    draw(MESH_GPIO40, mat4TRS(piX - 0.19, piTop + 0.118, piZ - 0.495, 0, 0, 0, 1, 1, 1), MAT.chrome, "rpi4_gateway", 0, 0.96, null, 0.15);

    // Broadcom BCM2712 SoC: Dark Substrate + Beveled Brushed-Silver Metallic IHS Heat Spreader (Laser-Etched!)
    draw(MESH_BOX, mat4TRS(piX - 0.16, piTop + 0.010, piZ + 0.12, 0, 0, 0, 0.42, 0.020, 0.42), [0.10, 0.24, 0.16, 1], "rpi4_gateway", 0, 0.15, null, 0.45);
    draw(MESH_BEVEL_CHIP, mat4TRS(piX - 0.16, piTop + 0.044, piZ + 0.12, 0, 0, 0, 0.365, 0.052, 0.365), WHITE, "rpi4_gateway", 0, 0.94, TEX_BCM2712, 0.20);

    // Micron LPDDR4X RAM IC (Matte Black Beveled BGA next to BCM2712)
    draw(MESH_BEVEL_CHIP, mat4TRS(piX - 0.24, piTop + 0.022, piZ - 0.21, 0, 0, 0, 0.30, 0.042, 0.20), WHITE, "rpi4_gateway", 0, 0.12, TEX_CHIP_RAM, 0.56);

    // Raspberry Pi RP1-C0 I/O Southbridge IC (Matte Black Beveled QFN with Etched Berry Logo!)
    draw(MESH_BEVEL_CHIP, mat4TRS(piX + 0.24, piTop + 0.020, piZ - 0.14, 0, 0, 0, 0.28, 0.038, 0.28), WHITE, "rpi4_gateway", 0, 0.12, TEX_CHIP_RP1, 0.56);

    // Wi-Fi / Bluetooth Brushed Metallic RF Shield Can (left-back under GPIO)
    draw(MESH_BEVEL_CHIP, mat4TRS(piX - 0.65, piTop + 0.028, piZ - 0.24, 0, 0, 0, 0.25, 0.054, 0.22), MAT.brushedIHS, "rpi4_gateway", 0, 0.94, null, 0.22);

    // Broadcom Gigabit Ethernet PHY IC + Silver SMD Quartz Crystal Oscillator
    draw(MESH_BEVEL_CHIP, mat4TRS(piX + 0.42, piTop + 0.016, piZ + 0.08, 0, 0, 0, 0.14, 0.028, 0.14), MAT.icBlack, "rpi4_gateway", 0, 0.14, null, 0.58);
    draw(MESH_BEVEL, mat4TRS(piX + 0.41, piTop + 0.014, piZ + 0.21, 0, 0, 0, 0.055, 0.022, 0.042), MAT.chrome, "rpi4_gateway", 0, 0.96, null, 0.14);

    // DA9091 Power Management IC (PMIC) + 5x Silver-Grey Molded SMD Power Inductors + SMD Cap Bank!
    draw(MESH_BEVEL_CHIP, mat4TRS(piX - 0.58, piTop + 0.018, piZ + 0.36, 0, 0, 0, 0.15, 0.032, 0.15), MAT.icBlack, "rpi4_gateway", 0, 0.12, null, 0.58);
    for (const [ix, iz, iw, id] of [
      [-0.68, 0.22, 0.072, 0.068], [-0.57, 0.22, 0.072, 0.068], [-0.46, 0.22, 0.072, 0.068],
      [-0.45, 0.35, 0.068, 0.068], [-0.45, 0.45, 0.062, 0.058]
    ]) {
      draw(MESH_BEVEL, mat4TRS(piX + ix, piTop + 0.022, piZ + iz, 0, 0, 0, iw, 0.042, id), MAT.smdInductor, "rpi4_gateway", 0, 0.68, null, 0.34);
    }
    draw(MESH_SMD_BANK, mat4TRS(piX - 0.55, piTop + 0.012, piZ + 0.49, 0, 0, 0, 1, 1, 1), [0.64, 0.48, 0.30, 1], "rpi4_gateway", 0, 0.35, null, 0.38);

    // PCIe 16-Pin FFC Connector (Left Edge: Cream Body + Dark-Brown Flip Locking Latch!)
    draw(MESH_BOX, mat4TRS(piX - 0.84, piTop + 0.030, piZ + 0.04, 0, 0, 0, 0.095, 0.060, 0.30), MAT.jstCream, "rpi4_gateway", 0, 0.08, null, 0.45);
    draw(MESH_BOX, mat4TRS(piX - 0.87, piTop + 0.045, piZ + 0.04, 0, 0, 0, 0.036, 0.042, 0.31), MAT.ffcLatch, "rpi4_gateway", 0, 0.12, null, 0.48);

    // Dual 22-Pin MIPI CSI/DSI FFC Connectors (Lower Right: 2 Parallel Cream Bodies + Dark-Brown Latches!)
    for (const mx of [0.22, 0.34]) {
      draw(MESH_BOX, mat4TRS(piX + mx, piTop + 0.032, piZ + 0.31, 0, 0, 0, 0.072, 0.062, 0.34), MAT.jstCream, "rpi4_gateway", 0, 0.08, null, 0.45);
      draw(MESH_BOX, mat4TRS(piX + mx + 0.022, piTop + 0.050, piZ + 0.31, 0, 0, 0, 0.030, 0.036, 0.35), MAT.ffcLatch, "rpi4_gateway", 0, 0.12, null, 0.48);
    }

    // 3x Cream-White JST Connectors (4-Pin FAN PWM, 2-Pin RTC BAT, 3-Pin UART Debug — exact photo match!)
    draw(MESH_PORT_Z, mat4TRS(piX + 0.46, piTop + 0.042, piZ - 0.48, 0, Math.PI, 0, 0.125, 0.084, 0.095), MAT.jstCream, "rpi4_gateway", 0, 0.06, null, 0.46);
    draw(MESH_PORT_Z, mat4TRS(piX - 0.42, piTop + 0.038, piZ + 0.54, 0, 0, 0, 0.095, 0.076, 0.090), MAT.jstCream, "rpi4_gateway", 0, 0.06, null, 0.46);
    draw(MESH_PORT_Z, mat4TRS(piX - 0.11, piTop + 0.038, piZ + 0.54, 0, 0, 0, 0.105, 0.076, 0.090), MAT.jstCream, "rpi4_gateway", 0, 0.06, null, 0.46);

    // 4-Pin PoE+ Header (2x2 Black Base + 4 Vertical Chrome Pins near Ethernet)
    draw(MESH_BOX, mat4TRS(piX + 0.52, piTop + 0.022, piZ + 0.24, 0, 0, 0, 0.10, 0.042, 0.10), MAT.darkHousing, "rpi4_gateway", 0, 0.10, null, 0.62);
    draw(MESH_POE4, mat4TRS(piX + 0.52, piTop + 0.085, piZ + 0.24, 0, 0, 0, 1, 1, 1), MAT.chrome, "rpi4_gateway", 0, 0.96, null, 0.15);

    // Tactile Power Button + Glowing Green ACT/STAT LED + Underside MicroSD Slot
    draw(MESH_BEVEL, mat4TRS(piX - 0.84, piTop + 0.026, piZ + 0.30, 0, 0, 0, 0.082, 0.050, 0.092), MAT.chrome, "rpi4_gateway", 0, 0.94, null, 0.18);
    draw(MESH_CYL, mat4TRS(piX - 0.89, piTop + 0.028, piZ + 0.30, 0, 0, Math.PI * 0.5, 0.036, 0.030, 0.036), MAT.icBlack, "rpi4_gateway", 0, 0.14, null, 0.55);
    draw(MESH_SPHERE, mat4TRS(piX - 0.82, piTop + 0.022, piZ + 0.40, 0, 0, 0, 0.032, 0.024, 0.032), [0.16, 0.98, 0.48, 1], "rpi4_gateway", 0.95, 0);
    draw(MESH_BOX, mat4TRS(piX - 0.82, piY - 0.036, piZ, 0, 0, 0, 0.24, 0.028, 0.28), MAT.chrome, "rpi4_gateway", 0, 0.92, null, 0.22);

    // Front-Edge Hollow Brushed-Steel Ports: USB-C + 2x Micro-HDMI (sleek authentic low-profile shells!)
    // USB-C Power 5V/5A
    draw(MESH_PORT_Z, mat4TRS(piX - 0.60, piTop + 0.036, piZ + 0.56, 0, 0, 0, 0.188, 0.068, 0.160), MAT.chrome, "rpi4_gateway", 0, 0.96, null, 0.14);
    draw(MESH_BOX, mat4TRS(piX - 0.60, piTop + 0.036, piZ + 0.54, 0, 0, 0, 0.150, 0.044, 0.11), [0.03, 0.04, 0.05, 1], "rpi4_gateway", 0, 0.05, null, 0.90);
    draw(MESH_BOX, mat4TRS(piX - 0.60, piTop + 0.036, piZ + 0.58, 0, 0, 0, 0.116, 0.014, 0.095), MAT.icBlack, "rpi4_gateway", 0, 0.15, null, 0.45);
    // Micro-HDMI 0 & Micro-HDMI 1
    for (const hmx of [-0.26, 0.04]) {
      draw(MESH_PORT_Z, mat4TRS(piX + hmx, piTop + 0.031, piZ + 0.565, 0, 0, 0, 0.142, 0.058, 0.135), MAT.chrome, "rpi4_gateway", 0, 0.96, null, 0.14);
      draw(MESH_BOX, mat4TRS(piX + hmx, piTop + 0.031, piZ + 0.545, 0, 0, 0, 0.108, 0.036, 0.09), [0.03, 0.04, 0.05, 1], "rpi4_gateway", 0, 0.05, null, 0.90);
      draw(MESH_BOX, mat4TRS(piX + hmx, piTop + 0.031, piZ + 0.585, 0, 0, 0, 0.088, 0.012, 0.08), MAT.gold, "rpi4_gateway", 0, 0.94, null, 0.20);
    }

    // Right-Edge Stacked Hollow Metallic Cages: Dual USB 2.0 (Black) + Dual USB 3.0 (Blue) + Trxcom RJ45!
    // 1. Stacked Dual USB 2.0 Cage
    draw(MESH_PORT_X, mat4TRS(piX + 0.80, piTop + 0.175, piZ - 0.34, 0, 0, 0, 0.34, 0.35, 0.27), WHITE, "rpi4_gateway", 0, 0.96, TEX_USB_TOP, 0.16);
    draw(MESH_BOX, mat4TRS(piX + 0.78, piTop + 0.175, piZ - 0.34, 0, 0, 0, 0.24, 0.29, 0.22), [0.03, 0.04, 0.05, 1], "rpi4_gateway", 0, 0.05, null, 0.92);
    draw(MESH_BOX, mat4TRS(piX + 0.86, piTop + 0.175, piZ - 0.34, 0, 0, 0, 0.22, 0.032, 0.24), MAT.chrome, "rpi4_gateway", 0, 0.95, null, 0.18);
    draw(MESH_BOX, mat4TRS(piX + 0.85, piTop + 0.255, piZ - 0.34, 0, 0, 0, 0.20, 0.032, 0.18), MAT.icBlack, "rpi4_gateway", 0, 0.12, null, 0.42);
    draw(MESH_BOX, mat4TRS(piX + 0.85, piTop + 0.095, piZ - 0.34, 0, 0, 0, 0.20, 0.032, 0.18), MAT.icBlack, "rpi4_gateway", 0, 0.12, null, 0.42);
    // 2. Stacked Dual USB 3.0 SuperSpeed Cage (Vivid Blue Tongues!)
    draw(MESH_PORT_X, mat4TRS(piX + 0.80, piTop + 0.175, piZ + 0.00, 0, 0, 0, 0.34, 0.35, 0.27), WHITE, "rpi4_gateway", 0, 0.96, TEX_USB_TOP, 0.16);
    draw(MESH_BOX, mat4TRS(piX + 0.78, piTop + 0.175, piZ + 0.00, 0, 0, 0, 0.24, 0.29, 0.22), [0.03, 0.04, 0.05, 1], "rpi4_gateway", 0, 0.05, null, 0.92);
    draw(MESH_BOX, mat4TRS(piX + 0.86, piTop + 0.175, piZ + 0.00, 0, 0, 0, 0.22, 0.032, 0.24), MAT.chrome, "rpi4_gateway", 0, 0.95, null, 0.18);
    draw(MESH_BOX, mat4TRS(piX + 0.85, piTop + 0.255, piZ + 0.00, 0, 0, 0, 0.20, 0.034, 0.18), MAT.usbBlue, "rpi4_gateway", 0.06, 0.15, null, 0.32);
    draw(MESH_BOX, mat4TRS(piX + 0.85, piTop + 0.095, piZ + 0.00, 0, 0, 0, 0.20, 0.034, 0.18), MAT.usbBlue, "rpi4_gateway", 0.06, 0.15, null, 0.32);
    // 3. Gigabit Ethernet RJ45 Cage (Laser-Etched "Trxcom TRJG0926HENL" Top + Recessed Jack + Gold Pins + LEDs!)
    draw(MESH_PORT_X, mat4TRS(piX + 0.78, piTop + 0.155, piZ + 0.37, 0, 0, 0, 0.38, 0.31, 0.33), WHITE, "rpi4_gateway", 0, 0.96, TEX_RJ45_TOP, 0.16);
    draw(MESH_BOX, mat4TRS(piX + 0.76, piTop + 0.150, piZ + 0.37, 0, 0, 0, 0.26, 0.24, 0.24), [0.03, 0.04, 0.05, 1], "rpi4_gateway", 0, 0.05, null, 0.92);
    draw(MESH_BOX, mat4TRS(piX + 0.84, piTop + 0.215, piZ + 0.37, 0, 0, 0, 0.12, 0.018, 0.16), MAT.gold, "rpi4_gateway", 0, 0.96, null, 0.16);
    draw(MESH_BOX, mat4TRS(piX + 0.965, piTop + 0.275, piZ + 0.27, 0, 0, 0, 0.026, 0.034, 0.036), [0.16, 0.96, 0.45, 1], "rpi4_gateway", 0.92, 0);
    draw(MESH_BOX, mat4TRS(piX + 0.965, piTop + 0.275, piZ + 0.47, 0, 0, 0, 0.026, 0.034, 0.036), [0.98, 0.68, 0.14, 1], "rpi4_gateway", 0.75, 0);

    // Optional Official Raspberry Pi 5 Active Cooler (Toggleable via checkbox or lifted in Exploded View!)
    if (showCooler) {
      const coolY = piTop + 0.115 + ex * 0.65;
      draw(MESH_BOX, mat4TRS(piX - 0.04, coolY - 0.035, piZ + 0.02, 0, 0, 0, 0.96, 0.032, 0.68), MAT.copper, "rpi4_gateway", 0, 0.94, null, 0.22);
      draw(MESH_BEVEL, mat4TRS(piX - 0.04, coolY + 0.018, piZ + 0.02, 0, 0, 0, 0.98, 0.068, 0.70), MAT.aluminum, "rpi4_gateway", 0, 0.88, null, 0.28);
      draw(MESH_FINS13, mat4TRS(piX - 0.255, coolY + 0.105, piZ + 0.02, 0, 0, 0, 1, 1, 1), MAT.silver, "rpi4_gateway", 0, 0.92, null, 0.24);
      draw(MESH_CYL, mat4TRS(piX - 0.52, coolY + 0.068, piZ + 0.34, 0, 0, 0, 0.068, 0.12, 0.068), [0.95, 0.96, 0.98, 1], "rpi4_gateway", 0, 0.08, null, 0.38);
      draw(MESH_CYL, mat4TRS(piX + 0.44, coolY + 0.068, piZ - 0.30, 0, 0, 0, 0.068, 0.12, 0.068), [0.95, 0.96, 0.98, 1], "rpi4_gateway", 0, 0.08, null, 0.38);
      draw(MESH_RPI_FAN_WIRE, mat4Identity(), MAT.rubber, "rpi4_gateway", 0, 0.10, null, 0.72);
      const fanX = piX + 0.20, fanZ = piZ + 0.02;
      draw(MESH_CYL, mat4TRS(fanX, coolY + 0.088, fanZ, 0, 0, 0, 0.52, 0.12, 0.52), MAT.icBlack, "rpi4_gateway", 0, 0.22, null, 0.45);
      draw(MESH_CYL, mat4TRS(fanX, coolY + 0.152, fanZ, 0, 0, 0, 0.16, 0.028, 0.16), [0.18, 0.22, 0.26, 1], "rpi4_gateway", 0, 0.35, null, 0.40);
      for (let fb = 0; fb < 7; fb++) {
        const fa = fanAngle + (fb / 7) * Math.PI * 2;
        draw(MESH_BOX, mat4TRS(fanX + Math.cos(fa) * 0.14, coolY + 0.145, fanZ + Math.sin(fa) * 0.14, 0.22, -fa, 0, 0.17, 0.020, 0.052),
             [0.24, 0.28, 0.32, 1], "rpi4_gateway", 0, 0.28, null, 0.42);
      }
    }

    // LIVE-TEXTURED OPERATOR DASHBOARD MONITOR BEHIND RPi 5
    draw(MESH_CYL, mat4TRS(1.95, 0.95, -1.55, 0, 0, 0, 0.18, 1.85, 0.18), [0.16, 0.20, 0.24, 1], "rpi4_gateway", 0, 0.72, null, 0.32);
    draw(MESH_BEVEL, mat4TRS(1.95, 0.05, -1.55, 0, 0, 0, 1.05, 0.06, 0.62), [0.14, 0.18, 0.22, 1], "rpi4_gateway", 0, 0.72, null, 0.32);
    draw(MESH_BEVEL, mat4TRS(1.95, 2.38, -1.50, 0.04, 0, 0, 2.94, 1.72, 0.12), [0.08, 0.11, 0.14, 1], "rpi4_gateway", 0, 0.32, null, 0.45);
    draw(MESH_BOX, mat4TRS(1.95, 2.38, -1.43, 0.04, 0, 0, 2.74, 1.54, 0.025), WHITE, "rpi4_gateway", 0.34, 0.06, TEX_MONITOR, 0.16);

    // THE TRUST GATE BARRIER POST & STRIPED CAUTION BARRIER ARM
    draw(MESH_BEVEL, mat4TRS(1.15, 0.72, -0.55, 0, 0, 0, 0.22, 1.38, 0.22), [0.14, 0.19, 0.24, 1], "trust_gate", 0, 0.58, null, 0.35);
    draw(MESH_SPHERE, mat4TRS(1.15, 1.46, -0.55, 0, 0, 0, 0.16, 0.16, 0.16),
         sc.gateOpen ? [0.12, 0.92, 0.68, 1] : [0.98, 0.62, 0.12, 1], "trust_gate", 0.85, 0.15, null, 0.22);
    const armLen = 1.12;
    const armCx = 1.15 + Math.cos(gateAngle) * (armLen * 0.5);
    const armCy = 1.25 + Math.sin(gateAngle) * (armLen * 0.5);
    draw(MESH_BEVEL, mat4TRS(armCx, armCy, -0.55, 0, 0, gateAngle, armLen, 0.12, 0.12), WHITE, "trust_gate", 0.22, 0.18,
         sc.gateOpen ? TEX_GATE_OPEN : TEX_GATE_LOCKED, 0.35);

    // 4 LABELED ARCHITECTURAL ASSURANCE STAGE CARDS
    for (let s = 0; s < 4; s++) {
      draw(MESH_BEVEL, mat4TRS(0.75 + s * 0.82, 1.05, -0.82, 0, 0, 0, 0.62, 0.70, 0.07),
           WHITE, s === 0 || s === 1 ? "trust_gate" : "rpi4_gateway", 0.20, 0.16, TEX_STAGES[s], 0.32);
    }

    // =================== ZONA 5: IP66 PBR PLC HMI & 2020 EXTRUDED-ALUMINUM 6-COL PBR ===================
    // Steel Industrial IP66 Cabinet + Hinges + Rotary Isolator + Live HMI Screen + Read-Only CSV Cable
    draw(MESH_BEVEL, mat4TRS(4.30, 0.72, 1.15, 0, 0, 0, 0.86, 1.36, 0.60), [0.15, 0.19, 0.24, 1], "pbr_plc", 0, 0.52, null, 0.38);
    draw(MESH_BOX, mat4TRS(4.30, 0.94, 1.46, 0, 0, 0, 0.66, 0.50, 0.025), WHITE, "pbr_plc", 0.30, 0.08, TEX_PLC, 0.18);
    // Stainless cabinet hinges, chrome handle, red/yellow rotary isolator & pilot lamps
    draw(MESH_BOX, mat4TRS(3.87, 1.08, 1.44, 0, 0, 0, 0.04, 0.12, 0.05), MAT.chrome, "pbr_plc", 0, 0.94, null, 0.18);
    draw(MESH_BOX, mat4TRS(3.87, 0.38, 1.44, 0, 0, 0, 0.04, 0.12, 0.05), MAT.chrome, "pbr_plc", 0, 0.94, null, 0.18);
    draw(MESH_BEVEL, mat4TRS(4.64, 0.52, 1.46, 0, 0, 0, 0.04, 0.22, 0.05), MAT.chrome, "pbr_plc", 0, 0.95, null, 0.16);
    draw(MESH_BOX, mat4TRS(4.46, 0.52, 1.46, 0, 0, 0, 0.12, 0.12, 0.03), [0.95, 0.80, 0.14, 1], "pbr_plc", 0.05, 0.12, null, 0.40);
    draw(MESH_BOX, mat4TRS(4.46, 0.52, 1.485, 0, 0, 0.65, 0.09, 0.032, 0.045), MAT.valveRed, "pbr_plc", 0.05, 0.12, null, 0.38);
    draw(MESH_SPHERE, mat4TRS(4.06, 0.52, 1.46, 0, 0, 0, 0.058, 0.058, 0.058), [0.16, 0.96, 0.52, 1], "pbr_plc", 0.88, 0);
    draw(MESH_SPHERE, mat4TRS(4.22, 0.52, 1.46, 0, 0, 0, 0.058, 0.058, 0.058), [0.14, 0.72, 0.96, 1], "pbr_plc", 0.78, 0);
    draw(MESH_CABLE_CSV, mat4Identity(), [0.16, 0.68, 0.94, 1], "pbr_plc", 0.12, 0.12, null, 0.42);

    // 2020 Extruded Aluminum T-Slot PBR Frame + Corner Brackets + 316L Tri-Clamp Manifolds + Spargers + Rotameter
    draw(MESH_BEVEL, mat4TRS(5.60, 0.14, -0.35, 0, 0, 0, 2.82, 0.14, 1.10), [0.12, 0.15, 0.18, 1], "pbr_columns", 0, 0.62, null, 0.36);
    draw(MESH_BEVEL, mat4TRS(5.60, 3.68, -0.35, 0, 0, 0, 2.82, 0.12, 1.10), [0.12, 0.15, 0.18, 1], "pbr_columns", 0, 0.62, null, 0.36);
    draw(MESH_BOX, mat4TRS(5.60, 3.60, -0.35, 0, 0, 0, 2.48, 0.042, 0.18), [0.90, 1.0, 0.96, 1], "pbr_columns", 0.92, 0.10, null, 0.20);
    // 4 Vertical 2020 Extruded Aluminum Corner Posts
    for (const px of [4.26, 6.94]) {
      for (const pz of [-0.78, 0.08]) {
        draw(MESH_BEVEL, mat4TRS(px, 1.91, pz, 0, 0, 0, 0.095, 3.52, 0.095), MAT.aluminum, "pbr_columns", 0, 0.88, null, 0.24);
      }
    }
    // 316L Stainless Sanitary Top & Bottom Manifolds + Tri-Clamp Collars + Ceramic Spargers
    draw(MESH_CYL, mat4TRS(5.60, 3.48, -0.35, 0, 0, Math.PI * 0.5, 0.16, 2.58, 0.16), MAT.chrome, "pbr_columns", 0, 0.96, null, 0.14);
    draw(MESH_CYL, mat4TRS(5.60, 0.30, -0.35, 0, 0, Math.PI * 0.5, 0.16, 2.58, 0.16), MAT.steel, "pbr_columns", 0, 0.92, null, 0.20);
    for (let col = 0; col < 6; col++) {
      const cx = 4.55 + col * 0.42;
      draw(MESH_CYL, mat4TRS(cx, 0.38, -0.35, 0, 0, 0, 0.38, 0.10, 0.38), MAT.chrome, "pbr_columns", 0, 0.96, null, 0.15);
      draw(MESH_RING, mat4TRS(cx, 0.44, -0.35, 0, 0, 0, 0.42, 0.036, 0.42), MAT.steel, "pbr_columns", 0, 0.94, null, 0.18);
      draw(MESH_CYL, mat4TRS(cx, 3.42, -0.35, 0, 0, 0, 0.38, 0.10, 0.38), MAT.chrome, "pbr_columns", 0, 0.96, null, 0.15);
      draw(MESH_RING, mat4TRS(cx, 3.36, -0.35, 0, 0, 0, 0.42, 0.036, 0.42), MAT.steel, "pbr_columns", 0, 0.94, null, 0.18);
      // White porous ceramic CO2 sparger stone inside base of each column
      draw(MESH_CYL, mat4TRS(cx, 0.50, -0.35, 0, 0, 0, 0.16, 0.09, 0.16), [0.92, 0.94, 0.95, 1], "pbr_columns", 0.06, 0.05, null, 0.78);
    }
    // Side Acrylic CO2 Rotameter (0-5 L/min) + Brass Fittings + Silicone Supply Hose
    draw(MESH_BEVEL, mat4TRS(4.12, 1.18, -0.35, 0, 0, 0, 0.18, 0.54, 0.14), WHITE, "pbr_columns", 0.06, 0.10, TEX_ROTAMETER, 0.22);
    draw(MESH_HEX, mat4TRS(4.12, 1.48, -0.35, 0, 0, 0, 0.10, 0.07, 0.10), MAT.brass, "pbr_columns", 0, 0.94, null, 0.18);
    draw(MESH_HEX, mat4TRS(4.12, 0.88, -0.35, 0, 0, 0, 0.10, 0.07, 0.10), MAT.brass, "pbr_columns", 0, 0.94, null, 0.18);
    draw(MESH_HOSE_CO2, mat4Identity(), [0.76, 0.90, 0.94, 1], "pbr_columns", 0.04, 0.12, null, 0.25);

    // Rising CO2 micro-bubbles inside PBR columns
    for (const b of BUBBLES) {
      const cx = 4.55 + b.col * 0.42 + b.ox;
      const progB = (b.phase + t * 0.24 * sc.bubbleSpeed) % 1.0;
      const by = 0.54 + progB * 2.80;
      const bz = -0.35 + b.oz;
      draw(MESH_SPHERE, mat4TRS(cx, by, bz, 0, 0, 0, b.size, b.size, b.size), [0.88, 1.0, 0.94, 1], "pbr_columns", 0.72, 0.10, null, 0.15);
    }
  }

  applyScenarioUI("normal");
  let prevTime = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, (now - prevTime) / 1000.0);
    prevTime = now;
    const t = now / 1000.0;
    const sc = SCENARIOS[activeScenario] || SCENARIOS.normal;

    if (chkSpin.checked && !dragMode) cam.goalYaw += dt * 0.26;

    const k = Math.min(1.0, dt * 9.0);
    cam.yaw += (cam.goalYaw - cam.yaw) * k;
    cam.pitch += (cam.goalPitch - cam.pitch) * k;
    cam.dist += (cam.goalDist - cam.dist) * k;
    for (let i = 0; i < 3; i++) cam.target[i] += (cam.goalTarget[i] - cam.target[i]) * k;

    impellerAngle = (impellerAngle + dt * sc.impellerSpeed) % (Math.PI * 2);
    fanAngle = (fanAngle + dt * 14.0) % (Math.PI * 2);
    const targetGate = sc.gateOpen ? 1.22 : 0.04;
    gateAngle += (targetGate - gateAngle) * Math.min(1.0, dt * 7.0);

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const cw = Math.max(1, Math.floor(canvas.clientWidth * dpr));
    const ch = Math.max(1, Math.floor(canvas.clientHeight * dpr));
    if (canvas.width !== cw || canvas.height !== ch) {
      canvas.width = cw;
      canvas.height = ch;
    }

    const ex = explodeAmount;
    const xray = chkXray.checked;
    const showCooler = Boolean(chkCooler && chkCooler.checked) || ex > 0.08;
    const studioBright = Boolean(chkStudio && chkStudio.checked);
    const jx = Math.sin(t * 47.0) * sc.pumpShake;
    const jy = Math.cos(t * 53.0) * sc.pumpShake;

    // Adaptive Shadow Frustum: full rig at overview, razor-sharp macro shadow when zoomed onto RPi 5 / ESP32!
    const focusLight = cam.dist < 6.0;
    const ltgt = focusLight ? [cam.target[0], Math.max(0.2, cam.target[1]), cam.target[2]] : [0.2, 0.9, 0.0];
    const ldist = focusLight ? 9.0 : 18.0;
    const lpos = [ltgt[0] + 0.46 * ldist, ltgt[1] + 0.88 * ldist, ltgt[2] + 0.54 * ldist];
    const halfW = focusLight ? Math.max(2.2, cam.dist * 0.92) : 10.4;
    const halfH = focusLight ? Math.max(2.0, cam.dist * 0.85) : 5.4;
    const lightVP = mat4Mul(
      mat4Ortho(-halfW, halfW, -halfH, halfH, 1.0, ldist * 2.4),
      mat4LookAt(lpos, ltgt, [0, 1, 0])
    );

    // ---- PASS 1: REAL-TIME SHADOW DEPTH MAP ----
    if (shadowReady) {
      currentPassIsShadow = true;
      boundMesh = null;
      gl.bindFramebuffer(gl.FRAMEBUFFER, shadowFBO);
      gl.viewport(0, 0, SHADOW_SIZE, SHADOW_SIZE);
      gl.clear(gl.DEPTH_BUFFER_BIT);
      gl.enable(gl.DEPTH_TEST);
      gl.depthMask(true);
      gl.disable(gl.BLEND);
      gl.enable(gl.POLYGON_OFFSET_FILL);
      gl.polygonOffset(1.8, 3.0);
      gl.useProgram(shadowProg);
      gl.uniformMatrix4fv(suLightVP, false, lightVP);

      renderOpaqueScene(t, sc, ex, jx, jy, showCooler, studioBright);

      gl.disable(gl.POLYGON_OFFSET_FILL);
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      currentPassIsShadow = false;
      boundMesh = null;
    }

    // ---- PASS 2: STUDIO PBR + IBL + SOFT SHADOW MAIN RENDER ----
    gl.viewport(0, 0, cw, ch);
    if (studioBright) {
      gl.clearColor(0.75, 0.77, 0.80, 1.0);
    } else {
      gl.clearColor(0.032, 0.088, 0.125, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    const eye = [
      cam.target[0] + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
      cam.target[1] + cam.dist * Math.sin(cam.pitch),
      cam.target[2] + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw)
    ];
    const proj = mat4Perspective(40 * Math.PI / 180, cw / ch, 0.08, 85.0);
    const view = mat4LookAt(eye, cam.target, [0, 1, 0]);
    const vp = mat4Mul(proj, view);
    lastVP = vp;

    gl.useProgram(prog);
    gl.uniformMatrix4fv(uVP, false, vp);
    if (uLightVP) gl.uniformMatrix4fv(uLightVP, false, lightVP);
    gl.uniform3fv(uEye, eye);
    if (uUseShadow) gl.uniform1f(uUseShadow, shadowReady ? 1.0 : 0.0);
    if (uStudioBright) gl.uniform1f(uStudioBright, studioBright ? 1.0 : 0.0);
    if (shadowReady) {
      gl.activeTexture(gl.TEXTURE1);
      gl.bindTexture(gl.TEXTURE_2D, shadowTex);
      gl.activeTexture(gl.TEXTURE0);
    }

    renderOpaqueScene(t, sc, ex, jx, jy, showCooler, studioBright);

    // ---- PASS 3: TRANSLUCENT GLASS, WATER & CUTAWAY LIDS ----
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    draw(MESH_BOX, mat4TRS(-4.35, 1.15, -1.05, 0, 0, 0, 1.32, 1.35, 1.22), [0.22, 0.72, 0.88, 0.34], "pump_motor", 0.06, 0.15, null, 0.16);
    draw(MESH_BOX, mat4TRS(-4.35, 1.30, -1.05, 0, 0, 0, 1.40, 1.72, 1.30), [0.80, 0.92, 0.98, 0.18], "pump_motor", 0, 0.65, null, 0.12);

    const volAlpha = xray ? 0.22 : 0.78;
    draw(MESH_CYL, mat4TRS(-4.68 + jx + ex * 0.65, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.98, 0.44, 0.98),
         [0.72, 0.86, 0.90, volAlpha], "pump_motor", 0.04, 0.65, null, 0.18);

    const lidY = 0.56 + ex * 1.10;
    const lidAlpha = xray ? 0.16 : 0.56;
    draw(MESH_BEVEL, mat4TRS(-2.10, lidY, 0.25, 0, 0, 0, 1.48, 0.07, 1.22),
         [0.74, 0.92, 0.96, lidAlpha], "esp32_node", 0.04, 0.68, null, 0.14);
    for (const sx of [-2.76, -1.44]) {
      for (const sz of [-0.28, 0.78]) {
        draw(MESH_HEX, mat4TRS(sx, lidY + 0.045, sz, 0, 0, 0, 0.06, 0.04, 0.06), MAT.chrome, "esp32_node", 0, 0.96, null, 0.14);
      }
    }

    const algaeAlpha = activeScenario === "sparger_fouling" ? 0.60 : 0.44;
    for (let col = 0; col < 6; col++) {
      const cx = 4.55 + col * 0.42;
      draw(MESH_CYL, mat4TRS(cx, 1.90, -0.35, 0, 0, 0, 0.34, 3.00, 0.34),
           [0.14, 0.78, 0.48, algaeAlpha], "pbr_columns", 0.18, 0.42, null, 0.14);
    }

    gl.depthMask(true);
    gl.disable(gl.BLEND);

    // =================== ANTI-OVERLAP 3D HUD CALLOUT CANVAS ===================
    if (hudCanvas.width !== cw || hudCanvas.height !== ch) {
      hudCanvas.width = cw;
      hudCanvas.height = ch;
    }
    hudCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const rectW = canvas.clientWidth;
    const rectH = canvas.clientHeight;
    hudCtx.clearRect(0, 0, rectW, rectH);
    if (chkLabels.checked) {
      hudCtx.font = "700 12px 'Plus Jakarta Sans Variable', system-ui, sans-serif";
      hudCtx.textBaseline = "middle";
      const placed = [];
      for (const p of PARTS) {
        const sp = projectPoint(vp, currentAnchor(p), rectW, rectH);
        if (!sp || sp.x < 18 || sp.x > rectW - 18 || sp.y < 68 || sp.y > rectH - 32) continue;
        const tw = hudCtx.measureText(p.label).width;
        const bw = tw + 18;
        const bh = 25;
        const bx = Math.max(8, Math.min(rectW - bw - 8, sp.x - bw * 0.5));
        let by = Math.max(66, sp.y - 28 - bh * 0.5);
        for (let pass = 0; pass < 6; pass++) {
          let hit = false;
          for (const prev of placed) {
            const xOverlap = bx < prev.bx + prev.bw + 6 && bx + bw + 6 > prev.bx;
            const yOverlap = by < prev.by + prev.bh + 5 && by + bh + 5 > prev.by;
            if (xOverlap && yOverlap) {
              by = Math.max(66, prev.by - bh - 6);
              hit = true;
            }
          }
          if (!hit) break;
        }
        placed.push({ p, sp, bx, by, bw, bh });
      }

      for (const item of placed) {
        const { p, sp, bx, by, bw, bh } = item;
        const sel = p.id === selectedPartId;
        const cx = bx + bw * 0.5;
        const lineEndY = by + bh < sp.y ? by + bh : by;

        hudCtx.beginPath();
        hudCtx.moveTo(sp.x, sp.y);
        hudCtx.lineTo(cx, lineEndY);
        hudCtx.strokeStyle = sel ? "#2DD4BF" : "rgba(45, 212, 191, 0.65)";
        hudCtx.lineWidth = sel ? 1.8 : 1.25;
        hudCtx.stroke();

        hudCtx.beginPath();
        hudCtx.arc(sp.x, sp.y, sel ? 4.0 : 2.8, 0, Math.PI * 2);
        hudCtx.fillStyle = sel ? "#2DD4BF" : "#14B8A6";
        hudCtx.fill();

        hudCtx.fillStyle = sel ? "rgba(10, 74, 88, 0.96)" : "rgba(7, 29, 43, 0.90)";
        hudCtx.strokeStyle = sel ? "#2DD4BF" : "#25607D";
        hudCtx.lineWidth = sel ? 1.6 : 1.1;
        hudCtx.beginPath();
        hudCtx.roundRect(bx, by, bw, bh, 7);
        hudCtx.fill();
        hudCtx.stroke();

        hudCtx.fillStyle = sel ? "#ffffff" : "#E6F4F5";
        hudCtx.fillText(p.label, bx + 9, by + bh * 0.5 + 0.5);
      }
    }

    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
})();
