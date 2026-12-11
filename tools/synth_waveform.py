"""Synthetic 3-axis ADXL345 int16 waveform generator for C11 & firmware testing.

Generates realistic 800 Hz (1024 samples = 1.28 s) 3-axis acceleration waveforms
quantized to ADXL345 full-resolution LSB (0.0039 g/LSB) with deterministic PRNG
for normal operation and rotating-machinery fault signatures.
"""

from __future__ import annotations

import argparse
import csv
import json
import math
import random
from pathlib import Path

ADXL345_G_PER_LSB = 0.0039

FAULT_MODES = (
    "normal",
    "unbalance",
    "misalignment",
    "looseness",
    "cavitation",
    "impeller_bpf",
    "electrical_2lf",
    "bearing_suspect",
)


def generate_waveform_g(
    fault: str = "normal",
    *,
    fs: float = 800.0,
    n: int = 1024,
    rpm: float = 2900.0,
    blades: int = 6,
    axial_axis: int = 0,
    seed: int = 42,
) -> tuple[list[float], list[float], list[float]]:
    """Return (ax, ay, az) waveforms in g (gravity offset removed / AC)."""
    if fault not in FAULT_MODES:
        raise ValueError(f"unsupported fault {fault!r}; expected one of {FAULT_MODES}")
    rng = random.Random(seed)
    f1 = rpm / 60.0
    bpf = f1 * blades
    two_lf = 100.0  # 2 x 50 Hz Indonesian mains

    r_axes = [i for i in range(3) if i != axial_axis]
    out = [[0.0] * n for _ in range(3)]

    # Base harmonic amplitudes (peak g)
    a1_rad = 0.14
    a1_ax = 0.03
    a2_rad = 0.03
    a2_ax = 0.01
    a3 = 0.012
    a_harm = 0.010
    a_sub = 0.005
    a_2lf = 0.012
    a_bpf = 0.015
    noise_sd = 0.020
    impulse_prob = 0.0
    impulse_amp = 0.0

    if fault == "unbalance":
        a1_rad = 0.72
        a1_ax = 0.08
        a2_rad = 0.035
        noise_sd = 0.025
    elif fault == "misalignment":
        a1_rad = 0.24
        a1_ax = 0.28
        a2_rad = 0.25
        a2_ax = 0.26
    elif fault == "looseness":
        a1_rad = 0.26
        a2_rad = 0.14
        a3 = 0.16
        a_harm = 0.14
        a_sub = 0.10
        impulse_prob = 0.015
        impulse_amp = 0.45
    elif fault == "cavitation":
        a1_rad = 0.14
        noise_sd = 0.18
        impulse_prob = 0.012
        impulse_amp = 1.65
    elif fault == "impeller_bpf":
        a1_rad = 0.16
        a_bpf = 0.55
    elif fault == "electrical_2lf":
        a1_rad = 0.16
        a_2lf = 0.52
    elif fault == "bearing_suspect":
        a1_rad = 0.16
        noise_sd = 0.15
        impulse_prob = 0.035
        impulse_amp = 1.15

    # Pre-build simple impulse resonance (damped 260 Hz ring-down for 800 Hz ADXL345 bandwidth)
    ring = [0.0] * n
    if impulse_prob > 0.0:
        for i in range(n):
            if rng.random() < impulse_prob:
                sign = 1.0 if rng.random() >= 0.5 else -1.0
                amp = impulse_amp * rng.uniform(0.7, 1.3)
                for k in range(min(24, n - i)):
                    ring[i + k] += sign * amp * math.exp(-k / 4.5) * math.cos(2.0 * math.pi * 260.0 * k / fs)

    for i in range(n):
        t = i / fs
        s1 = math.sin(2.0 * math.pi * f1 * t)
        c1 = math.cos(2.0 * math.pi * f1 * t)
        s2 = math.sin(2.0 * math.pi * 2.0 * f1 * t + 0.4)
        c2 = math.cos(2.0 * math.pi * 2.0 * f1 * t + 0.4)
        s3 = math.sin(2.0 * math.pi * 3.0 * f1 * t + 0.9)
        s_sub = math.sin(2.0 * math.pi * 0.5 * f1 * t + 0.2)
        s_harm = (
            0.50 * math.sin(2.0 * math.pi * 4.0 * f1 * t + 0.3)
            + 0.45 * math.sin(2.0 * math.pi * 5.0 * f1 * t + 1.1)
            + 0.40 * math.sin(2.0 * math.pi * 6.0 * f1 * t + 1.7)
            + 0.35 * math.sin(2.0 * math.pi * 7.0 * f1 * t + 2.2)
        )
        s_2lf = math.sin(2.0 * math.pi * two_lf * t + 0.6)
        s_bpf = math.sin(2.0 * math.pi * bpf * t + 0.8) if bpf < 0.48 * fs else 0.0

        extra = a3 * s3 + a_harm * s_harm + a_sub * s_sub + a_2lf * s_2lf + a_bpf * s_bpf + ring[i]
        out[axial_axis][i] = a1_ax * s1 + a2_ax * s2 + 0.35 * extra + rng.gauss(0.0, noise_sd * 0.7)
        out[r_axes[0]][i] = a1_rad * s1 + a2_rad * s2 + 0.75 * extra + rng.gauss(0.0, noise_sd)
        out[r_axes[1]][i] = a1_rad * 0.85 * c1 + a2_rad * 0.85 * c2 + 0.65 * extra + rng.gauss(0.0, noise_sd)

    return out[0], out[1], out[2]


def quantize_adxl345_i16(vals: list[float]) -> list[int]:
    return [max(-32768, min(32767, int(round(v / ADXL345_G_PER_LSB)))) for v in vals]


def main() -> int:
    ap = argparse.ArgumentParser(description="Generate synthetic 3-axis ADXL345 int16 waveforms.")
    ap.add_argument("--fault", choices=FAULT_MODES, default="unbalance")
    ap.add_argument("--fs", type=float, default=800.0)
    ap.add_argument("--n", type=int, default=1024)
    ap.add_argument("--rpm", type=float, default=2900.0)
    ap.add_argument("--blades", type=int, default=6)
    ap.add_argument("--axial-axis", type=int, choices=(0, 1, 2), default=0)
    ap.add_argument("--seed", type=int, default=42)
    ap.add_argument("--format", choices=("csv", "json"), default="csv")
    ap.add_argument("--out", type=Path, required=True)
    args = ap.parse_args()

    ax, ay, az = generate_waveform_g(
        args.fault,
        fs=args.fs,
        n=args.n,
        rpm=args.rpm,
        blades=args.blades,
        axial_axis=args.axial_axis,
        seed=args.seed,
    )
    qx, qy, qz = quantize_adxl345_i16(ax), quantize_adxl345_i16(ay), quantize_adxl345_i16(az)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    if args.format == "csv":
        with args.out.open("w", encoding="utf-8", newline="") as fh:
            w = csv.writer(fh)
            w.writerow(["idx", "ax_i16", "ay_i16", "az_i16"])
            for i in range(args.n):
                w.writerow([i, qx[i], qy[i], qz[i]])
    else:
        args.out.write_text(
            json.dumps({
                "fault": args.fault,
                "fs_hz": args.fs,
                "n": args.n,
                "rpm": args.rpm,
                "blades": args.blades,
                "axial_axis": args.axial_axis,
                "g_per_lsb": ADXL345_G_PER_LSB,
                "ax_i16": qx,
                "ay_i16": qy,
                "az_i16": qz,
            }),
            encoding="utf-8",
        )
    print(f"Wrote {args.n} samples ({args.fault}, {args.rpm} RPM) to {args.out}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
