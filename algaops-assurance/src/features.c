/*
 * features.c — vibration features (time domain + optional spectral bands).
 *
 * Portable C11, no allocation; compiled into the gateway core and into the
 * ESP32 firmware (components/algaops_features), so both sides share exactly
 * one definition of RMS and peak-to-peak.
 */

#include "../include/features.h"

#include <math.h>
#include <stdio.h>
#include <string.h>

#ifndef ALGAOPS_PI
#define ALGAOPS_PI 3.14159265358979323846
#endif

static bool is_pow2(uint32_t n) { return n && !(n & (n - 1u)); }

AlgaopsStatus features_from_counts(const int16_t *xyz, uint32_t n,
                                   double g_per_lsb, VibFeatures *out)
{
    if (!xyz || !out) return ALGAOPS_ERR_NULL_PTR;
    memset(out, 0, sizeof(*out));
    if (n < 2u || n > FEATURES_MAX_SAMPLES || !(g_per_lsb > 0.0)) return ALGAOPS_ERR_RANGE;

    int64_t sum[3] = { 0, 0, 0 };
    int64_t sum_sq[3] = { 0, 0, 0 };
    int32_t mn[3], mx[3];
    for (int a = 0; a < 3; a++) { mn[a] = xyz[a]; mx[a] = xyz[a]; }

    for (uint32_t i = 0; i < n; i++) {
        for (int a = 0; a < 3; a++) {
            int32_t v = xyz[(size_t)i * 3u + (size_t)a];
            sum[a]    += v;
            sum_sq[a] += (int64_t)v * (int64_t)v;
            if (v < mn[a]) mn[a] = v;
            if (v > mx[a]) mx[a] = v;
        }
    }

    double mag_sq = 0.0;
    bool frozen = true;
    out->n = n;
    for (int a = 0; a < 3; a++) {
        /* exact: N·Σx² − (Σx)²  (both terms < 2^57 for N <= 8192) */
        int64_t num = (int64_t)n * sum_sq[a] - sum[a] * sum[a];
        if (num < 0) num = 0;
        double var_counts = (double)num / ((double)n * (double)n);
        double rms = sqrt(var_counts) * g_per_lsb;
        out->mean_g[a] = ((double)sum[a] / (double)n) * g_per_lsb;
        out->rms_g[a]  = rms;
        out->p2p_g[a]  = (double)(mx[a] - mn[a]) * g_per_lsb;
        if (mx[a] != mn[a]) frozen = false;
        mag_sq += rms * rms;
        if (out->p2p_g[a] > out->p2p_max_g) out->p2p_max_g = out->p2p_g[a];
    }
    out->rms_mag_g = sqrt(mag_sq);
    out->frozen = frozen;
    return ALGAOPS_OK;
}

bool features_spectral_supported(double fs_hz, uint32_t n,
                                 const FeatureBand *bands, int nbands,
                                 uint32_t min_bins_per_band,
                                 char *why, size_t why_len)
{
    if (why && why_len) why[0] = '\0';
#define UNSUPPORTED(...)                                       \
    do { if (why && why_len) snprintf(why, why_len, __VA_ARGS__); \
         return false; } while (0)

    if (!(fs_hz > 0.0) || !isfinite(fs_hz)) UNSUPPORTED("invalid sample rate");
    if (!is_pow2(n) || n < 64u || n > FEATURES_MAX_FFT)
        UNSUPPORTED("window length %u is not a power of two in [64, %u]",
                    (unsigned)n, (unsigned)FEATURES_MAX_FFT);
    if (!bands || nbands < 1 || nbands > ALGA_MAX_BANDS)
        UNSUPPORTED("band count must be 1..%d", ALGA_MAX_BANDS);
    double df = fs_hz / (double)n;
    for (int b = 0; b < nbands; b++) {
        double lo = bands[b].f_lo_hz, hi = bands[b].f_hi_hz;
        if (!(lo > 0.0) || !(hi > lo))
            UNSUPPORTED("band %d has invalid edges", b);
        if (hi > 0.4 * fs_hz)
            UNSUPPORTED("band %d upper edge %.1f Hz exceeds 0.4*fs = %.1f Hz",
                        b, hi, 0.4 * fs_hz);
        if ((hi - lo) / df < (double)min_bins_per_band)
            UNSUPPORTED("band %d spans %.2f bins (< %u) at df = %.3f Hz",
                        b, (hi - lo) / df, (unsigned)min_bins_per_band, df);
    }
#undef UNSUPPORTED
    return true;
}

