"""Offline Vibration Dataset Replay & ADXL345 Downsampling Benchmark Harness.

Feeds public rotating-machinery waveforms (MaFaulDa CSV / CWRU / Paderborn) OR
built-in synthetic waveforms (--synthetic-demo) through:
  1. Anti-alias resampling to 800 Hz + ADXL345 13-bit quantization (0.0039 g/LSB)
  2. Authoritative C11 `features_spectral_summary()` (1024-sample Hann FFT)
  3. Authoritative C11 `algaops_engine_process()` (TrustGuard + Fault-Signature engine)

Produces a JSON + Markdown confusion matrix report. Explicitly discloses Evidence
Tier E3 (offline host replay — NOT physical ESP32/pump hardware validation) and
the physical 800 Hz ADXL345 bandwidth cap on early bearing defect diagnosis.
"""

from __future__ import annotations

import argparse
import csv
import ctypes
import json
import math
import random
import sys
from collections import Counter, defaultdict
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
if str(ROOT / "gateway") not in sys.path:
    sys.path.insert(0, str(ROOT / "gateway"))
if str(ROOT / "tools") not in sys.path:
    sys.path.insert(0, str(ROOT / "tools"))

from algaops_gateway.core.engine import NodeEngine, load_policy
from algaops_gateway.core.libalgaops import (
    HAS_AXES,
    HAS_CURRENT,
    HAS_P2P,
    HAS_RECEIVED,
    HAS_SAMPLE_COUNTS,
    HAS_SELF_TEST,
    HAS_SPECTRAL,
    HAS_TIME_SYNC,
    HAS_TIMING,
    AlgaSpecBaseline,
    AlgaSpecBaselineBuilder,
    AlgaSpectral,
    AlgaSpectralConfig,
    AlgaWindow,
    CoreLibrary,
    FAULT_CODES,
    OUTCOMES,
    load_library,
)
from algaops_gateway.diagnostics.baseline_manager import BaselineCapture
from synth_waveform import ADXL345_G_PER_LSB, generate_waveform_g

POLICY_PATH = ROOT / "gateway" / "config" / "policy.default.toml"
TARGET_FS = 800.0
WIN_N = 1024


def resample_and_quantize_adxl345(
    signal: list[float],
    src_fs: float,
    target_fs: float = TARGET_FS,
    noise_g_rms: float = 0.004,
    seed: int = 7,
) -> list[float]:
    """Anti-alias boxcar/decimation resample to target_fs + ADXL345 0.0039 g/LSB quantization."""
    rng = random.Random(seed)
    n_src = len(signal)
    if n_src == 0:
        return []
    ratio = src_fs / target_fs
    n_out = max(1, int(math.floor(n_src / ratio)))
    out = [0.0] * n_out
    if abs(ratio - 1.0) < 1e-6:
        for i in range(n_out):
            v = signal[i] + rng.gauss(0.0, noise_g_rms)
            out[i] = round(v / ADXL345_G_PER_LSB) * ADXL345_G_PER_LSB
        return out

    half = max(1, int(math.floor(ratio / 2.0)))
    for k in range(n_out):
        center = k * ratio
        lo = max(0, int(math.floor(center - half)))
        hi = min(n_src, int(math.ceil(center + half)) + 1)
        avg = sum(signal[lo:hi]) / max(1, hi - lo)
        v = avg + rng.gauss(0.0, noise_g_rms)
        out[k] = round(v / ADXL345_G_PER_LSB) * ADXL345_G_PER_LSB
    return out


