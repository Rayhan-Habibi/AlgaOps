"""Deterministic window-level signal model of a pump/blower test rig.

The node transmits window summaries, so the model produces summary features
directly (AC RMS per axis, peak-to-peak, DS18B20-quantised casing
temperature, CT RMS current) with physically consistent relations:
p2p >= rms, |vector| = sqrt(sum axis^2), first-order casing thermal response
around a slowly drifting ambient.  Only `random.Random(seed)` is used, so the
same scenario always yields the same windows on every platform.
"""

from __future__ import annotations

import math
import random
from dataclasses import dataclass, field
from typing import Any

from .scenario import Scenario

DS18B20_STEP_C = 0.0625

FAULT_TYPE_TO_CODE: dict[str, str] = {
    "unbalance": "UNBALANCE",
    "misalignment": "MISALIGNMENT",
    "looseness": "LOOSENESS",
    "cavitation": "CAVITATION_AIRLOCK",
    "impeller_bpf": "IMPELLER_BPF",
    "electrical_2lf": "ELECTRICAL_2LF",
    "hydraulic_overload": "HYDRAULIC_OVERLOAD",
    "cooling_thermal": "COOLING_THERMAL",
    "bearing_suspect": "BEARING_SUSPECT",
}


@dataclass
class Label:
    truth: str = "normal"            # normal | sensor_fault | transport_fault | equipment_fault
    fault: str | None = None
    expected: tuple[str, ...] = ("NORMAL", "NOT_EVALUATED")
    mode: str = "OFF"                # true operating mode of the asset
    fault_code: str | None = None    # expected C11 fault-signature code when applicable

    def as_dict(self) -> dict:
        d: dict[str, Any] = {
            "truth": self.truth, "fault": self.fault, "expected": list(self.expected),
            "mode": self.mode,
        }
        if self.fault_code is not None:
            d["fault_code"] = self.fault_code
        return d


@dataclass
class WindowSample:
    index: int
    boot_id: int
    seq: int
    t_start_ms: int
    t_end_ms: int
    window_ms: int
    vib_axes: list[float]
    vib_p2p: list[float]
    temp_c: float | None
    current_a: float | None
    samples_expected: int
    samples_valid: int
    self_test: str = "pass"
    faults: list[str] = field(default_factory=list)
    time_synced: bool = True
    null_fields: set[str] = field(default_factory=set)
    spec: dict[str, Any] | None = None
    label: Label = field(default_factory=Label)

    @property
    def vib_rms(self) -> float:
        return math.sqrt(sum(a * a for a in self.vib_axes))


def quantize(t: float) -> float:
    return round(t / DS18B20_STEP_C) * DS18B20_STEP_C