AlgaopsStatus features_fft(float *data, uint32_t n)
{
    if (!data) return ALGAOPS_ERR_NULL_PTR;
    if (!is_pow2(n) || n > FEATURES_MAX_FFT) return ALGAOPS_ERR_RANGE;

    /* bit-reversal permutation */
    for (uint32_t i = 1, j = 0; i < n; i++) {
        uint32_t bit = n >> 1;
        for (; j & bit; bit >>= 1) j ^= bit;
        j ^= bit;
        if (i < j) {
            float tr = data[2 * i], ti = data[2 * i + 1];
            data[2 * i] = data[2 * j];
            data[2 * i + 1] = data[2 * j + 1];
            data[2 * j] = tr;
            data[2 * j + 1] = ti;
        }
    }
    for (uint32_t len = 2; len <= n; len <<= 1) {
        double ang = -2.0 * ALGAOPS_PI / (double)len;
        for (uint32_t k = 0; k < len / 2u; k++) {
            float wr = (float)cos(ang * (double)k);
            float wi = (float)sin(ang * (double)k);
            for (uint32_t i = k; i < n; i += len) {
                uint32_t j = i + len / 2u;
                float xr = data[2 * j] * wr - data[2 * j + 1] * wi;
                float xi = data[2 * j] * wi + data[2 * j + 1] * wr;
                data[2 * j]     = data[2 * i] - xr;
                data[2 * j + 1] = data[2 * i + 1] - xi;
                data[2 * i]     += xr;
                data[2 * i + 1] += xi;
            }
        }
    }
    return ALGAOPS_OK;
}

static AlgaopsStatus band_power_axis(const int16_t *xyz, uint32_t n, int axis,
                                     double g_per_lsb, double fs_hz,
                                     const FeatureBand *bands, int nbands,
                                     float *work, double *power)
{
    int64_t sum = 0;
    for (uint32_t i = 0; i < n; i++) sum += xyz[(size_t)i * 3u + (size_t)axis];
    double mean = (double)sum / (double)n;
    double w_sq = 0.0;
    for (uint32_t i = 0; i < n; i++) {
        double w = 0.5 - 0.5 * cos(2.0 * ALGAOPS_PI * (double)i / (double)n);
        double v = ((double)xyz[(size_t)i * 3u + (size_t)axis] - mean) * g_per_lsb;
        work[2 * i]     = (float)(v * w);
        work[2 * i + 1] = 0.0f;
        w_sq += w * w;
    }
    AlgaopsStatus s = features_fft(work, n);
    if (s != ALGAOPS_OK) return s;
    double df = fs_hz / (double)n;
    for (int b = 0; b < nbands; b++) {
        int64_t k_lo = (int64_t)ceil(bands[b].f_lo_hz / df);
        int64_t k_hi = (int64_t)floor(bands[b].f_hi_hz / df);
        if (k_lo < 1) k_lo = 1;
        if (k_hi > (int64_t)n / 2 - 1) k_hi = (int64_t)n / 2 - 1;
        double acc = 0.0;
        for (int64_t k = k_lo; k <= k_hi; k++) {
            double re = work[2 * k], im = work[2 * k + 1];
            acc += re * re + im * im;
        }
        power[b] += 2.0 * acc / ((double)n * w_sq);
    }
    return ALGAOPS_OK;
}