def compute_c11_window(
    lib: CoreLibrary,
    ax: list[float],
    ay: list[float],
    az: list[float],
    *,
    seq: int,
    t_end_ms: int,
    temp_c: float,
    current_a: float,
    axial_axis: int = 0,
    impeller_blades: int = 6,
) -> AlgaWindow:
    n = len(ax)
    interleaved = (ctypes.c_int16 * (3 * n))()
    for i in range(n):
        interleaved[3 * i] = max(-32768, min(32767, int(round(ax[i] / ADXL345_G_PER_LSB))))
        interleaved[3 * i + 1] = max(-32768, min(32767, int(round(ay[i] / ADXL345_G_PER_LSB))))
        interleaved[3 * i + 2] = max(-32768, min(32767, int(round(az[i] / ADXL345_G_PER_LSB))))
    work = (ctypes.c_float * (2 * n))()

    scfg = AlgaSpectralConfig()
    scfg.enabled = 1
    scfg.f1_min_hz = 20.0
    scfg.f1_max_hz = 60.0
    scfg.f1_min_snr = 4.0
    scfg.harm_halfwidth_bins = 2
    scfg.line_hz = 50.0
    scfg.hf_lo_hz = 200.0
    scfg.axial_axis = axial_axis
    scfg.impeller_blades = impeller_blades

    spec = AlgaSpectral()
    rc = lib.raw.features_spectral_summary(
        interleaved, n, ctypes.c_double(ADXL345_G_PER_LSB), ctypes.c_double(TARGET_FS),
        ctypes.byref(scfg), work, ctypes.byref(spec),
    )
    if rc != 0:
        raise RuntimeError(f"features_spectral_summary returned {rc}")

    def _ac_rms_p2p(vals: list[float]) -> tuple[float, float]:
        mean = sum(vals) / len(vals)
        centered = [v - mean for v in vals]
        rms = math.sqrt(sum(v * v for v in centered) / len(centered))
        p2p = max(centered) - min(centered)
        return rms, p2p

    rx, px = _ac_rms_p2p(ax)
    ry, py = _ac_rms_p2p(ay)
    rz, pz = _ac_rms_p2p(az)
    vrms = math.sqrt(rx * rx + ry * ry + rz * rz)

    w = AlgaWindow()
    w.sequence_id = seq
    w.boot_id = 1
    w.t_start_ms = t_end_ms - 1280
    w.timestamp_ms = t_end_ms
    w.received_ms = t_end_ms + 30
    w.window_ms = 1280
    w.sample_rate_hz = TARGET_FS
    w.samples_expected = n
    w.samples_valid = n
    w.time_synced = 1
    w.self_test = 1  # PASS
    w.vibration_rms_g = vrms
    w.vib_rms_axis_g[0], w.vib_rms_axis_g[1], w.vib_rms_axis_g[2] = rx, ry, rz
    w.vib_p2p_axis_g[0], w.vib_p2p_axis_g[1], w.vib_p2p_axis_g[2] = px, py, pz
    w.temperature_c = temp_c
    w.current_a = current_a
    w.spec = spec
    w.presence = (
        HAS_TIMING | HAS_RECEIVED | HAS_SAMPLE_COUNTS | HAS_AXES | HAS_P2P
        | HAS_CURRENT | HAS_SELF_TEST | HAS_TIME_SYNC | HAS_SPECTRAL
    )
    return w


