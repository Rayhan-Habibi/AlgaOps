/* AlgaOps Assurance — Photorealistic Textured WebGL2 3D Hardware & PBR Digital Twin
 * Real-world web-referenced hardware: Raspberry Pi 5 + Official Active Cooler
 * (BCM2712, RP1, 40-pin GPIO, USB 3.0 blue, GbE, PCIe, FAN header, silkscreen),
 * ESP32-WROOM-32U DevKitC (laser-etched RF can, U.FL -> SMA external 2.4 GHz
 * antenna, IP65 box + PG7 glands), GY-291 ADXL345, SUS304 DS18B20 + pipe clip,
 * YHDC SCT-013-030 CT + orange AC Line Splitter, draped curved cables, swept PVC
 * elbows, live dashboard monitor texture, PBR PLC HMI, and 6-column tubular PBR.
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
      desc: "Pompa sirkulasi/aerasi pendukung PBR lengkap dengan tangki fluida, pressure gauge, dan pipa PVC sweep-bend. Dipantau 100% non-invasif dari luar casing tanpa menyentuh media kultur.",
      anchor: [-5.45, 1.05, 0.25],
      pickRadius: 1.35,
      cam: { target: [-5.1, 1.12, 0.05], yaw: 0.46, pitch: 0.34, dist: 4.9 },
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
      desc: "PCB biru GY-291 bersilkscreen lengkap (sumbu X/Y/Z & 8-pin I2C) dengan chip LGA-14 ADXL345 terpasang kaku pada blok aluminium di rumah bantalan motor (800 Hz + self-test).",
      anchor: [-5.28, 1.85, 0.35],
      pickRadius: 0.55,
      cam: { target: [-5.28, 1.50, 0.35], yaw: 0.55, pitch: 0.45, dist: 2.3 },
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
      desc: "Probe tabung stainless SUS304 berujung bulat diklem rapat dengan pipe-clip dan pasta termal pada permukaan luar motor untuk melacak suhu casing vs lingkungan.",
      anchor: [-5.45, 0.92, 0.96],
      pickRadius: 0.55,
      cam: { target: [-5.45, 0.92, 0.72], yaw: 0.25, pitch: 0.26, dist: 2.5 },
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
      desc: "CT split-core biru YHDC 30A/1V (internal burden) menjepit satu konduktor berisolasi lewat AC line splitter oranye bersertifikat tanpa mengupas kabel listrik AC.",
      anchor: [-6.58, 1.62, 0.35],
      pickRadius: 0.65,
      cam: { target: [-6.45, 1.45, 0.35], yaw: -0.68, pitch: 0.32, dist: 2.7 },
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
      desc: "DevKitC hitam bersilkscreen 38-pin dengan modul RF ESP32-WROOM-32U berkonektor emas U.FL -> pigtail koaksial -> antena SMA eksternal 2.4 GHz menembus boks IP65 + 3 gland PG7.",
      anchor: [-2.10, 1.25, 0.25],
      pickRadius: 1.25,
      cam: { target: [-2.10, 0.65, 0.25], yaw: 0.30, pitch: 0.54, dist: 2.95 },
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
      title: "Raspberry Pi 5 Model B + Official Active Cooler + C11 Core",
      desc: "Raspberry Pi 5 (BCM2712 + RP1 I/O + Active Cooler 4-pin PWM + 40-pin GPIO + 2x USB 3.0 biru + GbE + PCIe) menjalankan C11 libalgaops, SQLite WAL, dan Ascon-Hash256.",
      anchor: [1.85, 0.95, 0.55],
      pickRadius: 1.35,
      cam: { target: [1.85, 0.62, 0.52], yaw: -0.38, pitch: 0.54, dist: 2.95 },
      specs: {
        "Perangkat": "Raspberry Pi 5 (BCM2712, RP1, Active Cooler, 40-pin)",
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
      desc: "6 kolom borosilikat kultur mikroalga dengan manifold 316L tri-clamp & sparger diffuser CO2. Gelembung menjaga transfer massa CO2 dan mencegah O2 inhibition.",
      anchor: [5.60, 2.45, -0.35],
      pickRadius: 1.85,
      cam: { target: [5.45, 1.85, -0.2], yaw: -0.48, pitch: 0.28, dist: 5.8 },
      specs: {
        "Konteks Mitra": "PT. Algatek Karbon Nusantara (calon mitra)",
        "Konstruksi": "6 kolom borosilikat + manifold 316L tri-clamp",
        "Risiko Utama": "Sparger biofouling & aerasi mati saat siang hari",
        "Status Fisik": "Sistem eksisting — TIDAK dimodifikasi AlgaOps"
      }
    },
    {
      id: "pbr_plc",
      label: "PBR Smart Monitoring / PLC",
      zone: "ZONA 5 · SAFETY BOUNDARY",
      title: "Panel HMI Pemantauan Proses PBR Eksisting (Read-Only CSV)",
      desc: "Panel HMI industri memantau PAR, pH, dan aliran CO2. AlgaOps hanya membaca ekspor CSV satu arah bila diizinkan pemilik untuk korelasi photoperiod tanpa perintah balik.",
      anchor: [4.30, 1.15, 1.15],
      pickRadius: 0.85,
      cam: { target: [4.30, 0.9, 1.0], yaw: -0.35, pitch: 0.34, dist: 3.5 },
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
      pumpShake: 0.006,
      bubbleSpeed: 1.0,
      pktColor: [0.16, 0.86, 0.72],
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
      pumpShake: 0.006,
      bubbleSpeed: 1.0,
      pktColor: [0.96, 0.65, 0.14],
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
      pumpShake: 0.050,
      bubbleSpeed: 0.45,
      pktColor: [0.94, 0.36, 0.34],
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
      pumpShake: 0.022,
      bubbleSpeed: 0.16,
      pktColor: [0.94, 0.36, 0.34],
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

  // --- Interleaved Geometry Builders (8 floats/vert: px,py,pz, nx,ny,nz, u,v) ---
  function buildUnitBox() {
    // Faces ordered so top (+Y) has u: left->right (+X), v: back(-Z)->front(+Z),
    // and front (+Z) has u: left->right (+X), v: top(+Y)->bottom(-Y) for upright Canvas2D textures!
    const faces = [
      { n: [0, 0, 1], v: [[-0.5,-0.5,0.5,0,1],[0.5,-0.5,0.5,1,1],[0.5,0.5,0.5,1,0],[-0.5,0.5,0.5,0,0]] },
      { n: [0, 0,-1], v: [[0.5,-0.5,-0.5,0,1],[-0.5,-0.5,-0.5,1,1],[-0.5,0.5,-0.5,1,0],[0.5,0.5,-0.5,0,0]] },
      { n: [0, 1, 0], v: [[-0.5,0.5,0.5,0,1],[0.5,0.5,0.5,1,1],[0.5,0.5,-0.5,1,0],[-0.5,0.5,-0.5,0,0]] },
      { n: [0,-1, 0], v: [[-0.5,-0.5,-0.5,0,1],[0.5,-0.5,-0.5,1,1],[0.5,-0.5,0.5,1,0],[-0.5,-0.5,0.5,0,0]] },
      { n: [1, 0, 0], v: [[0.5,-0.5,0.5,0,1],[0.5,-0.5,-0.5,1,1],[0.5,0.5,-0.5,1,0],[0.5,0.5,0.5,0,0]] },
      { n: [-1,0, 0], v: [[-0.5,-0.5,-0.5,0,1],[-0.5,-0.5,0.5,1,1],[-0.5,0.5,0.5,1,0],[-0.5,0.5,-0.5,0,0]] }
    ];
    const out = [];
    for (const f of faces) {
      const [a, b, c, d] = f.v;
      for (const p of [a, b, c, a, c, d]) {
        out.push(p[0], p[1], p[2], f.n[0], f.n[1], f.n[2], p[3], p[4]);
      }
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

  // Smooth 3D swept cylindrical tube along polyline (for realistic cables, coax & PVC elbows!)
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
        if (Math.hypot(proj[0], proj[1], proj[2]) > 0.001) {
          N = norm3(proj);
        }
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

  // Smooth Catmull-Rom / quadratic subdivision helper for silky curved cables & pipes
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

  // Forward reference for dynamic screen texture refresh on scenario switch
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

  // Live Gateway API Sync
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
        activeScenario = oc === "CHECK_SENSOR" ? "sensor_fault" : oc === "CHECK_EQUIPMENT" ? "sparger_fouling" : "normal";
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
    cam.goalDist = Math.max(1.6, Math.min(24.0, cam.goalDist * (1 + e.deltaY * 0.001)));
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
      cam.goalDist = Math.max(1.6, Math.min(24.0, cam.goalDist * (lastPinchDist / (d || 1))));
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

  // --- WebGL2 Initialization (Textured 3-Point Metallic Studio Shader) ---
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
  const vsSrc = isGL2 ? `#version 300 es
    layout(location=0) in vec3 aPos;
    layout(location=1) in vec3 aNorm;
    layout(location=2) in vec2 aUV;
    uniform mat4 uVP;
    uniform mat4 uModel;
    out vec3 vNorm;
    out vec3 vWorld;
    out vec2 vUV;
    void main() {
      vec4 wp = uModel * vec4(aPos, 1.0);
      vWorld = wp.xyz;
      vNorm = mat3(uModel) * aNorm;
      vUV = aUV;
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
    uniform vec4 uColor;
    uniform vec3 uEye;
    uniform float uEmissive;
    uniform float uHighlight;
    uniform float uMetal;
    uniform float uUseTex;
    uniform sampler2D uTex;
    out vec4 fragColor;
    void main() {
      vec4 texel = uUseTex > 0.5 ? texture(uTex, vUV) : vec4(1.0);
      vec3 albedo = uColor.rgb * texel.rgb;
      float alpha = uColor.a * texel.a;

      vec3 N = normalize(vNorm);
      vec3 V = normalize(uEye - vWorld);
      vec3 Lkey = normalize(vec3(0.58, 0.88, 0.65));
      vec3 Lfill = normalize(vec3(-0.72, 0.42, 0.35));
      vec3 Lrim = normalize(vec3(-0.20, 0.55, -0.82));
      float dKey = max(dot(N, Lkey), 0.0);
      float dFill = max(dot(N, Lfill), 0.0) * 0.36;
      float dRim = max(dot(N, Lrim), 0.0) * 0.25;
      float hemi = 0.26 + 0.22 * (N.y * 0.5 + 0.5);

      vec3 Hkey = normalize(Lkey + V);
      vec3 Hfill = normalize(Lfill + V);
      float shininess = mix(24.0, 96.0, uMetal);
      float specStrength = mix(0.20, 0.78, uMetal);
      float spec = pow(max(dot(N, Hkey), 0.0), shininess) * specStrength
                 + pow(max(dot(N, Hfill), 0.0), shininess * 0.7) * specStrength * 0.34;
      vec3 specTint = mix(vec3(1.0), albedo * 1.15 + vec3(0.25), uMetal * 0.65);

      float fres = pow(1.0 - max(dot(N, V), 0.0), 2.8);
      vec3 lit = albedo * (hemi + dKey * 0.74 + dFill)
               + vec3(0.45, 0.85, 0.90) * dRim * (0.32 + uMetal * 0.4)
               + specTint * spec
               + albedo * uEmissive;
      lit += vec3(0.18, 0.82, 0.74) * fres * (0.09 + uMetal * 0.14 + uHighlight * 0.52);
      if (uHighlight > 0.5) lit = mix(lit, vec3(0.25, 0.92, 0.82), 0.12);
      fragColor = vec4(lit, alpha);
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
      vec3 L1 = normalize(vec3(0.55, 0.85, 0.62));
      float d1 = max(dot(N, L1), 0.0);
      float hemi = 0.30 + 0.18 * (N.y * 0.5 + 0.5);
      vec3 H = normalize(L1 + V);
      float spec = pow(max(dot(N, H), 0.0), mix(24.0, 72.0, uMetal)) * mix(0.22, 0.65, uMetal);
      vec3 base = albedo * (hemi + d1 * 0.75) + vec3(spec) + albedo * uEmissive;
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
  const uColor = gl.getUniformLocation(prog, "uColor");
  const uEye = gl.getUniformLocation(prog, "uEye");
  const uEmissive = gl.getUniformLocation(prog, "uEmissive");
  const uHighlight = gl.getUniformLocation(prog, "uHighlight");
  const uMetal = gl.getUniformLocation(prog, "uMetal");
  const uUseTex = gl.getUniformLocation(prog, "uUseTex");
  const uTex = gl.getUniformLocation(prog, "uTex");
  gl.uniform1i(uTex, 0);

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
    return tex;
  }

  function makeCanvasTex(w, h, painter) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    painter(c.getContext("2d"), w, h);
    return uploadCanvasTexture(c);
  }

  // 1. Authentic Raspberry Pi 5 Model B Silkscreen & Copper Traces (1024x680)
  const TEX_RPI5_PCB = makeCanvasTex(1024, 680, (g, w, h) => {
    g.fillStyle = "#146e36";
    g.fillRect(0, 0, w, h);
    // Subtle woven fiberglass PCB texture & copper traces
    g.strokeStyle = "rgba(42, 168, 86, 0.35)";
    g.lineWidth = 3;
    for (let i = 0; i < 42; i++) {
      const y = 30 + i * 15;
      g.beginPath();
      g.moveTo(40, y);
      g.lineTo(360 + (i % 7) * 40, y);
      g.lineTo(420 + (i % 5) * 40, y + ((i % 2) ? 25 : -25));
      g.lineTo(w - 50, y + ((i % 2) ? 25 : -25));
      g.stroke();
    }
    // 4 Corner mounting pads (gold rings)
    for (const [mx, my] of [[68, 68], [w - 68, 68], [68, h - 68], [w - 68, h - 68]]) {
      g.fillStyle = "#e6be4c";
      g.beginPath(); g.arc(mx, my, 24, 0, Math.PI * 2); g.fill();
      g.fillStyle = "#0e3b1f";
      g.beginPath(); g.arc(mx, my, 12, 0, Math.PI * 2); g.fill();
    }
    // J8 40-pin GPIO silkscreen outline
    g.strokeStyle = "#f2faf4";
    g.lineWidth = 3;
    g.strokeRect(110, 26, 650, 74);
    g.fillStyle = "#f2faf4";
    g.font = "700 22px 'JetBrains Mono Variable', monospace";
    g.fillText("J8 · 40-PIN GPIO", 122, 124);
    // White Raspberry Pi 5 Model B silkscreen & stylized berry crest
    g.font = "800 32px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("Raspberry Pi 5", 118, 520);
    g.font = "600 19px 'JetBrains Mono Variable', monospace";
    g.fillText("Model B · BCM2712 · RP1 · © Raspberry Pi 2023", 118, 552);
    // Port silkscreen designators (authentic RPi 5!)
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.fillText("PCIe", 42, 348);
    g.fillText("PWR 5V/5A", 142, 654);
    g.fillText("HDMI0", 336, 654);
    g.fillText("HDMI1", 494, 654);
    g.fillText("CAM/DISP 0 · 1", 632, 560);
    g.fillStyle = "#ffe074";
    g.fillText("FAN (4-PIN PWM)", 620, 146);
    // SMD resistor/cap rows
    g.fillStyle = "#d5b97a";
    for (let i = 0; i < 24; i++) {
      g.fillRect(140 + i * 24, 580, 10, 18);
    }
  });

  // 2. Authentic ESP32-WROOM-32U DevKitC Matte-Black PCB Silkscreen (1024x512)
  const TEX_ESP32_PCB = makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#11161c";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(38, 92, 118, 0.35)";
    g.lineWidth = 3;
    for (let i = 0; i < 19; i++) {
      const x = 60 + i * 48;
      g.beginPath(); g.moveTo(x, 42); g.lineTo(x, 120); g.lineTo(x + 20, 210); g.stroke();
      g.beginPath(); g.moveTo(x, h - 42); g.lineTo(x, h - 120); g.lineTo(x + 20, h - 210); g.stroke();
    }
    const topPins = ["3V3","EN","VP","VN","34","35","32","33","25","26","27","14","12","GND","13","D2","D3","CMD","5V"];
    const botPins = ["GND","23","22","TX","RX","21","19","18","5","17","16","4","0","2","15","D1","D0","CLK","GND"];
    g.fillStyle = "#e8f3f5";
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    for (let i = 0; i < 19; i++) {
      const x = 60 + i * 48;
      g.fillText(topPins[i], x, 86);
      g.fillText(botPins[i], x, h - 72);
    }
    g.textAlign = "left";
    g.fillStyle = "#5eead4";
    g.font = "800 26px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("ESP32-DevKitC V4", 150, 252);
    g.fillStyle = "#b8d0d9";
    g.font = "700 18px 'JetBrains Mono Variable', monospace";
    g.fillText("EN      BOOT", 145, 315);
  });

  // 3. Laser-Etched Metallic ESP32-WROOM-32U RF Shield Can (512x512)
  const TEX_ESP32_SHIELD = makeCanvasTex(512, 512, (g, w, h) => {
    const grad = g.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#d4dce2");
    grad.addColorStop(0.5, "#eef3f6");
    grad.addColorStop(1, "#bac6cf");
    g.fillStyle = grad;
    g.fillRect(0, 0, w, h);
    // Subtle brushed steel horizontal hairlines
    g.strokeStyle = "rgba(40, 56, 68, 0.08)";
    for (let y = 0; y < h; y += 4) {
      g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    }
    g.strokeStyle = "#334155";
    g.lineWidth = 6;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#1e293b";
    g.font = "800 34px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("ESPRESSIF", 44, 108);
    g.font = "800 32px 'JetBrains Mono Variable', monospace";
    g.fillText("ESP32-WROOM", 44, 175);
    g.fillStyle = "#0b5e78";
    g.font = "800 40px 'JetBrains Mono Variable', monospace";
    g.fillText("-32U", 44, 224);
    g.fillStyle = "#334155";
    g.font = "700 22px 'JetBrains Mono Variable', monospace";
    g.fillText("Wi-Fi / BLE 2.4GHz", 44, 286);
    g.fillText("U.FL EXT ANTENNA", 44, 322);
    g.font = "700 24px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("CE   FC   RoHS", 44, 444);
    // Crisp mini QR matrix in bottom right
    g.fillStyle = "#1e293b";
    for (let r = 0; r < 9; r++) {
      for (let c = 0; c < 9; c++) {
        if ((r * 7 + c * 11 + r * c) % 3 !== 0) {
          g.fillRect(344 + c * 12, 344 + r * 12, 10, 10);
        }
      }
    }
  });

  // 4. Authentic Blue GY-291 ADXL345 Breakout Silkscreen (512x384)
  const TEX_ADXL345 = makeCanvasTex(512, 384, (g, w, h) => {
    g.fillStyle = "#1148a8";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(120, 185, 255, 0.32)";
    g.lineWidth = 4;
    for (let i = 0; i < 8; i++) {
      g.beginPath(); g.moveTo(56 + i * 56, h - 24); g.lineTo(56 + i * 56, 220); g.lineTo(256, 180); g.stroke();
    }
    g.fillStyle = "#ffffff";
    g.font = "800 34px 'JetBrains Mono Variable', monospace";
    g.fillText("GY-291", 34, 68);
    g.font = "700 26px 'JetBrains Mono Variable', monospace";
    g.fillText("ADXL345", 336, 68);
    // X / Y / Z axis triad arrows
    g.strokeStyle = "#ffffff";
    g.lineWidth = 4;
    g.beginPath(); g.moveTo(56, 200); g.lineTo(56, 128); g.stroke();
    g.beginPath(); g.moveTo(56, 200); g.lineTo(128, 200); g.stroke();
    g.font = "800 24px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("X", 48, 118);
    g.fillText("Y", 136, 208);
    g.fillText("Z ⊙", 390, 198);
    // Pinout silkscreen
    const pins = ["GND","VCC","CS","INT1","INT2","SDO","SDA","SCL"];
    g.font = "700 20px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    for (let i = 0; i < 8; i++) g.fillText(pins[i], 54 + i * 57, h - 38);
  });

  // 5. Authentic YHDC SCT-013-030 Blue Split-Core CT Label (512x256)
  const TEX_CT_LABEL = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#1055a6";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "#d8ecff";
    g.lineWidth = 6;
    g.strokeRect(18, 18, w - 36, h - 36);
    g.fillStyle = "#ffffff";
    g.font = "800 44px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("YHDC  SCT-013-030", 40, 96);
    g.font = "700 32px 'JetBrains Mono Variable', monospace";
    g.fillText("30A / 1V  ·  INTERNAL BURDEN", 40, 158);
    g.fillStyle = "#93c5fd";
    g.font = "700 24px 'JetBrains Mono Variable', monospace";
    g.fillText("NON-INVASIVE SPLIT-CORE CT", 40, 206);
  });

  // 6. Industrial Pump Motor Stainless Nameplate (512x256)
  const TEX_PUMP_PLATE = makeCanvasTex(512, 256, (g, w, h) => {
    g.fillStyle = "#d6dee3";
    g.fillRect(0, 0, w, h);
    g.fillStyle = "#0b3a54";
    g.fillRect(14, 14, w - 28, 66);
    g.strokeStyle = "#0b3a54";
    g.lineWidth = 6;
    g.strokeRect(14, 14, w - 28, h - 28);
    g.fillStyle = "#ffffff";
    g.font = "800 30px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("PBR AUX CIRCULATION PUMP", 34, 58);
    g.fillStyle = "#092232";
    g.font = "700 24px 'JetBrains Mono Variable', monospace";
    g.fillText("POWER: 0.37 kW   SPEED: 2900 RPM", 32, 128);
    g.fillText("INSUL: CLASS F   ENCL: IP55", 32, 168);
    g.fillStyle = "#0d6b65";
    g.fillText("ALGAOPS READ-ONLY RETROFIT", 32, 212);
  });

  // 7. Industrial ESD Lab Workbench Surface with CAD Grid & Zone Markings (1024x512)
  const TEX_BENCH = makeCanvasTex(1024, 512, (g, w, h) => {
    g.fillStyle = "#111f29";
    g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(45, 212, 191, 0.10)";
    g.lineWidth = 1;
    for (let x = 0; x <= w; x += 32) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    for (let y = 0; y <= h; y += 32) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
    g.strokeStyle = "rgba(45, 212, 191, 0.22)";
    g.lineWidth = 2;
    for (let x = 0; x <= w; x += 128) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke(); }
    g.fillStyle = "rgba(180, 224, 232, 0.62)";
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
    g.strokeStyle = st.bar;
    g.lineWidth = 10;
    g.strokeRect(10, 10, w - 20, h - 20);
    g.fillStyle = "#ffffff";
    g.font = "800 58px 'JetBrains Mono Variable', monospace";
    g.fillText(st.num, 36, 68);
    g.font = "800 44px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText(st.title, 36, 210);
    g.fillStyle = "#bae6fd";
    g.font = "700 28px 'JetBrains Mono Variable', monospace";
    g.fillText(st.sub, 36, 276);
    // Decorative mini telemetry bars
    g.fillStyle = st.bar;
    for (let i = 0; i < 6; i++) {
      const bh = 45 + ((i * 37 + Number(st.num) * 23) % 90);
      g.fillRect(42 + i * 72, h - 42 - bh, 48, bh);
    }
  }));

  // 9. Diagonal Striped Trust Gate Barrier Textures (OPEN Teal/White vs LOCKED Amber/Black)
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

  // 10 & 11. Dynamic Live Operator Monitor Texture & PBR PLC HMI Texture!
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
    // Draw authentic AlgaOps Operator Dashboard onto 3D Monitor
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

    // Status Card on left
    const stCol = sc.cls === "sensor" ? "#d97706" : sc.cls === "equip" ? "#dc2626" : "#059669";
    const stBg  = sc.cls === "sensor" ? "#fef5e6" : sc.cls === "equip" ? "#feecec" : "#e6f7f1";
    g.fillStyle = "#ffffff";
    g.fillRect(32, 104, 460, 464);
    g.strokeStyle = stCol;
    g.lineWidth = 4;
    g.strokeRect(32, 104, 460, 464);
    g.fillStyle = stBg;
    g.fillRect(34, 106, 456, 76);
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
    // Trust radial gauge ring
    g.beginPath(); g.arc(410, 480, 54, 0, Math.PI * 2);
    g.strokeStyle = "#cde2e2"; g.lineWidth = 12; g.stroke();
    g.beginPath(); g.arc(410, 480, 54, -Math.PI * 0.5, -Math.PI * 0.5 + (sc.trustScore / 100) * Math.PI * 2);
    g.strokeStyle = stCol; g.lineWidth = 12; g.stroke();
    g.fillStyle = "#092232";
    g.font = "800 28px 'JetBrains Mono Variable', monospace";
    g.textAlign = "center";
    g.fillText(String(sc.trustScore), 410, 490);
    g.textAlign = "left";

    // Trend Waveform Card on right
    g.fillStyle = "#ffffff";
    g.fillRect(520, 104, 472, 464);
    g.strokeStyle = "#c4dede";
    g.lineWidth = 3;
    g.strokeRect(520, 104, 472, 464);
    g.fillStyle = "#083a54";
    g.font = "800 26px 'Plus Jakarta Sans Variable', sans-serif";
    g.fillText("Vibration & Current Trend", 548, 152);
    // Grid lines
    g.strokeStyle = "#d9ecec";
    g.lineWidth = 2;
    for (let gy = 200; gy <= 480; gy += 70) {
      g.beginPath(); g.moveTo(548, gy); g.lineTo(964, gy); g.stroke();
    }
    // Live-like curve matching scenario
    g.strokeStyle = stCol;
    g.lineWidth = 6;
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

    // Draw Industrial PBR Smart Monitoring / PLC HMI Panel
    const p = plcCtx;
    p.fillStyle = "#082534";
    p.fillRect(0, 0, 512, 384);
    p.fillStyle = "#0d9488";
    p.fillRect(0, 0, 512, 58);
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
    p.fillStyle = "#0369a1";
    p.fillRect(24, 296, 464, 58);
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

  // Core primitives + Batched Pin Arrays + Smooth Curved 3D Tubes!
  const MESH_BOX = makeMesh(buildUnitBox());
  const MESH_CYL = makeMesh(buildUnitCylinder(28));
  const MESH_SPHERE = makeMesh(buildUnitSphere(8, 12));
  const MESH_TORUS = makeMesh(buildUnitTorus(28, 12, 0.5, 0.046));
  const MESH_CT = makeMesh(buildUnitTorus(28, 12, 0.25, 0.068));

  const MESH_GPIO40 = makeMesh(buildPinStrip(2, 20, 0.060, 0.060, 0.018, 0.13, 0.018));
  const MESH_ESP38 = makeMesh(buildPinStrip(2, 19, 0.056, 0.460, 0.018, 0.065, 0.018));
  const MESH_ADXL8 = makeMesh(buildPinStrip(1, 8, 0.040, 0.0, 0.018, 0.045, 0.018));
  const MESH_FINS9 = makeMesh(buildPinStrip(1, 9, 0.058, 0.0, 0.024, 0.14, 0.66));

  // REALISTIC DRAPED CURVED CABLES (replacing floating rectangular sticks!)
  const MESH_CABLE_I2C = makeMesh(buildTubePath(smoothCurve([
    [-5.28, 1.48, 0.50], [-4.95, 1.15, 0.78], [-4.50, 0.20, 1.02], [-3.30, 0.18, 1.08], [-2.55, 0.22, 1.05], [-2.46, 0.24, 0.90]
  ], 5), 0.026, 8));
  const MESH_CABLE_OW = makeMesh(buildTubePath(smoothCurve([
    [-5.12, 0.92, 0.87], [-4.72, 0.44, 1.12], [-4.10, 0.18, 1.24], [-2.95, 0.18, 1.22], [-2.18, 0.22, 1.14], [-2.10, 0.24, 0.90]
  ], 5), 0.026, 8));
  const MESH_CABLE_CT = makeMesh(buildTubePath(smoothCurve([
    [-6.54, 1.24, 0.35], [-6.45, 0.30, 0.96], [-5.60, 0.18, 1.40], [-3.70, 0.18, 1.44], [-2.10, 0.18, 1.38], [-1.74, 0.24, 0.90]
  ], 5), 0.026, 8));
  // Smooth Curved Coax Pigtail (ESP32-32U U.FL -> Brass SMA Bulkhead)
  const MESH_COAX_SMA = makeMesh(buildTubePath(smoothCurve([
    [-1.53, 0.50, 0.12], [-1.44, 0.53, 0.12], [-1.37, 0.44, 0.12], [-1.31, 0.36, 0.12]
  ], 5), 0.016, 8));
  // Smooth Curved 4-Pin Black PWM Fan Lead (RPi5 Active Cooler -> FAN header)
  const MESH_RPI_FAN_WIRE = makeMesh(buildTubePath(smoothCurve([
    [2.16, 0.47, 0.52], [2.28, 0.44, 0.36], [2.28, 0.38, 0.22]
  ], 4), 0.014, 7));
  // Smooth Curved Blue Read-Only CSV Data Cable (PBR PLC -> RPi 5 Gateway)
  const MESH_CABLE_CSV = makeMesh(buildTubePath(smoothCurve([
    [3.89, 0.22, 1.14], [3.55, 0.10, 1.18], [3.08, 0.10, 1.08], [2.82, 0.44, 0.92]
  ], 5), 0.028, 8));
  // Smooth Curved Swept 90-Degree PVC Suction & Discharge Pipes!
  const MESH_PIPE_SUCTION = makeMesh(buildTubePath(smoothCurve([
    [-4.55, 0.92, 0.35], [-3.98, 0.92, 0.35], [-3.78, 0.92, 0.15], [-3.78, 0.92, -0.88]
  ], 5), 0.115, 14));
  const MESH_PIPE_DISCHARGE = makeMesh(buildTubePath(smoothCurve([
    [-4.68, 1.32, 0.35], [-4.68, 2.08, 0.35], [-4.68, 2.28, 0.12], [-4.68, 2.28, -0.95]
  ], 5), 0.105, 14));

  const BUBBLES = [];
  for (let col = 0; col < 6; col++) {
    for (let b = 0; b < 5; b++) {
      BUBBLES.push({
        col,
        phase: (col * 0.17 + b * 0.20) % 1.0,
        ox: Math.sin(col * 3.1 + b * 2.1) * 0.085,
        oz: Math.cos(col * 2.3 + b * 2.7) * 0.085,
        size: 0.042 + (b % 3) * 0.015
      });
    }
  }

  function bindMesh(mesh) {
    gl.bindBuffer(gl.ARRAY_BUFFER, mesh.buf);
    gl.enableVertexAttribArray(0);
    gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 32, 0);
    gl.enableVertexAttribArray(1);
    gl.vertexAttribPointer(1, 3, gl.FLOAT, false, 32, 12);
    gl.enableVertexAttribArray(2);
    gl.vertexAttribPointer(2, 2, gl.FLOAT, false, 32, 24);
  }

  let boundMesh = null;
  let boundTex = null;
  function draw(mesh, model, rgba, partId, emissive, metal, tex) {
    if (boundMesh !== mesh) {
      bindMesh(mesh);
      boundMesh = mesh;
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
    gl.uniformMatrix4fv(uModel, false, model);
    gl.uniform4fv(uColor, rgba);
    gl.uniform1f(uEmissive, emissive || 0.0);
    gl.uniform1f(uHighlight, partId && partId === selectedPartId ? 1.0 : 0.0);
    gl.uniform1f(uMetal, metal || 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
  }

  const WHITE = [1, 1, 1, 1];
  const MAT = {
    pcbGreen: [0.09, 0.44, 0.22, 1],
    icBlack: [0.07, 0.08, 0.10, 1],
    silver: [0.80, 0.85, 0.89, 1],
    steel: [0.68, 0.74, 0.79, 1],
    aluminum: [0.74, 0.79, 0.83, 1],
    gold: [0.92, 0.74, 0.26, 1],
    copper: [0.84, 0.50, 0.26, 1],
    usbBlue: [0.06, 0.46, 0.88, 1],
    ctBlue: [0.08, 0.42, 0.76, 1],
    splitterOrange: [0.92, 0.48, 0.12, 1],
    rubber: [0.10, 0.12, 0.14, 1],
    gasketTeal: [0.08, 0.62, 0.58, 1]
  };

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

    gl.viewport(0, 0, cw, ch);
    gl.clearColor(0.025, 0.082, 0.118, 1.0);
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.depthMask(true);
    gl.disable(gl.BLEND);

    const eye = [
      cam.target[0] + cam.dist * Math.cos(cam.pitch) * Math.sin(cam.yaw),
      cam.target[1] + cam.dist * Math.sin(cam.pitch),
      cam.target[2] + cam.dist * Math.cos(cam.pitch) * Math.cos(cam.yaw)
    ];
    const proj = mat4Perspective(42 * Math.PI / 180, cw / ch, 0.12, 85.0);
    const view = mat4LookAt(eye, cam.target, [0, 1, 0]);
    const vp = mat4Mul(proj, view);
    lastVP = vp;

    gl.useProgram(prog);
    gl.uniformMatrix4fv(uVP, false, vp);
    gl.uniform3fv(uEye, eye);

    const ex = explodeAmount;
    const xray = chkXray.checked;
    const jx = Math.sin(t * 47.0) * sc.pumpShake;
    const jy = Math.cos(t * 53.0) * sc.pumpShake;

    // =================== TEXTURED ESD LAB WORKBENCH & ZONE MATS ===================
    draw(MESH_BOX, mat4TRS(0.2, -0.20, 0.0, 0, 0, 0, 16.6, 0.30, 5.6), WHITE, null, 0.04, 0.15, TEX_BENCH);
    draw(MESH_BOX, mat4TRS(0.2, -0.05, 2.79, 0, 0, 0, 16.6, 0.045, 0.045), [0.06, 0.62, 0.56, 1], null, 0.22, 0.4);
    draw(MESH_BOX, mat4TRS(-5.3, -0.02, -0.1, 0, 0, 0, 4.2, 0.05, 4.2), [0.08, 0.24, 0.36, 1], null, 0, 0.12);
    draw(MESH_BOX, mat4TRS(-2.1, -0.02, -0.1, 0, 0, 0, 1.95, 0.05, 4.2), [0.06, 0.32, 0.31, 1], null, 0, 0.12);
    draw(MESH_BOX, mat4TRS(1.85, -0.02, -0.1, 0, 0, 0, 3.65, 0.05, 4.2), [0.07, 0.20, 0.35, 1], null, 0, 0.12);
    draw(MESH_BOX, mat4TRS(5.55, -0.02, -0.1, 0, 0, 0, 3.3, 0.05, 4.2), [0.06, 0.30, 0.21, 1], null, 0, 0.12);

    // =================== ZONA 1: REALISTIC INDUSTRIAL PUMP, PIPING & 3 SENSORS ===================
    draw(MESH_BOX, mat4TRS(-5.3, 0.07, 0.05, 0, 0, 0, 3.6, 0.12, 3.5), [0.06, 0.08, 0.10, 1], "pump_motor", 0, 0.2);
    draw(MESH_BOX, mat4TRS(-5.60 + jx, 0.30 + jy, 0.35, 0, 0, 0, 1.42, 0.32, 0.90), [0.11, 0.16, 0.19, 1], "pump_motor", 0, 0.4);
    for (const bx of [-6.22, -4.98]) {
      for (const bz of [-0.02, 0.72]) {
        draw(MESH_CYL, mat4TRS(bx + jx, 0.17 + jy, bz, 0, 0, 0, 0.09, 0.07, 0.09), MAT.steel, "pump_motor", 0, 0.88);
      }
    }

    // Cast Industrial Motor Body + Cooling Fins + Riveted Stainless Nameplate!
    const heatR = 0.06 + sc.motorHeat * 0.52;
    const heatG = 0.36 - sc.motorHeat * 0.16;
    const heatB = 0.42 - sc.motorHeat * 0.24;
    draw(MESH_CYL, mat4TRS(-5.65 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.94, 1.48, 0.94),
         [heatR, heatG, heatB, 1], "pump_motor", sc.motorHeat * 0.32, 0.52);
    for (let r = -4; r <= 4; r++) {
      draw(MESH_CYL, mat4TRS(-5.65 + r * 0.15 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 1.04, 0.045, 1.04),
           [heatR * 0.85, heatG * 0.85, heatB * 0.85, 1], "pump_motor", 0, 0.58);
    }
    // Riveted brushed stainless motor nameplate on top-front curve
    draw(MESH_BOX, mat4TRS(-5.88 + jx, 1.24 + jy, 0.76, -0.62, 0, 0, 0.46, 0.22, 0.02), WHITE, "pump_motor", 0.05, 0.65, TEX_PUMP_PLATE);
    draw(MESH_CYL, mat4TRS(-6.45 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.88, 0.16, 0.88), MAT.aluminum, "pump_motor", 0, 0.88);
    draw(MESH_CYL, mat4TRS(-4.92 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 1.02, 0.10, 1.02), MAT.steel, "pump_motor", 0, 0.84);
    draw(MESH_BOX, mat4TRS(-5.90 + jx, 1.48 + jy, 0.35, 0, 0, 0, 0.48, 0.24, 0.46), [0.09, 0.12, 0.14, 1], "pump_motor", 0, 0.38);

    // Stainless Pump Shaft & Rotating 6-Blade Copper Impeller + 6 Flange Bolts
    const impX = -4.68 + jx + ex * 0.35;
    draw(MESH_CYL, mat4TRS(-4.84 + jx, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.12, 0.45, 0.12), MAT.silver, "pump_motor", 0, 0.95);
    draw(MESH_CYL, mat4TRS(impX, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.28, 0.28, 0.28), MAT.copper, "pump_motor", 0.08, 0.9);
    for (let b = 0; b < 6; b++) {
      const ang = impellerAngle + (b / 6) * Math.PI * 2;
      const by = 0.92 + Math.cos(ang) * 0.24 + jy;
      const bz = 0.35 + Math.sin(ang) * 0.24;
      draw(MESH_BOX, mat4TRS(impX, by, bz, ang, 0, 0, 0.22, 0.34, 0.05), [0.90, 0.58, 0.30, 1], "pump_motor", 0.08, 0.9);
    }
    for (let b = 0; b < 6; b++) {
      const ang = (b / 6) * Math.PI * 2;
      draw(MESH_CYL, mat4TRS(-4.48 + jx + ex * 0.65, 0.92 + Math.cos(ang) * 0.44 + jy, 0.35 + Math.sin(ang) * 0.44, 0, 0, Math.PI * 0.5, 0.06, 0.06, 0.06), MAT.silver, "pump_motor", 0, 0.92);
    }

    // Smooth Swept-Bend Industrial PVC Suction & Discharge Pipes + Pressure Gauge Dial
    const pvc = [0.80, 0.86, 0.89, 1];
    draw(MESH_PIPE_SUCTION, mat4Identity(), pvc, "pump_motor", 0, 0.22);
    draw(MESH_PIPE_DISCHARGE, mat4Identity(), pvc, "pump_motor", 0, 0.22);
    // Inline Pressure Gauge on discharge riser
    draw(MESH_CYL, mat4TRS(-4.68, 1.72, 0.50, Math.PI * 0.5, 0, 0, 0.24, 0.08, 0.24), MAT.silver, "pump_motor", 0, 0.92);
    draw(MESH_CYL, mat4TRS(-4.68, 1.72, 0.545, Math.PI * 0.5, 0, 0, 0.20, 0.02, 0.20), [0.96, 0.98, 1.0, 1], "pump_motor", 0.15, 0.1);

    // ---- 1A. Textured GY-291 ADXL345 Breakout + Draped Curved I2C Cable ----
    const adxlY = 1.46 + jy + ex * 1.1;
    const sensorBlink = sc.sensorAlert && (Math.sin(t * 10.0) > 0) ? 0.75 : 0.05;
    draw(MESH_BOX, mat4TRS(-5.28 + jx, adxlY - 0.04, 0.35, 0, 0, 0, 0.42, 0.05, 0.34), MAT.aluminum, "adxl345", 0, 0.88);
    draw(MESH_BOX, mat4TRS(-5.28 + jx, adxlY + 0.01, 0.35, 0, 0, 0, 0.40, 0.04, 0.30),
         sc.sensorAlert ? [1.0, 0.65, 0.20, 1] : WHITE, "adxl345", sensorBlink, 0.2, TEX_ADXL345);
    for (const sx of [-0.15, 0.15]) {
      draw(MESH_CYL, mat4TRS(-5.28 + sx + jx, adxlY + 0.036, 0.24, 0, 0, 0, 0.052, 0.024, 0.052), MAT.gold, "adxl345", 0, 0.92);
      draw(MESH_CYL, mat4TRS(-5.28 + sx + jx, adxlY + 0.052, 0.24, 0, 0, 0, 0.034, 0.020, 0.034), MAT.silver, "adxl345", 0, 0.95);
    }
    draw(MESH_BOX, mat4TRS(-5.28 + jx, adxlY + 0.048, 0.35, 0, 0, 0, 0.11, 0.038, 0.11), MAT.icBlack, "adxl345", 0, 0.2);
    draw(MESH_SPHERE, mat4TRS(-5.31 + jx, adxlY + 0.068, 0.32, 0, 0, 0, 0.022, 0.012, 0.022), WHITE, "adxl345", 0.35, 0);
    draw(MESH_ADXL8, mat4TRS(-5.28 + jx, adxlY + 0.035, 0.47, 0, 0, 0, 1, 1, 1), MAT.gold, "adxl345", 0, 0.95);
    draw(MESH_CABLE_I2C, mat4Identity(), [0.92, 0.50, 0.14, 1], "adxl345", 0, 0.18);

    // ---- 1B. SUS304 DS18B20 Stainless Probe + Pipe Clip + Draped 1-Wire Cable ----
    const dsZ = 0.87 + ex * 0.9;
    const dsY = 0.92 + jy + ex * 0.3;
    draw(MESH_BOX, mat4TRS(-5.45 + jx, dsY, dsZ - 0.055, 0, 0, 0, 0.40, 0.12, 0.025), [0.68, 0.72, 0.75, 1], "ds18b20", 0, 0.2);
    draw(MESH_CYL, mat4TRS(-5.45 + jx, dsY, dsZ, 0, 0, Math.PI * 0.5, 0.115, 0.46, 0.115), MAT.silver, "ds18b20", 0, 0.96);
    draw(MESH_SPHERE, mat4TRS(-5.68 + jx, dsY, dsZ, 0, 0, 0, 0.115, 0.115, 0.115), MAT.silver, "ds18b20", 0, 0.96);
    draw(MESH_CYL, mat4TRS(-5.18 + jx, dsY, dsZ, 0, 0, Math.PI * 0.5, 0.125, 0.14, 0.125), MAT.rubber, "ds18b20", 0, 0.15);
    draw(MESH_BOX, mat4TRS(-5.45 + jx, dsY, dsZ + 0.015, 0, 0, 0, 0.12, 0.20, 0.15), MAT.steel, "ds18b20", 0, 0.88);
    draw(MESH_CYL, mat4TRS(-5.45 + jx, dsY + 0.11, dsZ + 0.02, 0, 0, 0, 0.045, 0.06, 0.045), MAT.silver, "ds18b20", 0, 0.95);
    draw(MESH_CABLE_OW, mat4Identity(), [0.88, 0.32, 0.38, 1], "ds18b20", 0, 0.18);

    // ---- 1C. Textured YHDC SCT-013-030 CT + Orange AC Line Splitter + Draped Cable ----
    const ctX = -6.54 - ex * 0.9;
    const ctY = 1.54 + ex * 0.5;
    draw(MESH_BOX, mat4TRS(ctX - 0.34, ctY - 0.18, 0.35, 0, 0, 0, 0.26, 0.52, 0.30), MAT.splitterOrange, "ct_clamp", 0, 0.2);
    draw(MESH_CYL, mat4TRS(ctX, ctY, 0.35, 0, 0, Math.PI * 0.5, 0.085, 0.62, 0.085), MAT.rubber, "ct_clamp", 0, 0.18);
    draw(MESH_CT, mat4TRS(ctX, ctY, 0.35, 0, Math.PI * 0.5, 0, 1.05, 1.05, 1.05), MAT.ctBlue, "ct_clamp", 0.05, 0.28);
    draw(MESH_BOX, mat4TRS(ctX, ctY + 0.28, 0.35, 0, 0, 0, 0.22, 0.12, 0.24), MAT.icBlack, "ct_clamp", 0, 0.25);
    draw(MESH_BOX, mat4TRS(ctX, ctY - 0.28, 0.35, 0, 0, 0, 0.24, 0.16, 0.26), WHITE, "ct_clamp", 0.06, 0.25, TEX_CT_LABEL);
    draw(MESH_CABLE_CT, mat4Identity(), [0.94, 0.78, 0.20, 1], "ct_clamp", 0, 0.18);

    // =================== ZONA 2: TEXTURED ESP32-WROOM-32U + EXTERNAL SMA ANTENNA ===================
    draw(MESH_BOX, mat4TRS(-2.10, 0.24, 0.25, 0, 0, 0, 1.48, 0.36, 1.22), [0.14, 0.19, 0.23, 1], "esp32_node", 0, 0.25);
    for (const exx of [-2.88, -1.32]) {
      for (const ezz of [-0.26, 0.76]) {
        draw(MESH_BOX, mat4TRS(exx, 0.09, ezz, 0, 0, 0, 0.14, 0.07, 0.18), [0.12, 0.17, 0.20, 1], "esp32_node", 0, 0.2);
      }
    }
    draw(MESH_BOX, mat4TRS(-2.10, 0.43, 0.25, 0, 0, 0, 1.44, 0.035, 1.18), MAT.gasketTeal, "esp32_node", 0.08, 0.1);

    // Silkscreened Black ESP32-DevKitC PCB + 38 Individual Gold Pins + Laser-Etched ESP32-WROOM-32U Can
    const pcbY = 0.45 + ex * 0.48;
    draw(MESH_BOX, mat4TRS(-2.12, pcbY, 0.12, 0, 0, 0, 1.16, 0.048, 0.56), WHITE, "esp32_node", 0.05, 0.25, TEX_ESP32_PCB);
    draw(MESH_ESP38, mat4TRS(-2.136, pcbY + 0.045, 0.12, 0, 0, 0, 1, 1, 1), MAT.gold, "esp32_node", 0, 0.92);
    // Laser-etched metallic ESP32-WROOM-32U RF Shield Can + Gold U.FL Jack
    draw(MESH_BOX, mat4TRS(-1.76, pcbY + 0.055, 0.12, 0, 0, 0, 0.38, 0.068, 0.36), WHITE, "esp32_node", 0.05, 0.78, TEX_ESP32_SHIELD);
    draw(MESH_CYL, mat4TRS(-1.53, pcbY + 0.045, 0.12, 0, 0, 0, 0.055, 0.045, 0.055), MAT.gold, "esp32_node", 0.1, 0.95);
    // Curved Black Coax Pigtail -> Brass SMA Bulkhead -> Tall Articulated Black 2.4GHz External SMA Antenna!
    draw(MESH_COAX_SMA, mat4Identity(), MAT.rubber, "esp32_node", 0, 0.18);
    draw(MESH_CYL, mat4TRS(-1.31, 0.36, 0.12, 0, 0, Math.PI * 0.5, 0.11, 0.14, 0.11), MAT.gold, "esp32_node", 0, 0.92);
    draw(MESH_CYL, mat4TRS(-1.22, 0.92, 0.12, 0, 0, 0, 0.085, 1.15, 0.085), MAT.rubber, "esp32_node", 0, 0.28);
    draw(MESH_CYL, mat4TRS(-1.22, 0.44, 0.12, 0, 0, 0, 0.11, 0.12, 0.11), MAT.icBlack, "esp32_node", 0, 0.35);
    draw(MESH_SPHERE, mat4TRS(-1.22, 1.49, 0.12, 0, 0, 0, 0.085, 0.085, 0.085), MAT.rubber, "esp32_node", 0, 0.28);

    // Silver USB Port + EN/BOOT Tactile Micro-Buttons + CP2102 IC + Glowing SMD LEDs
    draw(MESH_BOX, mat4TRS(-2.67, pcbY + 0.045, 0.12, 0, 0, 0, 0.13, 0.055, 0.16), MAT.silver, "esp32_node", 0, 0.95);
    draw(MESH_BOX, mat4TRS(-2.52, pcbY + 0.04, 0.02, 0, 0, 0, 0.06, 0.035, 0.06), MAT.silver, "esp32_node", 0, 0.9);
    draw(MESH_BOX, mat4TRS(-2.52, pcbY + 0.04, 0.22, 0, 0, 0, 0.06, 0.035, 0.06), MAT.silver, "esp32_node", 0, 0.9);
    draw(MESH_BOX, mat4TRS(-2.28, pcbY + 0.038, 0.12, 0, 0, 0, 0.12, 0.03, 0.12), MAT.icBlack, "esp32_node", 0, 0.2);
    draw(MESH_SPHERE, mat4TRS(-2.46, pcbY + 0.052, 0.12, 0, 0, 0, 0.042, 0.035, 0.042), [0.95, 0.22, 0.20, 1], "esp32_node", 0.85, 0);
    const txPulse = 0.55 + 0.45 * Math.sin(t * 7.0);
    draw(MESH_SPHERE, mat4TRS(-2.14, pcbY + 0.052, 0.24, 0, 0, 0, 0.046, 0.038, 0.046),
         sc.sensorAlert ? [0.98, 0.64, 0.12, 1] : [0.12, 0.92, 0.78, 1], "esp32_node", txPulse, 0);

    // Signal Conditioning Board (4.7k DS18B20 Pull-Up + 10k/10k CT Bias + 3.5mm Audio Jack + Blue 10uF Cap)
    draw(MESH_BOX, mat4TRS(-2.12, pcbY, 0.58, 0, 0, 0, 0.86, 0.04, 0.26), MAT.pcbGreen, "esp32_node", 0, 0.2);
    draw(MESH_BOX, mat4TRS(-2.48, pcbY + 0.055, 0.58, 0, 0, 0, 0.16, 0.08, 0.14), MAT.icBlack, "esp32_node", 0, 0.25);
    draw(MESH_CYL, mat4TRS(-2.24, pcbY + 0.042, 0.58, 0, 0, Math.PI * 0.5, 0.045, 0.14, 0.045), [0.86, 0.74, 0.52, 1], "esp32_node", 0, 0.2);
    draw(MESH_CYL, mat4TRS(-2.04, pcbY + 0.042, 0.58, 0, 0, Math.PI * 0.5, 0.045, 0.14, 0.045), [0.86, 0.74, 0.52, 1], "esp32_node", 0, 0.2);
    draw(MESH_CYL, mat4TRS(-1.82, pcbY + 0.09, 0.58, 0, 0, 0, 0.095, 0.14, 0.095), MAT.ctBlue, "esp32_node", 0, 0.45);
    draw(MESH_CYL, mat4TRS(-1.82, pcbY + 0.162, 0.58, 0, 0, 0, 0.090, 0.012, 0.090), MAT.silver, "esp32_node", 0, 0.95);

    for (let g = -1; g <= 1; g++) {
      draw(MESH_CYL, mat4TRS(-2.10 + g * 0.36, 0.24, 0.92, Math.PI * 0.5, 0, 0, 0.14, 0.18, 0.14), MAT.rubber, "esp32_node", 0, 0.2);
      draw(MESH_CYL, mat4TRS(-2.10 + g * 0.36, 0.24, 0.87, Math.PI * 0.5, 0, 0, 0.18, 0.06, 0.18), [0.16, 0.19, 0.22, 1], "esp32_node", 0, 0.3);
    }
    draw(MESH_BOX, mat4TRS(-2.10, 0.24, -0.82, 0, 0, 0, 0.38, 0.28, 0.38), [0.92, 0.94, 0.96, 1], "esp32_node", 0, 0.15);

    // =================== ZONA 3: WI-FI / MQTT RINGS & PACKETS ===================
    for (let ring = 0; ring < 3; ring++) {
      const rx = -0.82 + ring * 0.50;
      const pulse = 0.88 + 0.12 * Math.sin(t * 3.2 - ring * 0.9);
      draw(MESH_TORUS, mat4TRS(rx, 1.32, 0.2, 0, Math.PI * 0.5, 0, pulse, pulse, pulse),
           [0.16, 0.78, 0.86, 1], "mqtt_link", 0.35, 0.3);
    }
    for (let p = 0; p < 3; p++) {
      const progP = ((t * 0.55 + p * 0.333) % 1.0);
      const px = -1.20 + progP * 1.82;
      const py = 1.32 + Math.sin(progP * Math.PI * 2) * 0.14;
      draw(MESH_BOX, mat4TRS(px, py, 0.2, 0, t * 1.2, 0, 0.22, 0.12, 0.15),
           [sc.pktColor[0], sc.pktColor[1], sc.pktColor[2], 1], "mqtt_link", 0.65, 0.2);
    }

    // =================== ZONA 4: TEXTURED RASPBERRY PI 5 + ACTIVE COOLER & LIVE MONITOR ===================
    const piX = 1.85, piY = 0.32, piZ = 0.55;
    for (const sx of [-0.80, 0.80]) {
      for (const sz of [-0.50, 0.50]) {
        draw(MESH_CYL, mat4TRS(piX + sx, piY - 0.14, piZ + sz, 0, 0, 0, 0.08, 0.24, 0.08), MAT.gold, "rpi4_gateway", 0, 0.92);
        draw(MESH_CYL, mat4TRS(piX + sx, piY + 0.045, piZ + sz, 0, 0, 0, 0.085, 0.025, 0.085), MAT.gold, "rpi4_gateway", 0, 0.92);
      }
    }
    // Authentic Textured Raspberry Pi 5 Green PCB with Silkscreen & Copper Traces!
    draw(MESH_BOX, mat4TRS(piX, piY, piZ, 0, 0, 0, 1.84, 0.06, 1.24), WHITE, "rpi4_gateway", 0.05, 0.22, TEX_RPI5_PCB);

    // 40-Pin Gold GPIO Header (Batched HD)
    draw(MESH_BOX, mat4TRS(piX - 0.12, piY + 0.055, piZ - 0.49, 0, 0, 0, 1.22, 0.05, 0.13), MAT.icBlack, "rpi4_gateway", 0, 0.2);
    draw(MESH_GPIO40, mat4TRS(piX - 0.12, piY + 0.125, piZ - 0.49, 0, 0, 0, 1, 1, 1), MAT.gold, "rpi4_gateway", 0.05, 0.96);

    // BCM2712 SoC, LPDDR4X RAM, RP1 I/O Controller
    draw(MESH_BOX, mat4TRS(piX - 0.20, piY + 0.052, piZ + 0.02, 0, 0, 0, 0.36, 0.045, 0.36), MAT.silver, "rpi4_gateway", 0, 0.92);
    draw(MESH_BOX, mat4TRS(piX - 0.20, piY + 0.05, piZ - 0.26, 0, 0, 0, 0.30, 0.04, 0.18), MAT.icBlack, "rpi4_gateway", 0, 0.25);
    draw(MESH_BOX, mat4TRS(piX + 0.26, piY + 0.05, piZ + 0.10, 0, 0, 0, 0.24, 0.04, 0.24), MAT.icBlack, "rpi4_gateway", 0, 0.25);

    // Official Raspberry Pi 5 Active Cooler (Copper base + 9 anodized fins + 3-screw Blower Fan + 2 white push-pins + PWM cable!)
    const coolY = piY + 0.14 + ex * 0.45;
    draw(MESH_BOX, mat4TRS(piX - 0.06, coolY - 0.04, piZ + 0.04, 0, 0, 0, 0.96, 0.035, 0.68), MAT.copper, "rpi4_gateway", 0, 0.92);
    draw(MESH_BOX, mat4TRS(piX - 0.06, coolY + 0.02, piZ + 0.04, 0, 0, 0, 0.98, 0.07, 0.70), MAT.aluminum, "rpi4_gateway", 0, 0.86);
    draw(MESH_FINS9, mat4TRS(piX - 0.268, coolY + 0.11, piZ + 0.04, 0, 0, 0, 1, 1, 1), MAT.silver, "rpi4_gateway", 0, 0.92);
    // 2 White Spring-Loaded Active Cooler Push-Pins (authentic RPi5 detail!)
    draw(MESH_CYL, mat4TRS(piX - 0.54, coolY + 0.07, piZ + 0.36, 0, 0, 0, 0.07, 0.12, 0.07), [0.95, 0.96, 0.98, 1], "rpi4_gateway", 0, 0.15);
    draw(MESH_CYL, mat4TRS(piX + 0.42, coolY + 0.07, piZ - 0.28, 0, 0, 0, 0.07, 0.12, 0.07), [0.95, 0.96, 0.98, 1], "rpi4_gateway", 0, 0.15);
    // Curved 4-pin PWM Fan Wire plugged into FAN header
    draw(MESH_RPI_FAN_WIRE, mat4Identity(), MAT.rubber, "rpi4_gateway", 0, 0.2);

    // Spinning 7-Blade Centrifugal Blower Fan
    const fanX = piX + 0.18, fanZ = piZ + 0.04;
    draw(MESH_CYL, mat4TRS(fanX, coolY + 0.09, fanZ, 0, 0, 0, 0.52, 0.12, 0.52), MAT.icBlack, "rpi4_gateway", 0, 0.35);
    draw(MESH_CYL, mat4TRS(fanX, coolY + 0.155, fanZ, 0, 0, 0, 0.16, 0.03, 0.16), [0.16, 0.20, 0.24, 1], "rpi4_gateway", 0, 0.4);
    for (let fb = 0; fb < 7; fb++) {
      const fa = fanAngle + (fb / 7) * Math.PI * 2;
      draw(MESH_BOX, mat4TRS(fanX + Math.cos(fa) * 0.14, coolY + 0.148, fanZ + Math.sin(fa) * 0.14, 0.22, -fa, 0, 0.17, 0.022, 0.055),
           [0.24, 0.28, 0.32, 1], "rpi4_gateway", 0, 0.35);
    }

    // Authentic RPi 5 Right-Edge Ports: 2x USB 2.0 (Black) + 2x USB 3.0 (Blue) + Gigabit Ethernet RJ45
    draw(MESH_BOX, mat4TRS(piX + 0.82, piY + 0.19, piZ - 0.30, 0, 0, 0, 0.32, 0.32, 0.26), MAT.silver, "rpi4_gateway", 0, 0.94);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.24, piZ - 0.30, 0, 0, 0, 0.03, 0.08, 0.19), MAT.icBlack, "rpi4_gateway", 0, 0.1);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.13, piZ - 0.30, 0, 0, 0, 0.03, 0.08, 0.19), MAT.icBlack, "rpi4_gateway", 0, 0.1);
    draw(MESH_BOX, mat4TRS(piX + 0.82, piY + 0.19, piZ + 0.02, 0, 0, 0, 0.32, 0.32, 0.26), MAT.silver, "rpi4_gateway", 0, 0.94);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.24, piZ + 0.02, 0, 0, 0, 0.035, 0.08, 0.19), MAT.usbBlue, "rpi4_gateway", 0.18, 0.2);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.13, piZ + 0.02, 0, 0, 0, 0.035, 0.08, 0.19), MAT.usbBlue, "rpi4_gateway", 0.18, 0.2);
    draw(MESH_BOX, mat4TRS(piX + 0.80, piY + 0.18, piZ + 0.38, 0, 0, 0, 0.36, 0.30, 0.32), MAT.silver, "rpi4_gateway", 0, 0.94);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.16, piZ + 0.38, 0, 0, 0, 0.03, 0.16, 0.20), MAT.icBlack, "rpi4_gateway", 0, 0.1);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.29, piZ + 0.28, 0, 0, 0, 0.03, 0.035, 0.035), [0.16, 0.95, 0.45, 1], "rpi4_gateway", 0.9, 0);
    draw(MESH_BOX, mat4TRS(piX + 0.97, piY + 0.29, piZ + 0.48, 0, 0, 0, 0.03, 0.035, 0.035), [0.98, 0.68, 0.14, 1], "rpi4_gateway", 0.7, 0);

    // Front-Edge USB-C + 2x Micro-HDMI + Left PCIe FFC + MIPI CSI/DSI + Power Button + ACT LED
    draw(MESH_BOX, mat4TRS(piX - 0.60, piY + 0.06, piZ + 0.59, 0, 0, 0, 0.18, 0.075, 0.12), MAT.silver, "rpi4_gateway", 0, 0.95);
    draw(MESH_BOX, mat4TRS(piX - 0.24, piY + 0.055, piZ + 0.59, 0, 0, 0, 0.14, 0.065, 0.11), MAT.silver, "rpi4_gateway", 0, 0.95);
    draw(MESH_BOX, mat4TRS(piX + 0.04, piY + 0.055, piZ + 0.59, 0, 0, 0, 0.14, 0.065, 0.11), MAT.silver, "rpi4_gateway", 0, 0.95);
    draw(MESH_BOX, mat4TRS(piX - 0.84, piY + 0.06, piZ + 0.06, 0, 0, 0, 0.10, 0.07, 0.34), MAT.icBlack, "rpi4_gateway", 0, 0.2);
    draw(MESH_BOX, mat4TRS(piX + 0.42, piY + 0.06, piZ + 0.44, 0, 0, 0, 0.07, 0.08, 0.28), [0.92, 0.94, 0.95, 1], "rpi4_gateway", 0, 0.15);
    draw(MESH_BOX, mat4TRS(piX + 0.52, piY + 0.06, piZ + 0.44, 0, 0, 0, 0.07, 0.08, 0.28), [0.92, 0.94, 0.95, 1], "rpi4_gateway", 0, 0.15);
    draw(MESH_BOX, mat4TRS(piX - 0.88, piY + 0.05, piZ + 0.44, 0, 0, 0, 0.08, 0.06, 0.09), MAT.icBlack, "rpi4_gateway", 0, 0.3);
    draw(MESH_SPHERE, mat4TRS(piX - 0.82, piY + 0.06, piZ + 0.54, 0, 0, 0, 0.042, 0.035, 0.042), [0.16, 0.96, 0.52, 1], "rpi4_gateway", 0.9, 0);

    // REAL LIVE-TEXTURED OPERATOR DASHBOARD MONITOR BEHIND RPi 5!
    draw(MESH_CYL, mat4TRS(1.95, 0.95, -1.55, 0, 0, 0, 0.18, 1.85, 0.18), [0.14, 0.18, 0.22, 1], "rpi4_gateway", 0, 0.65);
    draw(MESH_BOX, mat4TRS(1.95, 0.05, -1.55, 0, 0, 0, 1.05, 0.06, 0.62), [0.12, 0.16, 0.20, 1], "rpi4_gateway", 0, 0.65);
    draw(MESH_BOX, mat4TRS(1.95, 2.38, -1.50, 0.04, 0, 0, 2.94, 1.72, 0.12), [0.07, 0.10, 0.13, 1], "rpi4_gateway", 0, 0.35);
    draw(MESH_BOX, mat4TRS(1.95, 2.38, -1.43, 0.04, 0, 0, 2.74, 1.54, 0.025), WHITE, "rpi4_gateway", 0.35, 0.08, TEX_MONITOR);

    // THE TRUST GATE BARRIER POST & STRIPED CAUTION BARRIER ARM
    draw(MESH_BOX, mat4TRS(1.15, 0.72, -0.55, 0, 0, 0, 0.22, 1.38, 0.22), [0.14, 0.19, 0.24, 1], "trust_gate", 0, 0.55);
    draw(MESH_SPHERE, mat4TRS(1.15, 1.46, -0.55, 0, 0, 0, 0.16, 0.16, 0.16),
         sc.gateOpen ? [0.12, 0.92, 0.68, 1] : [0.98, 0.62, 0.12, 1], "trust_gate", 0.85, 0.2);
    const armLen = 1.12;
    const armCx = 1.15 + Math.cos(gateAngle) * (armLen * 0.5);
    const armCy = 1.25 + Math.sin(gateAngle) * (armLen * 0.5);
    draw(MESH_BOX, mat4TRS(armCx, armCy, -0.55, 0, 0, gateAngle, armLen, 0.12, 0.12), WHITE, "trust_gate", 0.28, 0.2,
         sc.gateOpen ? TEX_GATE_OPEN : TEX_GATE_LOCKED);

    // 4 REAL LABELED ARCHITECTURAL ASSURANCE STAGE CARDS (no blank squares!)
    for (let s = 0; s < 4; s++) {
      draw(MESH_BOX, mat4TRS(0.75 + s * 0.82, 1.05, -0.82, 0, 0, 0, 0.62, 0.70, 0.07),
           WHITE, s === 0 || s === 1 ? "trust_gate" : "rpi4_gateway", 0.22, 0.18, TEX_STAGES[s]);
    }

    // =================== ZONA 5: REALISTIC INDUSTRIAL PBR PLC HMI & 6-COL PBR ===================
    // Steel Industrial Cabinet + Louver Handle + Live HMI Screen + Draped Read-Only CSV Cable
    draw(MESH_BOX, mat4TRS(4.30, 0.72, 1.15, 0, 0, 0, 0.86, 1.36, 0.60), [0.12, 0.16, 0.20, 1], "pbr_plc", 0, 0.45);
    draw(MESH_BOX, mat4TRS(4.30, 0.94, 1.46, 0, 0, 0, 0.66, 0.50, 0.025), WHITE, "pbr_plc", 0.32, 0.1, TEX_PLC);
    // Cabinet handle & industrial pilot lights
    draw(MESH_BOX, mat4TRS(4.64, 0.52, 1.46, 0, 0, 0, 0.04, 0.22, 0.05), MAT.silver, "pbr_plc", 0, 0.92);
    draw(MESH_SPHERE, mat4TRS(4.08, 0.52, 1.46, 0, 0, 0, 0.06, 0.06, 0.06), [0.16, 0.95, 0.52, 1], "pbr_plc", 0.85, 0);
    draw(MESH_SPHERE, mat4TRS(4.24, 0.52, 1.46, 0, 0, 0, 0.06, 0.06, 0.06), [0.14, 0.72, 0.96, 1], "pbr_plc", 0.75, 0);
    draw(MESH_CABLE_CSV, mat4Identity(), [0.18, 0.68, 0.92, 1], "pbr_plc", 0.18, 0.2);

    // Structural 316L Stainless & Steel PBR Rack Frame + Top LED Grow Bar + Sanitary Tri-Clamp Collars
    draw(MESH_BOX, mat4TRS(5.60, 0.14, -0.35, 0, 0, 0, 2.78, 0.14, 1.08), [0.10, 0.13, 0.16, 1], "pbr_columns", 0, 0.58);
    draw(MESH_BOX, mat4TRS(5.60, 3.68, -0.35, 0, 0, 0, 2.78, 0.12, 1.08), [0.10, 0.13, 0.16, 1], "pbr_columns", 0, 0.58);
    draw(MESH_BOX, mat4TRS(5.60, 3.60, -0.35, 0, 0, 0, 2.45, 0.04, 0.18), [0.88, 0.99, 0.96, 1], "pbr_columns", 0.88, 0.1);
    draw(MESH_CYL, mat4TRS(4.28, 1.91, -0.35, 0, 0, 0, 0.10, 3.55, 0.10), MAT.steel, "pbr_columns", 0, 0.82);
    draw(MESH_CYL, mat4TRS(6.92, 1.91, -0.35, 0, 0, 0, 0.10, 3.55, 0.10), MAT.steel, "pbr_columns", 0, 0.82);
    draw(MESH_CYL, mat4TRS(5.60, 3.48, -0.35, 0, 0, Math.PI * 0.5, 0.16, 2.55, 0.16), MAT.silver, "pbr_columns", 0, 0.92);
    draw(MESH_CYL, mat4TRS(5.60, 0.30, -0.35, 0, 0, Math.PI * 0.5, 0.16, 2.55, 0.16), MAT.steel, "pbr_columns", 0, 0.88);
    for (let col = 0; col < 6; col++) {
      const cx = 4.55 + col * 0.42;
      draw(MESH_CYL, mat4TRS(cx, 0.38, -0.35, 0, 0, 0, 0.38, 0.10, 0.38), MAT.silver, "pbr_columns", 0, 0.92);
      draw(MESH_CYL, mat4TRS(cx, 3.42, -0.35, 0, 0, 0, 0.38, 0.10, 0.38), MAT.silver, "pbr_columns", 0, 0.92);
    }

    for (const b of BUBBLES) {
      const cx = 4.55 + b.col * 0.42 + b.ox;
      const progB = (b.phase + t * 0.24 * sc.bubbleSpeed) % 1.0;
      const by = 0.44 + progB * 2.90;
      const bz = -0.35 + b.oz;
      draw(MESH_SPHERE, mat4TRS(cx, by, bz, 0, 0, 0, b.size, b.size, b.size), [0.88, 1.0, 0.94, 1], "pbr_columns", 0.75, 0.1);
    }

    // =================== TRANSLUCENT PASS (GLASS, WATER, CUTAWAY LIDS) ===================
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
    gl.depthMask(false);

    draw(MESH_BOX, mat4TRS(-4.35, 1.15, -1.05, 0, 0, 0, 1.32, 1.35, 1.22), [0.22, 0.72, 0.88, 0.34], "pump_motor", 0.08, 0.2);
    draw(MESH_BOX, mat4TRS(-4.35, 1.30, -1.05, 0, 0, 0, 1.40, 1.72, 1.30), [0.75, 0.90, 0.96, 0.18], "pump_motor", 0, 0.65);

    const volAlpha = xray ? 0.24 : 0.76;
    draw(MESH_CYL, mat4TRS(-4.68 + jx + ex * 0.65, 0.92 + jy, 0.35, 0, 0, Math.PI * 0.5, 0.98, 0.44, 0.98),
         [0.72, 0.86, 0.90, volAlpha], "pump_motor", 0.05, 0.65);

    const lidY = 0.56 + ex * 1.10;
    const lidAlpha = xray ? 0.18 : 0.58;
    draw(MESH_BOX, mat4TRS(-2.10, lidY, 0.25, 0, 0, 0, 1.48, 0.07, 1.22),
         [0.68, 0.90, 0.94, lidAlpha], "esp32_node", 0.06, 0.68);
    for (const sx of [-2.76, -1.44]) {
      for (const sz of [-0.28, 0.78]) {
        draw(MESH_CYL, mat4TRS(sx, lidY + 0.045, sz, 0, 0, 0, 0.06, 0.04, 0.06), MAT.silver, "esp32_node", 0, 0.95);
      }
    }

    const algaeAlpha = activeScenario === "sparger_fouling" ? 0.62 : 0.46;
    for (let col = 0; col < 6; col++) {
      const cx = 4.55 + col * 0.42;
      draw(MESH_CYL, mat4TRS(cx, 1.90, -0.35, 0, 0, 0, 0.34, 3.04, 0.34),
           [0.14, 0.78, 0.48, algaeAlpha], "pbr_columns", 0.22, 0.38);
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
