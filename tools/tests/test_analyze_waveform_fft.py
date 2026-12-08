"""Verification of C11-parity spectral band & harmonic analyzer (`tools/analyze_waveform_fft.py`)."""

from __future__ import annotations

import json
import math
import pathlib

import analyze_waveform_fft as wf


def test_calibrated_sine_wave_rms_and_band_energy_accuracy() -> None:
    """PROP-007 AC-3: pure sine wave of amplitude A on X (+1 g DC on Z) yields AC RMS = A/sqrt(2)
    both in time domain and inside its narrow spectral band."""
    fs = 800.0
    n = 1024
    amp = 0.40  # expected RMS = 0.40 / sqrt(2) = 0.282843 g
    f0 = 50.0   # exact FFT bin: 50 / (800/1024) = 64.0
    expected_rms = amp / math.sqrt(2.0)

    xyz = [
        (amp * math.sin(2.0 * math.pi * f0 * (i / fs)), 0.0, 1.0)
        for i in range(n)
    ]
    td = wf.time_domain_features(xyz)
    assert td["frozen"] is False
    assert abs(td["rms_axis_g"][0] - expected_rms) < 1e-4
    assert abs(td["rms_axis_g"][2] - 0.0) < 1e-9  # 1 g static gravity cleanly removed
    assert abs(td["p2p_g"][0] - (2.0 * amp)) < 1e-3

    spec = wf.compute_spectrum_and_bands(xyz, fs_hz=fs, bands=[(45.0, 55.0), (100.0, 150.0)])
    assert spec["bands"]["supported"] is True
    b0, b1 = spec["bands"]["band_rms_g"]
    # Energy concentrated in 45..55 Hz band matches expected_rms; empty band ~0
    assert abs(b0 - expected_rms) < 1e-3
    assert b1 < 1e-5
    assert abs(spec["dominant_peaks"][0]["freq_hz"] - f0) < 1e-3


def test_spectral_supported_enforces_nyquist_antialias_and_bin_width() -> None:
    # Above 0.4 * 800 = 320 Hz must be rejected (matches C11 features_spectral_supported)
    ok, why = wf.spectral_supported(800.0, 1024, [(40.0, 330.0)])
    assert not ok and "0.4*fs" in why

    # Non-power-of-two rejected
    ok2, why2 = wf.spectral_supported(800.0, 1000, [(40.0, 80.0)])
    assert not ok2 and "power of two" in why2

    # Valid 2900 RPM (~48.33 Hz) harmonic proposal at 800 Hz / 1024 samples
    prop = wf.suggest_pump_harmonic_bands(2900.0, fs_hz=800.0, n=1024)
    assert prop["supported"] is True
    assert len(prop["bands_hz"]) == 4
    assert prop["band_labels"][:3] == ["1X_shaft", "2X_harmonic", "3X_harmonic"]


def test_cli_csv_and_synthetic_modes(tmp_path: pathlib.Path, capsys) -> None:
    csv_path = tmp_path / "bench_capture.csv"
    samples = wf.generate_synthetic_pump_waveform(rpm=2900.0, fs_hz=800.0, n=512)
    lines = ["x,y,z"] + [f"{x:.6f},{y:.6f},{z:.6f}" for x, y, z in samples]
    csv_path.write_text("\n".join(lines), encoding="utf-8")

    rc = wf.main(["--csv", str(csv_path), "--fs", "800", "--n", "512", "--rpm", "2900"])
    assert rc == 0
    out = json.loads(capsys.readouterr().out)
    frag = out["telemetry_window_v1_vib_fragment"]
    assert "bands_hz" in frag and "band_rms_g" in frag
    assert len(frag["band_rms_g"]) == len(frag["bands_hz"])
    # Dominant peak matches 2900 RPM (~48.33 Hz within 1 FFT bin = 1.5625 Hz)
    assert abs(out["spectral_analysis"]["dominant_peaks"][0]["freq_hz"] - (2900.0 / 60.0)) < 1.6