def run_synthetic_demo(lib: CoreLibrary, windows_per_class: int = 8) -> dict[str, Any]:
    policy = load_policy(lib, POLICY_PATH)
    eng = NodeEngine(lib, policy, "dataset-replay-01")
    cap = BaselineCapture(lib, 0x0F)
    cap.start("dataset-replay-01", "STEADY", 35, 0)
    t0 = 1_793_000_000_000
    seq = 1

    # 1) Warm up STEADY + capture 35 normal windows for baseline + spec baseline
    for i in range(60):
        ax, ay, az = generate_waveform_g("normal", rpm=2900.0, seed=100 + i)
        qax = resample_and_quantize_adxl345(ax, TARGET_FS, seed=200 + i)
        qay = resample_and_quantize_adxl345(ay, TARGET_FS, seed=300 + i)
        qaz = resample_and_quantize_adxl345(az, TARGET_FS, seed=400 + i)
        w = compute_c11_window(
            lib, qax, qay, qaz, seq=seq, t_end_ms=t0 + seq * 1280,
            temp_c=31.0 + ((i % 3) - 1) * 0.0625,
            current_a=1.80 + ((i % 3) - 1) * 0.015,
        )
        d = eng.process(w)
        done = cap.offer("dataset-replay-01", w, d)
        seq += 1
        if done is not None:
            bl = cap.finish(done, 30)
            sbl = cap.finish_spec(done, 30)
            eng.set_baseline(bl)
            if sbl is not None:
                eng.set_spec_baseline(sbl)
            break

    # 2) Replay each fault class through real C11 FFT + Fault-Signature Engine
    classes = [
        ("unbalance", "UNBALANCE", 31.3, 1.84),
        ("misalignment", "MISALIGNMENT", 31.6, 1.86),
        ("looseness", "LOOSENESS", 31.4, 1.85),
        ("cavitation", "CAVITATION_AIRLOCK", 31.1, 1.32),
        ("impeller_bpf", "IMPELLER_BPF", 31.5, 1.88),
        ("electrical_2lf", "ELECTRICAL_2LF", 32.0, 1.86),
        ("bearing_suspect", "BEARING_SUSPECT", 31.8, 1.85),
    ]
    matrix: dict[str, Counter[str]] = defaultdict(Counter)
    total = 0
    top1_hits = 0
    top3_hits = 0
    bearing_max_conf = 0.0

    for fault_name, expected_code, temp_c, cur_a in classes:
        for j in range(windows_per_class):
            ax, ay, az = generate_waveform_g(fault_name, rpm=2900.0, seed=1000 + total)
            qax = resample_and_quantize_adxl345(ax, TARGET_FS, seed=2000 + total)
            qay = resample_and_quantize_adxl345(ay, TARGET_FS, seed=3000 + total)
            qaz = resample_and_quantize_adxl345(az, TARGET_FS, seed=4000 + total)
            w = compute_c11_window(
                lib, qax, qay, qaz, seq=seq, t_end_ms=t0 + seq * 1280,
                temp_c=temp_c, current_a=cur_a,
            )
            d = eng.process(w)
            seq += 1
            codes = [
                lib.raw.algaops_fault_code_str(int(d.hyp[k].code)).decode("utf-8")
                for k in range(int(d.n_hypotheses))
            ]
            for k in range(int(d.n_hypotheses)):
                if codes[k] == "BEARING_SUSPECT":
                    bearing_max_conf = max(bearing_max_conf, float(d.hyp[k].confidence))
            top1 = codes[0] if codes else "NONE"
            matrix[expected_code][top1] += 1
            total += 1
            if top1 == expected_code:
                top1_hits += 1
            if expected_code in codes[:3]:
                top3_hits += 1

    eng.close()
    return {
        "mode": "synthetic_demo_waveform_fft",
        "evidence_tier": "E3 (Host Waveform -> C11 FFT -> C11 Fault-Signature Engine)",
        "engine_version": lib.version,
        "sample_rate_hz": TARGET_FS,
        "window_samples": WIN_N,
        "adxl345_lsb_g": ADXL345_G_PER_LSB,
        "windows_evaluated": total,
        "top1_hits": top1_hits,
        "top3_hits": top3_hits,
        "top1_accuracy": round(top1_hits / total, 4) if total else None,
        "top3_accuracy": round(top3_hits / total, 4) if total else None,
        "bearing_suspect_max_confidence": round(bearing_max_conf, 3),
        "confusion_matrix": {k: dict(v) for k, v in matrix.items()},
        "limitations": [
            "800 Hz ADXL345 sampling (400 Hz Nyquist) cannot perform high-frequency bearing envelope demodulation (2-20 kHz); BEARING_SUSPECT confidence is strictly capped <= 0.50.",
            "Results come from host waveform replay (Evidence Tier E3), not physical ESP32 or field pump hardware (E4-E6 locked).",
        ],
    }


def load_mafaulda_csv(path: Path) -> tuple[list[float], list[float], list[float]]:
    """Read a MaFaulDa CSV (cols 1,2,3 = underhang axial/radial/tangential at 50 kHz)."""
    ax, ay, az = [], [], []
    with path.open("r", encoding="utf-8") as fh:
        r = csv.reader(fh)
        for row in r:
            if len(row) < 4:
                continue
            try:
                ax.append(float(row[1]))
                ay.append(float(row[2]))
                az.append(float(row[3]))
            except ValueError:
                continue
    return ax, ay, az


