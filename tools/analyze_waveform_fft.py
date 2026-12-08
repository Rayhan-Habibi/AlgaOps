#!/usr/bin/env python3
"""Offline raw-waveform FFT & spectral band calibration analyzer (PROP-007 / DEC-010).

Python 3.11+ standard library only. Mirrors the exact mathematical definitions
in `algaops-assurance/src/features.c`:
  - Per-axis DC-removed AC RMS, peak-to-peak, vector RMS magnitude, frozen check
  - Periodic Hann window + radix-2 complex FFT + Parseval window-power scaling:
      power[b] = sum_{axes} 2 * sum_{k=ceil(f_lo/df)}^{floor(f_hi/df)} |X[k]|^2 / (N * sum w_i^2)
      band_rms_g[b] = sqrt(power[b])
  - Exact `features_spectral_supported()` anti-alias (f_hi <= 0.4 * fs) and
    minimum bin-span validation.

Purpose:
  Allows engineers to inspect raw 3-axis accelerometer bench captures (CSV) or
  synthetic pump harmonic profiles, identify 1X/2X/3X rotational peaks, validate
  candidate `[f_lo_hz, f_hi_hz]` bands at 800 Hz..3200 Hz ODR, and emit
  `telemetry_window.v1`-compatible `bands_hz` / `band_rms_g` specifications prior
  to locking `DEC-010` on physical pump hardware.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import sys
from pathlib import Path
from typing import Any

FEATURES_MAX_SAMPLES = 8192
FEATURES_MAX_FFT = 4096
ALGA_MAX_BANDS = 4
ADXL345_G_PER_LSB = 0.0039


def is_pow2(n: int) -> bool:
    return n > 0 and (n & (n - 1)) == 0


def spectral_supported(
    fs_hz: float,
    n: int,
    bands: list[tuple[float, float]],
    min_bins_per_band: int = 1,
) -> tuple[bool, str]:
    """Exact mirror of `features_spectral_supported` in `algaops-assurance/src/features.c`."""
    if not (fs_hz > 0.0) or not math.isfinite(fs_hz):
        return False, "invalid sample rate"
    if not is_pow2(n) or n < 64 or n > FEATURES_MAX_FFT:
        return False, f"window length {n} is not a power of two in [64, {FEATURES_MAX_FFT}]"
    if not bands or len(bands) < 1 or len(bands) > ALGA_MAX_BANDS:
        return False, f"band count must be 1..{ALGA_MAX_BANDS}"
    df = fs_hz / float(n)
    for idx, (lo, hi) in enumerate(bands):
        if not (lo > 0.0) or not (hi > lo):
            return False, f"band {idx} has invalid edges"
        if hi > 0.4 * fs_hz:
            return False, f"band {idx} upper edge {hi:.1f} Hz exceeds 0.4*fs = {0.4 * fs_hz:.1f} Hz"
        span_bins = (hi - lo) / df
        if span_bins < float(min_bins_per_band):
            return (
                False,
                f"band {idx} spans {span_bins:.2f} bins (< {min_bins_per_band}) at df = {df:.3f} Hz",
            )
    return True, ""


def radix2_fft(re: list[float], im: list[float]) -> None:
    """In-place radix-2 Cooley-Tukey complex FFT matching `features_fft`."""
    n = len(re)
    if not is_pow2(n):
        raise ValueError(f"FFT length {n} must be a power of 2")
    j = 0
    for i in range(1, n):
        bit = n >> 1
        while j & bit:
            j ^= bit
            bit >>= 1
        j ^= bit
        if i < j:
            re[i], re[j] = re[j], re[i]
            im[i], im[j] = im[j], im[i]

    length = 2
    while length <= n:
        ang = -2.0 * math.pi / float(length)
        half = length >> 1
        for k in range(half):
            wr = math.cos(ang * k)
            wi = math.sin(ang * k)
            for i in range(k, n, length):
                m = i + half
                xr = re[m] * wr - im[m] * wi
                xi = re[m] * wi + im[m] * wr
                re[m] = re[i] - xr
                im[m] = im[i] - xi
                re[i] += xr
                im[i] += xi
        length <<= 1


def time_domain_features(xyz_g: list[tuple[float, float, float]]) -> dict[str, Any]:
    """Compute per-axis mean, AC RMS, peak-to-peak, vector RMS magnitude, and frozen flag."""
    n = len(xyz_g)
    if n < 2 or n > FEATURES_MAX_SAMPLES:
        raise ValueError(f"sample count {n} outside [2, {FEATURES_MAX_SAMPLES}]")

    means = [0.0, 0.0, 0.0]
    rms_axis = [0.0, 0.0, 0.0]
    p2p_axis = [0.0, 0.0, 0.0]
    frozen = True

    for a in range(3):
        col = [row[a] for row in xyz_g]
        mn = min(col)
        mx = max(col)
        if mx != mn:
            frozen = False
        mu = sum(col) / n
        var = sum((v - mu) * (v - mu) for v in col) / n
        means[a] = mu
        rms_axis[a] = math.sqrt(max(0.0, var))
        p2p_axis[a] = mx - mn

    rms_mag = math.sqrt(sum(r * r for r in rms_axis))
    return {
        "n": n,
        "mean_g": [round(x, 6) for x in means],
        "rms_axis_g": [round(x, 6) for x in rms_axis],
        "p2p_g": [round(x, 6) for x in p2p_axis],
        "rms_mag_g": round(rms_mag, 6),
        "p2p_max_g": round(max(p2p_axis), 6),
        "frozen": frozen,
    }


def compute_spectrum_and_bands(
    xyz_g: list[tuple[float, float, float]],
    *,
    fs_hz: float,
    bands: list[tuple[float, float]] | None = None,
    axis: int = 3,
    top_k_peaks: int = 6,
) -> dict[str, Any]:
    """Compute Hann-windowed spectrum, dominant harmonic peaks, and band RMS values."""
    n = len(xyz_g)
    if not is_pow2(n) or n < 64 or n > FEATURES_MAX_FFT:
        raise ValueError(f"FFT requires power-of-two sample count in [64, {FEATURES_MAX_FFT}], got {n}")
    if axis < 0 or axis > 3:
        raise ValueError("axis must be 0 (x), 1 (y), 2 (z), or 3 (3-axis vector)")

    axes_to_sum = (0, 1, 2) if axis == 3 else (axis,)
    hann = [0.5 - 0.5 * math.cos(2.0 * math.pi * i / n) for i in range(n)]
    w_sq = sum(w * w for w in hann)
    df = fs_hz / float(n)
    max_bin = (n // 2) - 1

    # Single-sided bin power accumulator across selected axes
    bin_power = [0.0] * (max_bin + 1)
    for a in axes_to_sum:
        col = [row[a] for row in xyz_g]
        mu = sum(col) / n
        re = [(col[i] - mu) * hann[i] for i in range(n)]
        im = [0.0] * n
        radix2_fft(re, im)
        for k in range(1, max_bin + 1):
            bin_power[k] += 2.0 * (re[k] * re[k] + im[k] * im[k]) / (n * w_sq)

    # Identify local spectral maxima up to 0.4 * fs_hz (anti-alias usable range)
    usable_max_k = min(max_bin, int(math.floor(0.4 * fs_hz / df)))
    peaks: list[dict[str, float]] = []
    for k in range(1, usable_max_k + 1):
        p = bin_power[k]
        left = bin_power[k - 1] if k > 1 else 0.0
        right = bin_power[k + 1] if k < usable_max_k else 0.0
        if p >= left and p >= right and p > 0.0:
            # Sum immediate main-lobe neighbors (k-1..k+1) for Hann-windowed peak RMS estimate
            lobe_p = p + left + (bin_power[k + 1] if k + 1 <= max_bin else 0.0)
            freq = k * df
            peaks.append({
                "bin": k,
                "freq_hz": round(freq, 3),
                "equiv_rpm": round(freq * 60.0, 1),
                "bin_rms_g": round(math.sqrt(p), 6),
                "lobe_rms_g": round(math.sqrt(lobe_p), 6),
            })
    peaks.sort(key=lambda item: item["lobe_rms_g"], reverse=True)
    top_peaks = peaks[:top_k_peaks]

    band_result: dict[str, Any] | None = None
    if bands is not None:
        ok, why = spectral_supported(fs_hz, n, bands, min_bins_per_band=1)
        if not ok:
            band_result = {"supported": False, "reason": why, "bands_hz": [list(b) for b in bands]}
        else:
            rms_out: list[float] = []
            for lo, hi in bands:
                k_lo = max(1, int(math.ceil(lo / df)))
                k_hi = min(max_bin, int(math.floor(hi / df)))
                acc = sum(bin_power[k] for k in range(k_lo, k_hi + 1)) if k_hi >= k_lo else 0.0
                rms_out.append(round(math.sqrt(max(0.0, acc)), 6))
            band_result = {
                "supported": True,
                "bands_hz": [[round(lo, 3), round(hi, 3)] for lo, hi in bands],
                "band_rms_g": rms_out,
            }

    return {
        "fs_hz": fs_hz,
        "fft_n": n,
        "df_hz": round(df, 5),
        "usable_nyquist_limit_hz": round(0.4 * fs_hz, 3),
        "axis_mode": "vector_xyz" if axis == 3 else ("x", "y", "z")[axis],
        "dominant_peaks": top_peaks,
        "bands": band_result,
    }


def suggest_pump_harmonic_bands(
    rpm: float,
    *,
    fs_hz: float,
    n: int,
    min_bins_per_band: int = 3,
) -> dict[str, Any]:
    """Propose 1X, 2X, 3X harmonic bands + high-frequency broadband within 0.4 * fs_hz."""
    if rpm <= 0.0:
        raise ValueError("rpm must be positive")
    f1 = rpm / 60.0
    df = fs_hz / float(n)
    half_width = max(f1 * 0.12, (min_bins_per_band * df) * 0.6)
    limit = 0.4 * fs_hz

    candidates: list[tuple[str, float, float]] = [
        ("1X_shaft", max(df, f1 - half_width), f1 + half_width),
        ("2X_harmonic", 2.0 * f1 - half_width, 2.0 * f1 + half_width),
        ("3X_harmonic", 3.0 * f1 - half_width, 3.0 * f1 + half_width),
    ]
    kept: list[tuple[float, float]] = []
    labels: list[str] = []
    skipped: list[str] = []
    for name, lo, hi in candidates:
        if hi <= limit and lo > 0.0 and (hi - lo) / df >= min_bins_per_band:
            kept.append((round(lo, 2), round(hi, 2)))
            labels.append(name)
        else:
            skipped.append(f"{name} ({lo:.1f}..{hi:.1f} Hz exceeds 0.4*fs={limit:.1f} Hz)")

    # Add a broadband upper sub-Nyquist band if room exists and < 4 bands used
    last_hi = kept[-1][1] if kept else df
    broad_lo = round(max(last_hi + df, 0.20 * fs_hz), 2)
    broad_hi = round(limit, 2)
    if len(kept) < ALGA_MAX_BANDS and (broad_hi - broad_lo) / df >= min_bins_per_band:
        kept.append((broad_lo, broad_hi))
        labels.append("sub_nyquist_broadband")

    ok, why = spectral_supported(fs_hz, n, kept, min_bins_per_band=min_bins_per_band) if kept else (False, "no resolvable harmonic bands at this sample rate")
    return {
        "rpm": rpm,
        "shaft_freq_hz": round(f1, 3),
        "supported": ok,
        "reason": why,
        "band_labels": labels,
        "bands_hz": [list(b) for b in kept],
        "skipped_bands": skipped,
    }


def generate_synthetic_pump_waveform(
    *,
    rpm: float = 2900.0,
    fs_hz: float = 800.0,
    n: int = 1024,
    amp_1x_g: float = 0.25,
    amp_2x_g: float = 0.08,
    amp_3x_g: float = 0.03,
) -> list[tuple[float, float, float]]:
    """Deterministic multi-harmonic 3-axis pump waveform with 1 g Z-axis static gravity."""
    f1 = rpm / 60.0
    out: list[tuple[float, float, float]] = []
    for i in range(n):
        t = i / fs_hz
        w1 = 2.0 * math.pi * f1 * t
        s1 = math.sin(w1)
        s2 = math.sin(2.0 * w1 + 0.4)
        s3 = math.sin(3.0 * w1 + 0.9)
        ax = 0.80 * (amp_1x_g * s1 + amp_2x_g * s2 + amp_3x_g * s3)
        ay = 0.50 * (amp_1x_g * math.cos(w1) + amp_2x_g * s2)
        az = 1.0 + 0.33166248 * (amp_1x_g * s1 + amp_3x_g * s3)  # +1 g DC gravity removed by AC RMS
        out.append((ax, ay, az))
    return out


def load_xyz_csv(path: Path, *, scale_g_per_lsb: float = 1.0) -> list[tuple[float, float, float]]:
    """Read 3-axis samples from CSV (supports headered x,y,z or 3+ numeric columns)."""
    rows: list[tuple[float, float, float]] = []
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        col_idx: tuple[int, int, int] | None = None
        for raw in reader:
            if not raw or raw[0].strip().startswith("#"):
                continue
            if col_idx is None:
                lowered = [c.strip().lower() for c in raw]
                try:
                    float(lowered[0])
                    col_idx = (0, 1, 2)
                except ValueError:
                    # Header row: find x, y, z columns or last 3 columns
                    mapping = {}
                    for idx, name in enumerate(lowered):
                        for axis_key in ("x", "ax", "acc_x", "vib_x"):
                            if name == axis_key:
                                mapping["x"] = idx
                        for axis_key in ("y", "ay", "acc_y", "vib_y"):
                            if name == axis_key:
                                mapping["y"] = idx
                        for axis_key in ("z", "az", "acc_z", "vib_z"):
                            if name == axis_key:
                                mapping["z"] = idx
                    if len(mapping) == 3:
                        col_idx = (mapping["x"], mapping["y"], mapping["z"])
                    else:
                        col_idx = (0, 1, 2)
                    continue
            ix, iy, iz = col_idx
            rows.append((
                float(raw[ix]) * scale_g_per_lsb,
                float(raw[iy]) * scale_g_per_lsb,
                float(raw[iz]) * scale_g_per_lsb,
            ))
    return rows


def _parse_bands_arg(spec: str | None) -> list[tuple[float, float]] | None:
    if not spec:
        return None
    out: list[tuple[float, float]] = []
    for part in spec.split(","):
        lo_s, hi_s = part.strip().split("-")
        out.append((float(lo_s), float(hi_s)))
    return out


def main(argv: list[str] | None = None) -> int:
    p = argparse.ArgumentParser(
        description="Offline AlgaOps raw-waveform FFT & spectral band calibration tool (PROP-007)"
    )
    p.add_argument("--csv", type=Path, help="input 3-axis accelerometer CSV (g or raw counts)")
    p.add_argument("--raw-counts", action="store_true",
                   help="scale input CSV by ADXL345 0.0039 g/LSB")
    p.add_argument("--synthetic-rpm", type=float,
                   help="generate deterministic synthetic pump waveform at given RPM instead of CSV")
    p.add_argument("--fs", type=float, default=800.0, help="sampling rate in Hz (default: 800.0)")
    p.add_argument("--n", type=int, default=1024, help="power-of-two FFT window size (default: 1024)")
    p.add_argument("--rpm", type=float, help="nominal pump RPM for automatic 1X/2X/3X band proposal")
    p.add_argument("--bands", help="explicit comma-separated Hz bands, e.g. '40-56,90-106,160-320'")
    args = p.parse_args(argv)

    if args.csv is None and args.synthetic_rpm is None:
        print("error: provide either --csv FILE or --synthetic-rpm RPM", file=sys.stderr)
        return 2

    if args.csv is not None:
        scale = ADXL345_G_PER_LSB if args.raw_counts else 1.0
        samples = load_xyz_csv(args.csv, scale_g_per_lsb=scale)
        if len(samples) > args.n and is_pow2(args.n):
            samples = samples[: args.n]
        source_label = f"csv:{args.csv}"
    else:
        samples = generate_synthetic_pump_waveform(rpm=args.synthetic_rpm, fs_hz=args.fs, n=args.n)
        source_label = f"synthetic_pump_rpm:{args.synthetic_rpm}"

    td = time_domain_features(samples)
    explicit_bands = _parse_bands_arg(args.bands)
    target_rpm = args.rpm or args.synthetic_rpm
    proposal = (
        suggest_pump_harmonic_bands(target_rpm, fs_hz=args.fs, n=len(samples))
        if target_rpm
        else None
    )
    bands_to_eval = explicit_bands or (
        [(b[0], b[1]) for b in proposal["bands_hz"]]
        if proposal and proposal["supported"]
        else None
    )
    spec = compute_spectrum_and_bands(samples, fs_hz=args.fs, bands=bands_to_eval)

    telemetry_vib_fragment: dict[str, Any] = {
        "rms_g": round(td["rms_mag_g"], 5),
        "rms_axis_g": [round(x, 5) for x in td["rms_axis_g"]],
        "p2p_g": [round(x, 5) for x in td["p2p_g"]],
    }
    if spec["bands"] and spec["bands"].get("supported"):
        telemetry_vib_fragment["bands_hz"] = spec["bands"]["bands_hz"]
        telemetry_vib_fragment["band_rms_g"] = [round(x, 5) for x in spec["bands"]["band_rms_g"]]

    report = {
        "source": source_label,
        "disclaimer": (
            "OFFLINE BENCH SPECTRAL CALIBRATION: aids harmonic band selection (DEC-010). "
            "Not a certified ISO/bearing defect diagnosis."
        ),
        "time_domain": td,
        "harmonic_band_proposal": proposal,
        "spectral_analysis": spec,
        "telemetry_window_v1_vib_fragment": telemetry_vib_fragment,
    }
    print(json.dumps(report, indent=2))
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