AlgaopsStatus features_band_rms(const int16_t *xyz, uint32_t n, int axis,
                                double g_per_lsb, double fs_hz,
                                const FeatureBand *bands, int nbands,
                                float *work, double *out_rms)
{
    if (!xyz || !bands || !work || !out_rms) return ALGAOPS_ERR_NULL_PTR;
    if (axis < 0 || axis > 3 || !(g_per_lsb > 0.0)) return ALGAOPS_ERR_RANGE;
    if (!features_spectral_supported(fs_hz, n, bands, nbands, 1u, NULL, 0)) {
        return ALGAOPS_ERR_RANGE;
    }
    double power[ALGA_MAX_BANDS] = { 0.0, 0.0, 0.0, 0.0 };
    int a0 = axis == 3 ? 0 : axis;
    int a1 = axis == 3 ? 2 : axis;
    for (int a = a0; a <= a1; a++) {
        AlgaopsStatus s = band_power_axis(xyz, n, a, g_per_lsb, fs_hz,
                                          bands, nbands, work, power);
        if (s != ALGAOPS_OK) return s;
    }
    for (int b = 0; b < nbands; b++) out_rms[b] = sqrt(power[b] > 0.0 ? power[b] : 0.0);
    return ALGAOPS_OK;
}

/* =========================================================================
 * v2.1: Physics-based spectral summary + AC kurtosis & crest factor
 * ========================================================================= */

static void compute_axis_fft(const int16_t *xyz, uint32_t n, int axis,
                             double mean_counts, double g_per_lsb,
                             float *work, double *out_w_sq)
{
    double w_sq = 0.0;
    for (uint32_t i = 0; i < n; i++) {
        double w = 0.5 - 0.5 * cos(2.0 * ALGAOPS_PI * (double)i / (double)n);
        double v = ((double)xyz[(size_t)i * 3u + (size_t)axis] - mean_counts) * g_per_lsb;
        work[2u * i]      = (float)(v * w);
        work[2u * i + 1u] = 0.0f;
        w_sq += w * w;
    }
    *out_w_sq = w_sq;
    (void)features_fft(work, n);
}

static double bin_power(const float *work, uint32_t k, double scale)
{
    double re = (double)work[2u * k];
    double im = (double)work[2u * k + 1u];
    return (re * re + im * im) * scale;
}

static void mark_band_bins(uint8_t *bitset, uint32_t k_lo, uint32_t k_hi)
{
    for (uint32_t k = k_lo; k <= k_hi; k++) {
        bitset[k >> 3] = (uint8_t)(bitset[k >> 3] | (uint8_t)(1u << (k & 7u)));
    }
}

static bool is_bin_marked(const uint8_t *bitset, uint32_t k)
{
    return (bitset[k >> 3] & (uint8_t)(1u << (k & 7u))) != 0u;
}

static void band_range(double f_center, double df, uint32_t hw, uint32_t k_max,
                       uint32_t *out_lo, uint32_t *out_hi, bool *out_ok)
{
    if (!(f_center > 0.0) || !(df > 0.0)) { *out_ok = false; return; }
    long k_c = (long)llround(f_center / df);
    if (k_c < 1L || k_c > (long)k_max) { *out_ok = false; return; }
    long lo = k_c - (long)hw;
    long hi = k_c + (long)hw;
    if (lo < 1L) lo = 1L;
    if (hi > (long)k_max) hi = (long)k_max;
    *out_lo = (uint32_t)lo;
    *out_hi = (uint32_t)hi;
    *out_ok = (lo <= hi);
}

static double median_float(float *arr, uint32_t count)
{
    if (count == 0u) return 0.0;
    /* Insertion sort on compact search buffer (<= 256 bins) */
    for (uint32_t i = 1u; i < count; i++) {
        float key = arr[i];
        uint32_t j = i;
        while (j > 0u && arr[j - 1u] > key) {
            arr[j] = arr[j - 1u];
            j--;
        }
        arr[j] = key;
    }
    if (count & 1u) return (double)arr[count / 2u];
    return 0.5 * ((double)arr[count / 2u - 1u] + (double)arr[count / 2u]);
}