def _generate_spec(
    srng: random.Random,
    *,
    running: bool,
    vib: float,
    nominal_rpm: float,
    axial_axis: int,
    spec_fault: str | None,
    k: float,
) -> dict[str, Any]:
    """Generate a physically consistent spectral summary (telemetry_window.v2)."""
    if not running:
        return {
            "f1_hz": None,
            "a1x_g": [0.0, 0.0, 0.0],
            "a2x_g": [0.0, 0.0, 0.0],
            "a3x_g": 0.0,
            "aharm_g": 0.0,
            "asub_g": 0.0,
            "a2lf_g": round(max(0.0, srng.gauss(0.002, 0.0004)), 5),
            "abpf_g": None,
            "hf_g": round(max(0.0, srng.gauss(0.003, 0.0005)), 5),
            "nonsync_ratio": round(min(0.95, max(0.05, srng.gauss(0.35, 0.04))), 4),
            "kurtosis": round(max(2.2, srng.gauss(3.0, 0.08)), 3),
            "crest": round(max(2.0, srng.gauss(2.9, 0.12)), 3),
            "flags": 0,  # !F1_VALID, !BPF_VALID when asset is OFF
        }

    f1 = nominal_rpm / 60.0 + srng.gauss(0.0, 0.08)
    # Baseline normal STEADY spectral distribution (mild 1X, tiny 2X/3X/HF)
    v1_rad = max(0.005, vib * srng.gauss(0.32, 0.015))
    v1_ax = max(0.002, v1_rad * srng.gauss(0.22, 0.02))
    v2_rad = max(0.002, v1_rad * srng.gauss(0.22, 0.02))
    v2_ax = max(0.001, v2_rad * srng.gauss(0.25, 0.02))
    a3x = max(0.001, v1_rad * srng.gauss(0.09, 0.01))
    aharm = max(0.001, v1_rad * srng.gauss(0.11, 0.012))
    asub = max(0.001, v1_rad * srng.gauss(0.04, 0.006))
    a2lf = max(0.001, vib * srng.gauss(0.06, 0.006))
    abpf = max(0.001, vib * srng.gauss(0.07, 0.007))
    hf = max(0.002, vib * srng.gauss(0.14, 0.012))
    nonsync = min(0.85, max(0.04, srng.gauss(0.16, 0.015)))
    kurt = max(2.2, srng.gauss(3.05, 0.08))
    crest = max(2.1, srng.gauss(3.0, 0.12))
    flags = 3  # ALGA_SPEC_F1_VALID | ALGA_SPEC_BPF_VALID

    if spec_fault == "unbalance":
        # Dominant radial 1X (>75% energy), low 2X/1X (<0.20), low axial/radial, low kurtosis
        v1_rad = vib * (0.32 + 0.56 * k)
        v1_ax = v1_rad * (0.22 - 0.08 * k)
        v2_rad = v1_rad * (0.22 - 0.14 * k)
        v2_ax = v2_rad * 0.20
        nonsync = max(0.05, 0.16 - 0.07 * k)
        kurt = max(2.4, 3.05 - 0.15 * k)
        crest = max(2.3, 3.0 - 0.25 * k)
    elif spec_fault == "misalignment":
        # Strong 2X (~0.9x of 1X) + elevated axial/radial on 1X and 2X
        v1_rad = vib * (0.32 + 0.14 * k)
        v1_ax = v1_rad * (0.22 + 0.72 * k)
        v2_rad = v1_rad * (0.22 + 0.78 * k)
        v2_ax = v2_rad * (0.25 + 0.75 * k)
    elif spec_fault == "looseness":
        # Rich higher harmonics (3X, 4X..12X) + sub-harmonics + moderate crest
        v1_rad = vib * (0.32 + 0.10 * k)
        v2_rad = v1_rad * (0.22 + 0.22 * k)
        a3x = v1_rad * (0.09 + 0.45 * k)
        aharm = v1_rad * (0.11 + 0.68 * k)
        asub = v1_rad * (0.04 + 0.26 * k)
        crest = 3.0 + 2.4 * k
        kurt = 3.05 + 1.0 * k
    elif spec_fault == "cavitation":
        # Broadband non-synchronous HF noise + high kurtosis + high crest (+ dropped current)
        hf = vib * (0.14 + 0.58 * k)
        nonsync = min(0.92, 0.16 + 0.58 * k)
        kurt = 3.05 + 3.2 * k
        crest = 3.0 + 2.9 * k
        v1_rad = vib * (0.32 - 0.10 * k)
    elif spec_fault == "impeller_bpf":
        # Strong blade-pass frequency (Z * 1X) peak relative to baseline and 1X
        abpf = vib * (0.07 + 0.58 * k)
    elif spec_fault == "electrical_2lf":
        # Strong 2x line frequency (100 Hz) with normal running speed away from 50 Hz (e.g. 2400-2750 RPM)
        a2lf = vib * (0.06 + 0.54 * k)
    elif spec_fault == "bearing_suspect":
        # Elevated HF + impulsive kurtosis & crest WITHOUT current drop (unlike cavitation)
        hf = vib * (0.14 + 0.52 * k)
        nonsync = min(0.60, 0.16 + 0.26 * k)
        kurt = 3.05 + 3.6 * k
        crest = 3.0 + 3.0 * k

    def _split_3(rad_total: float, ax_val: float) -> list[float]:
        # Split radial RMS across the two non-axial axes with slight deterministic tilt
        c1 = rad_total * 0.74
        c2 = rad_total * math.sqrt(max(0.0, 1.0 - 0.74 * 0.74))
        vec = [0.0, 0.0, 0.0]
        r_idx = [j for j in range(3) if j != axial_axis]
        vec[axial_axis] = round(max(0.0, ax_val), 5)
        vec[r_idx[0]] = round(max(0.0, c1), 5)
        vec[r_idx[1]] = round(max(0.0, c2), 5)
        return vec

    return {
        "f1_hz": round(f1, 3),
        "a1x_g": _split_3(v1_rad, v1_ax),
        "a2x_g": _split_3(v2_rad, v2_ax),
        "a3x_g": round(max(0.0, a3x), 5),
        "aharm_g": round(max(0.0, aharm), 5),
        "asub_g": round(max(0.0, asub), 5),
        "a2lf_g": round(max(0.0, a2lf), 5),
        "abpf_g": round(max(0.0, abpf), 5),
        "hf_g": round(max(0.0, hf), 5),
        "nonsync_ratio": round(min(1.0, max(0.0, nonsync)), 4),
        "kurtosis": round(max(1.0, kurt), 3),
        "crest": round(max(1.0, crest), 3),
        "flags": flags,
    }