def format_markdown(rep: dict[str, Any]) -> str:
    lines = [
        "# AlgaOps Vibration Dataset Replay Report",
        "",
        f"- **Mode:** `{rep['mode']}`",
        f"- **Evidence Tier:** {rep['evidence_tier']}",
        f"- **C11 Engine:** `v{rep['engine_version']}` (`fs={rep['sample_rate_hz']} Hz`, `N={rep['window_samples']}`, `LSB={rep['adxl345_lsb_g']} g`)",
        f"- **Top-1 Accuracy:** **{rep['top1_hits']}/{rep['windows_evaluated']} ({(rep['top1_accuracy'] or 0)*100:.1f}%)**",
        f"- **Top-3 Accuracy:** **{rep['top3_hits']}/{rep['windows_evaluated']} ({(rep['top3_accuracy'] or 0)*100:.1f}%)**",
        f"- **BEARING_SUSPECT Max Confidence:** `{rep['bearing_suspect_max_confidence']}` (cap `<= 0.50`)",
        "",
        "## Confusion Matrix (Actual -> Predicted Top-1)",
        "",
        "| Actual Class | Predicted Counts |",
        "| --- | --- |",
    ]
    for actual, preds in rep["confusion_matrix"].items():
        pstr = ", ".join(f"`{k}`: {v}" for k, v in sorted(preds.items(), key=lambda x: -x[1]))
        lines.append(f"| `{actual}` | {pstr} |")
    lines += ["", "## Honest Limitations", ""]
    for lim in rep["limitations"]:
        lines.append(f"- {lim}")
    return "\n".join(lines) + "\n"


def main() -> int:
    ap = argparse.ArgumentParser(description="Replay vibration waveforms through C11 FFT & Fault-Signature Engine.")
    ap.add_argument("--synthetic-demo", action="store_true", help="Run built-in 7-class synthetic ADXL345 waveform benchmark")
    ap.add_argument("--windows-per-class", type=int, default=8)
    ap.add_argument("--mafaulda-csv", type=Path, help="Optional single MaFaulDa CSV file (50 kHz) to downsample & inspect")
    ap.add_argument("--src-fs", type=float, default=50000.0)
    ap.add_argument("--out-json", type=Path)
    ap.add_argument("--out-md", type=Path)
    args = ap.parse_args()

    lib = load_library()
    if args.mafaulda_csv:
        ax, ay, az = load_mafaulda_csv(args.mafaulda_csv)
        qax = resample_and_quantize_adxl345(ax, args.src_fs)
        qay = resample_and_quantize_adxl345(ay, args.src_fs)
        qaz = resample_and_quantize_adxl345(az, args.src_fs)
        if len(qax) < WIN_N:
            raise SystemExit(f"Need >= {WIN_N} resampled samples, got {len(qax)}")
        w = compute_c11_window(lib, qax[:WIN_N], qay[:WIN_N], qaz[:WIN_N],
                               seq=1, t_end_ms=1_793_000_001_280, temp_c=31.0, current_a=1.8)
        print(json.dumps({
            "file": str(args.mafaulda_csv),
            "f1_hz": w.spec.f1_hz,
            "a1x_g": list(w.spec.a1x_g),
            "a2x_g": list(w.spec.a2x_g),
            "kurtosis": w.spec.kurtosis,
            "crest": w.spec.crest,
            "nonsync_ratio": w.spec.nonsync_ratio,
            "flags": int(w.spec.flags),
        }, indent=2))
        return 0

    rep = run_synthetic_demo(lib, windows_per_class=args.windows_per_class)
    md = format_markdown(rep)
    print(md)
    if args.out_json:
        args.out_json.parent.mkdir(parents=True, exist_ok=True)
        args.out_json.write_text(json.dumps(rep, indent=2), encoding="utf-8")
    if args.out_md:
        args.out_md.parent.mkdir(parents=True, exist_ok=True)
        args.out_md.write_text(md, encoding="utf-8")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