AlgaopsStatus features_spectral_summary(const int16_t *xyz, uint32_t n,
                                        double g_per_lsb, double fs_hz,
                                        const AlgaSpectralConfig *cfg,
                                        float *work, AlgaSpectral *out)
{
    if (!xyz || !cfg || !work || !out) return ALGAOPS_ERR_NULL_PTR;
    memset(out, 0, sizeof(*out));
    out->f1_hz  = (double)NAN;
    out->abpf_g = (double)NAN;

    if (!is_pow2(n) || n < 64u || n > FEATURES_MAX_FFT) return ALGAOPS_ERR_RANGE;
    if (!(g_per_lsb > 0.0) || !isfinite(g_per_lsb))     return ALGAOPS_ERR_RANGE;
    if (!(fs_hz > 0.0)     || !isfinite(fs_hz))         return ALGAOPS_ERR_RANGE;
    if (!(cfg->f1_min_hz > 0.0) || !(cfg->f1_max_hz > cfg->f1_min_hz)) return ALGAOPS_ERR_RANGE;

    /* 1. Time-domain per-axis means, kurtosis (in double), and exact crest factor */
    double mean_c[3] = { 0.0, 0.0, 0.0 };
    for (uint32_t i = 0u; i < n; i++) {
        mean_c[0] += (double)xyz[(size_t)i * 3u + 0u];
        mean_c[1] += (double)xyz[(size_t)i * 3u + 1u];
        mean_c[2] += (double)xyz[(size_t)i * 3u + 2u];
    }
    for (int a = 0; a < 3; a++) mean_c[a] /= (double)n;

    double m2[3] = { 0.0, 0.0, 0.0 };
    double m4[3] = { 0.0, 0.0, 0.0 };
    double max_mag = 0.0;
    for (uint32_t i = 0u; i < n; i++) {
        double vx = ((double)xyz[(size_t)i * 3u + 0u] - mean_c[0]) * g_per_lsb;
        double vy = ((double)xyz[(size_t)i * 3u + 1u] - mean_c[1]) * g_per_lsb;
        double vz = ((double)xyz[(size_t)i * 3u + 2u] - mean_c[2]) * g_per_lsb;
        double v2x = vx * vx, v2y = vy * vy, v2z = vz * vz;
        m2[0] += v2x; m4[0] += v2x * v2x;
        m2[1] += v2y; m4[1] += v2y * v2y;
        m2[2] += v2z; m4[2] += v2z * v2z;
        double mag = sqrt(v2x + v2y + v2z);
        if (mag > max_mag) max_mag = mag;
    }
    double var_tot = 0.0;
    double kurt_num = 0.0;
    for (int a = 0; a < 3; a++) {
        double v2 = m2[a] / (double)n;
        double v4 = m4[a] / (double)n;
        var_tot += v2;
        if (v2 > 1e-18) {
            kurt_num += v2 * (v4 / (v2 * v2));
        }
    }
    double rms_mag = sqrt(var_tot > 0.0 ? var_tot : 0.0);
    out->kurtosis = (var_tot > 1e-18) ? (kurt_num / var_tot) : 0.0;
    out->crest    = (rms_mag > 1e-12) ? (max_mag / rms_mag)  : 0.0;

    /* 2. Pass 1: find 1x shaft peak in [f1_min_hz, f1_max_hz], plus HF, 2xLF, total */
    double df = fs_hz / (double)n;
    double f_safe_max = 0.4 * fs_hz;
    uint32_t k_max = (uint32_t)floor(f_safe_max / df);
    if (k_max >= n / 2u) k_max = n / 2u - 1u;
    if (k_max < 2u) return ALGAOPS_ERR_RANGE;

    uint32_t k_s_lo = (uint32_t)ceil(cfg->f1_min_hz / df);
    uint32_t k_s_hi = (uint32_t)floor(cfg->f1_max_hz / df);
    if (k_s_lo < 1u) k_s_lo = 1u;
    if (k_s_hi > k_max) k_s_hi = k_max;
    uint32_t s_cnt = (k_s_hi >= k_s_lo) ? (k_s_hi - k_s_lo + 1u) : 0u;
    if (s_cnt > 256u) {
        s_cnt = 256u;
        k_s_hi = k_s_lo + s_cnt - 1u;
    }

    float p_search[256];
    float p_sort[256];
    for (uint32_t i = 0u; i < s_cnt; i++) p_search[i] = 0.0f;

    uint32_t k_hf_lo = (uint32_t)ceil(cfg->hf_lo_hz / df);
    if (k_hf_lo < 1u) k_hf_lo = 1u;

    uint32_t k_2lf_lo = 0u, k_2lf_hi = 0u;
    bool ok_2lf = false;
    band_range(2.0 * cfg->line_hz, df, cfg->harm_halfwidth_bins, k_max,
               &k_2lf_lo, &k_2lf_hi, &ok_2lf);

    double p_hf = 0.0, p_2lf = 0.0, p_total = 0.0;
    for (int a = 0; a < 3; a++) {
        double w_sq = 0.0;
        compute_axis_fft(xyz, n, a, mean_c[a], g_per_lsb, work, &w_sq);
        double scale = 2.0 / ((double)n * w_sq);
        for (uint32_t k = 1u; k <= k_max; k++) {
            double pk = bin_power(work, k, scale);
            p_total += pk;
            if (k >= k_hf_lo) p_hf += pk;
            if (ok_2lf && k >= k_2lf_lo && k <= k_2lf_hi) p_2lf += pk;
            if (s_cnt > 0u && k >= k_s_lo && k <= k_s_hi) {
                p_search[k - k_s_lo] += (float)pk;
            }
        }
    }
    out->hf_g   = sqrt(p_hf  > 0.0 ? p_hf  : 0.0);
    out->a2lf_g = sqrt(p_2lf > 0.0 ? p_2lf : 0.0);

    /* Locate peak in p_search and check SNR against median */
    double f1 = (double)NAN;
    bool f1_valid = false;
    if (s_cnt >= 3u) {
        uint32_t best_idx = 0u;
        float best_val = p_search[0];
        for (uint32_t i = 0u; i < s_cnt; i++) {
            p_sort[i] = p_search[i];
            if (p_search[i] > best_val) {
                best_val = p_search[i];
                best_idx = i;
            }
        }
        double med = median_float(p_sort, s_cnt);
        double snr = (med > 1e-24) ? ((double)best_val / med) : ((best_val > 1e-18f) ? 1e9 : 0.0);
        if (snr >= cfg->f1_min_snr && best_val > 1e-18f) {
            double k_peak = (double)(k_s_lo + best_idx);
            /* 3-bin parabolic peak interpolation on log/sqrt amplitude */
            if (best_idx > 0u && best_idx + 1u < s_cnt) {
                double y_m = sqrt((double)p_search[best_idx - 1u] + 1e-30);
                double y_0 = sqrt((double)p_search[best_idx]      + 1e-30);
                double y_p = sqrt((double)p_search[best_idx + 1u] + 1e-30);
                double denom = y_m - 2.0 * y_0 + y_p;
                if (fabs(denom) > 1e-18) {
                    double delta = 0.5 * (y_m - y_p) / denom;
                    if (delta > -0.5 && delta < 0.5) k_peak += delta;
                }
            }
            f1 = k_peak * df;
            f1_valid = true;
            out->f1_hz = f1;
            out->flags |= ALGA_SPEC_F1_VALID;
            if (fabs(2.0 * f1 - 2.0 * cfg->line_hz) < 2.0 * df) {
                out->flags |= ALGA_SPEC_2X_LF_AMBIGUOUS;
            }
        } else {
            out->flags |= ALGA_SPEC_LOW_SNR;
        }
    } else {
        out->flags |= ALGA_SPEC_LOW_SNR;
    }

    if (!f1_valid) {
        /* Without a valid 1x shaft peak, all energy outside 2*line is non-sync */
        double ns = (p_total > 1e-24) ? ((p_total - p_2lf) / p_total) : 0.0;
        if (ns < 0.0) ns = 0.0;
        if (ns > 1.0) ns = 1.0;
        out->nonsync_ratio = ns;
        return ALGAOPS_OK;
    }

    /* 3. Pass 2: integrate harmonic bands + non-overlapping non-sync ratio */
    uint32_t hw = cfg->harm_halfwidth_bins;
    uint32_t k1_lo = 0u, k1_hi = 0u, k2_lo = 0u, k2_hi = 0u;
    uint32_t k3_lo = 0u, k3_hi = 0u, ksub_lo = 0u, ksub_hi = 0u;
    uint32_t kbpf_lo = 0u, kbpf_hi = 0u;
    bool ok1 = false, ok2 = false, ok3 = false, ok_sub = false, ok_bpf = false;

    band_range(1.0 * f1, df, hw, k_max, &k1_lo, &k1_hi, &ok1);
    band_range(2.0 * f1, df, hw, k_max, &k2_lo, &k2_hi, &ok2);
    band_range(3.0 * f1, df, hw, k_max, &k3_lo, &k3_hi, &ok3);
    band_range(0.5 * f1, df, hw, k_max, &ksub_lo, &ksub_hi, &ok_sub);
    if (cfg->impeller_blades > 0u) {
        double f_bpf = (double)cfg->impeller_blades * f1;
        if (f_bpf <= f_safe_max) {
            band_range(f_bpf, df, hw, k_max, &kbpf_lo, &kbpf_hi, &ok_bpf);
        }
    }

    /* Bitset of harmonic bins up to FEATURES_MAX_FFT/2 (256 bytes on stack) */
    uint8_t harm_bits[FEATURES_MAX_FFT / 16u];
    uint8_t hi_harm_bits[FEATURES_MAX_FFT / 16u];
    memset(harm_bits, 0, sizeof(harm_bits));
    memset(hi_harm_bits, 0, sizeof(hi_harm_bits));

    if (ok1)    mark_band_bins(harm_bits, k1_lo, k1_hi);
    if (ok2)    mark_band_bins(harm_bits, k2_lo, k2_hi);
    if (ok3)    mark_band_bins(harm_bits, k3_lo, k3_hi);
    if (ok_sub) mark_band_bins(harm_bits, ksub_lo, ksub_hi);
    if (ok_2lf) mark_band_bins(harm_bits, k_2lf_lo, k_2lf_hi);
    if (ok_bpf) mark_band_bins(harm_bits, kbpf_lo, kbpf_hi);

    for (uint32_t h = 4u; h <= 12u; h++) {
        double fh = (double)h * f1;
        if (fh > f_safe_max) break;
        uint32_t kh_lo = 0u, kh_hi = 0u;
        bool ok_h = false;
        band_range(fh, df, hw, k_max, &kh_lo, &kh_hi, &ok_h);
        if (ok_h) {
            mark_band_bins(harm_bits, kh_lo, kh_hi);
            mark_band_bins(hi_harm_bits, kh_lo, kh_hi);
        }
    }

    double p1[3] = { 0.0, 0.0, 0.0 };
    double p2[3] = { 0.0, 0.0, 0.0 };
    double p3 = 0.0, pharm = 0.0, psub = 0.0, pbpf = 0.0, p_nonsync = 0.0;

    for (int a = 0; a < 3; a++) {
        double w_sq = 0.0;
        compute_axis_fft(xyz, n, a, mean_c[a], g_per_lsb, work, &w_sq);
        double scale = 2.0 / ((double)n * w_sq);
        for (uint32_t k = 1u; k <= k_max; k++) {
            double pk = bin_power(work, k, scale);
            if (ok1 && k >= k1_lo && k <= k1_hi) p1[a] += pk;
            if (ok2 && k >= k2_lo && k <= k2_hi) p2[a] += pk;
            if (ok3 && k >= k3_lo && k <= k3_hi) p3 += pk;
            if (ok_sub && k >= ksub_lo && k <= ksub_hi) psub += pk;
            if (ok_bpf && k >= kbpf_lo && k <= kbpf_hi) pbpf += pk;
            if (is_bin_marked(hi_harm_bits, k)) pharm += pk;
            if (!is_bin_marked(harm_bits, k))   p_nonsync += pk;
        }
    }

    for (int a = 0; a < 3; a++) {
        out->a1x_g[a] = sqrt(p1[a] > 0.0 ? p1[a] : 0.0);
        out->a2x_g[a] = sqrt(p2[a] > 0.0 ? p2[a] : 0.0);
    }
    out->a3x_g   = sqrt(p3    > 0.0 ? p3    : 0.0);
    out->aharm_g = sqrt(pharm > 0.0 ? pharm : 0.0);
    out->asub_g  = sqrt(psub  > 0.0 ? psub  : 0.0);
    if (ok_bpf) {
        out->abpf_g = sqrt(pbpf > 0.0 ? pbpf : 0.0);
        out->flags |= ALGA_SPEC_BPF_VALID;
    }
    double ns = (p_total > 1e-24) ? (p_nonsync / p_total) : 0.0;
    if (ns < 0.0) ns = 0.0;
    if (ns > 1.0) ns = 1.0;
    out->nonsync_ratio = ns;
    return ALGAOPS_OK;
}