def generate(sc: Scenario) -> list[WindowSample]:
    """Normal behaviour + equipment anomalies.  Faults are applied in faults.py."""
    rng = random.Random(sc.seed)
    srng = random.Random(sc.seed + 31337) if sc.spectral else None
    a = sc.asset
    boot_id = sc.boot_id if sc.boot_id is not None else (0x5EED0000 | (sc.seed & 0xFFFF))
    dt = sc.window_ms / 1000.0
    w_norm = math.sqrt(sum(x * x for x in a.axis_weights))
    weights = [x / w_norm for x in a.axis_weights]
    casing = a.ambient_c
    running_prev = False
    on_since = 0.0
    out: list[WindowSample] = []
    for i in range(sc.duration_windows):
        t_end = sc.start_ms + (i + 1) * sc.window_ms
        t_rel = (i + 1) * dt
        running = sc.running_at(i)
        just_stopped = running_prev and not running
        if running and not running_prev:
            on_since = t_rel - dt
        running_prev = running
        age = t_rel - on_since if running else 0.0
        if not running:
            mode = "OFF"
        elif age * 1000.0 < 20000.0:   # policy.mode.startup_ms (truth uses the same 20 s)
            mode = "STARTUP"
        else:
            mode = "STEADY"

        # --- vibration (AC RMS of the vector) ---------------------------------
        if running:
            start_boost = max(0.0, (a.startup_s - age) / a.startup_s) if a.startup_s > 0 else 0.0
            base = a.run_vib_g + (a.startup_vib_g - a.run_vib_g) * start_boost
            vib = max(0.0, rng.gauss(base, a.run_vib_sd))
        else:
            vib = max(0.0005, rng.gauss(a.off_vib_g, a.off_vib_sd))
            if just_stopped and a.coastdown_tau_s > 0:
                # impeller coast-down: RMS of an exponentially decaying vibration
                frac = (1 - math.exp(-2 * dt / a.coastdown_tau_s)) * a.coastdown_tau_s / (2 * dt)
                vib = max(vib, a.run_vib_g * math.sqrt(frac))
        # --- current --------------------------------------------------------------
        if running:
            inrush = max(0.0, (2.0 - age) / 2.0) * (a.inrush_a - a.run_current_a)
            cur = max(0.0, rng.gauss(a.run_current_a + inrush, a.current_sd))
        else:
            cur = max(0.0, rng.gauss(a.off_current_a, 0.005))
        # --- casing temperature (first-order towards ambient + rise) ---------------
        ambient = a.ambient_c + a.ambient_swing_c * math.sin(2 * math.pi * t_rel /
                                                             a.ambient_period_s)
        target = ambient + (a.temp_rise_c if running else 0.0)
        casing += (target - casing) * (1.0 - math.exp(-dt / a.temp_tau_s))

        extra_temp = 0.0
        vib_factor = 1.0
        cur_factor = 1.0
        eq_fault = None
        spec_fault = None
        spec_k = 0.0
        for f in sc.equipment_faults:
            if not f.active(i):
                continue
            ramp = max(1, int(f.params.get("ramp_windows", 1)))
            k = min(1.0, (i - f.start + 1) / ramp)
            if f.type == "vibration_increase":
                vib_factor *= 1.0 + (float(f.params.get("factor", 3.0)) - 1.0) * k
            elif f.type == "thermal_rise":
                extra_temp += float(f.params.get("delta_c", 20.0)) * k
            elif f.type == "current_increase":
                cur_factor *= 1.0 + (float(f.params.get("factor", 1.5)) - 1.0) * k
            elif f.type in ("unbalance", "misalignment", "looseness", "impeller_bpf",
                            "electrical_2lf", "bearing_suspect"):
                vib_factor *= 1.0 + (float(f.params.get("factor", 2.4)) - 1.0) * k
                spec_fault, spec_k = f.type, k
            elif f.type == "cavitation":
                vib_factor *= 1.0 + (float(f.params.get("vib_factor", 2.3)) - 1.0) * k
                cur_factor *= 1.0 - (1.0 - float(f.params.get("current_factor", 0.72))) * k
                spec_fault, spec_k = f.type, k
            elif f.type == "hydraulic_overload":
                cur_factor *= 1.0 + (float(f.params.get("current_factor", 1.45)) - 1.0) * k
                extra_temp += float(f.params.get("delta_c", 7.0)) * k
                vib_factor *= 1.0 + (float(f.params.get("vib_factor", 1.08)) - 1.0) * k
                spec_fault, spec_k = f.type, k
            elif f.type == "cooling_thermal":
                extra_temp += float(f.params.get("delta_c", 14.0)) * k
                spec_fault, spec_k = f.type, k
            eq_fault = f.type
        vib *= vib_factor
        cur *= cur_factor
        temp = quantize(casing + extra_temp + rng.gauss(0.0, a.temp_noise_c))

        axes = [round(vib * wgt * rng.uniform(0.97, 1.03), 5) for wgt in weights]
        p2p = [round(ax * rng.uniform(a.crest_min, a.crest_max), 5) for ax in axes]
        spec = None
        if srng is not None:
            spec = _generate_spec(
                srng,
                running=running,
                vib=vib,
                nominal_rpm=a.nominal_rpm,
                axial_axis=a.axial_axis,
                spec_fault=spec_fault,
                k=spec_k,
            )
        label = Label(mode=mode)
        if eq_fault and running:
            label = Label("equipment_fault", eq_fault, ("CHECK_EQUIPMENT",), mode,
                          fault_code=FAULT_TYPE_TO_CODE.get(eq_fault))
        out.append(WindowSample(
            index=i, boot_id=boot_id, seq=i + 1, t_start_ms=t_end - sc.window_ms, t_end_ms=t_end,
            window_ms=sc.window_ms, vib_axes=axes, vib_p2p=p2p, temp_c=temp,
            current_a=round(cur, 3) if sc.current_sensor else None,
            samples_expected=sc.samples_per_window, samples_valid=sc.samples_per_window,
            spec=spec, label=label))
    return out
