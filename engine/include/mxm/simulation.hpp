// MXM Market Lab — simulasi Monte Carlo (4 model) dan generator seri pasar:
//   0 GBM · 1 GARCH(1,1) · 2 Bootstrap blok stasioner (Politis–Romano) · 3 Merton jump-diffusion
// Generator data: Brownian bridge heteroskedastik yang dipaksa melewati titik jangkar
// terverifikasi, serta model faktor (beta pasar + idiosinkratik GARCH + lompatan).
#pragma once
#include "models.hpp"
#include "rng.hpp"

namespace mxm::sim {

enum Model : u32 { GBM = 0, GARCH = 1, BOOTSTRAP = 2, JUMP = 3 };

struct McParams {
  u32 model;
  f64 S0, mu_d, sigma_d;                 // drift & vol harian (log)
  f64 g_omega, g_alpha, g_beta, var0;    // GARCH
  const f64* hist; usize n_hist;         // return log historis (bootstrap)
  f64 j_lambda_d, j_mu, j_sigma;         // lompatan
  usize horizon, paths;
  u32 seed;
  f64 target, stop;                      // level harga (0 = abaikan)
};

// Statistik keluaran (urutan tetap; didokumentasikan di README & engine.js)
enum McStat : u32 {
  MC_MEAN, MC_MEDIAN, MC_P05, MC_P95, MC_PROB_LOSS, MC_PROB_GAIN10, MC_PROB_LOSS20,
  MC_PROB_TARGET, MC_PROB_STOP, MC_PROB_TARGET_FIRST, MC_EXP_RET, MC_VAR95, MC_CVAR95,
  MC_AVG_MAXDD, MC_HIST_LO, MC_HIST_HI, MC_MU_ANN, MC_SIGMA_ANN, MC_COUNT
};

// bands: (horizon+1) × 7 kuantil [5,10,25,50,75,90,95]; mean: horizon+1;
// samples: n_samples × (horizon+1); hist: bins; stats: MC_COUNT.
inline void montecarlo(const McParams& P, f64* bands, f64* mean_path, f64* samples, usize n_samples,
                       f64* hist, usize bins, f64* stats) {
  const usize H = P.horizon, N = P.paths, W = H + 1;
  f64* paths = alloc<f64>(N * W);  // tata letak kolom-mayor: paths[t*N + p]
  Rng rng;
  rng.seed(((u64)P.seed << 32) ^ 0xA5A5A5A5ULL ^ (u64)P.model);

  // bootstrap: return historis didemean lalu diberi drift target
  f64 hist_mean = 0;
  if (P.model == BOOTSTRAP && P.n_hist > 0) hist_mean = st::mean(P.hist, P.n_hist);
  const f64 jump_comp = P.j_lambda_d * (m::exp(P.j_mu + 0.5 * P.j_sigma * P.j_sigma) - 1.0);

  usize hit_t = 0, hit_s = 0, t_first = 0;
  f64 sum_mdd = 0;
  for (usize p = 0; p < N; ++p) {
    f64 x = m::log(P.S0);
    f64 h = P.var0 > 0 ? P.var0 : P.sigma_d * P.sigma_d;
    f64 eps_prev = 0;
    usize bidx = P.n_hist ? rng.below((u32)P.n_hist) : 0;
    bool got_t = false, got_s = false, first_is_t = false;
    f64 peak = P.S0, mdd = 0;
    paths[p] = P.S0;
    for (usize t = 1; t <= H; ++t) {
      f64 dx;
      switch (P.model) {
        case GARCH: {
          // langkah pertama memakai σ²_{t+1} hasil estimasi; berikutnya rekursi GARCH
          if (t > 1) h = P.g_omega + P.g_alpha * eps_prev * eps_prev + P.g_beta * h;
          const f64 e = m::sqrt(h) * rng.normal();
          eps_prev = e;
          dx = P.mu_d - 0.5 * h + e;
          break;
        }
        case BOOTSTRAP: {
          if (P.n_hist == 0) { dx = P.mu_d - 0.5 * P.sigma_d * P.sigma_d + P.sigma_d * rng.normal(); break; }
          if (rng.uniform() < 0.2) bidx = rng.below((u32)P.n_hist);  // panjang blok rata-rata 5
          else bidx = (bidx + 1) % P.n_hist;
          dx = P.hist[bidx] - hist_mean + P.mu_d - 0.5 * P.sigma_d * P.sigma_d;
          break;
        }
        case JUMP: {
          const f64 sd = P.sigma_d;
          dx = P.mu_d - 0.5 * sd * sd - jump_comp + sd * rng.normal();
          const u32 k = rng.poisson(P.j_lambda_d);
          for (u32 j = 0; j < k; ++j) dx += P.j_mu + P.j_sigma * rng.normal();
          break;
        }
        default:
          dx = P.mu_d - 0.5 * P.sigma_d * P.sigma_d + P.sigma_d * rng.normal();
      }
      x += dx;
      const f64 S = m::exp(x);
      paths[t * N + p] = S;
      peak = max(peak, S);
      mdd = min(mdd, S / peak - 1.0);
      if (P.target > 0 && !got_t && S >= P.target) { got_t = true; if (!got_s) first_is_t = true; }
      if (P.stop > 0 && !got_s && S <= P.stop) { got_s = true; }
    }
    hit_t += got_t; hit_s += got_s; t_first += first_is_t;
    sum_mdd += mdd;
  }

  // kuantil per langkah
  constexpr f64 qs[7] = {0.05, 0.10, 0.25, 0.50, 0.75, 0.90, 0.95};
  f64* colbuf = alloc<f64>(N);
  for (usize t = 0; t < W; ++t) {
    f64 s = 0;
    for (usize p = 0; p < N; ++p) { colbuf[p] = paths[t * N + p]; s += colbuf[p]; }
    mean_path[t] = s / (f64)N;
    sort(colbuf, N);
    for (usize q = 0; q < 7; ++q) bands[t * 7 + q] = quantile_sorted(colbuf, N, qs[q]);
  }
  // colbuf kini = distribusi terminal terurut
  for (usize sidx = 0; sidx < n_samples && sidx < N; ++sidx)
    for (usize t = 0; t < W; ++t) samples[sidx * W + t] = paths[t * N + sidx];

  const f64* term = colbuf;
  const f64 lo = quantile_sorted(term, N, 0.005), hi = quantile_sorted(term, N, 0.995);
  fill(hist, bins, 0.0);
  const f64 bw = (hi - lo) / (f64)bins;
  usize loss = 0, g10 = 0, l20 = 0;
  f64 tail = 0;
  usize ktail = 0;
  const f64 q05 = quantile_sorted(term, N, 0.05);
  for (usize p = 0; p < N; ++p) {
    const f64 v = term[p];
    if (bw > 0 && v >= lo && v <= hi) {
      usize b = (usize)((v - lo) / bw);
      if (b >= bins) b = bins - 1;
      hist[b] += 1.0;
    }
    if (v < P.S0) ++loss;
    if (v >= P.S0 * 1.10) ++g10;
    if (v <= P.S0 * 0.80) ++l20;
    if (v <= q05) { tail += v; ++ktail; }
  }
  const f64 inv = 1.0 / (f64)N;
  stats[MC_MEAN] = mean_path[H];
  stats[MC_MEDIAN] = quantile_sorted(term, N, 0.5);
  stats[MC_P05] = q05;
  stats[MC_P95] = quantile_sorted(term, N, 0.95);
  stats[MC_PROB_LOSS] = (f64)loss * inv;
  stats[MC_PROB_GAIN10] = (f64)g10 * inv;
  stats[MC_PROB_LOSS20] = (f64)l20 * inv;
  stats[MC_PROB_TARGET] = P.target > 0 ? (f64)hit_t * inv : kNaN;
  stats[MC_PROB_STOP] = P.stop > 0 ? (f64)hit_s * inv : kNaN;
  stats[MC_PROB_TARGET_FIRST] = (P.target > 0) ? (f64)t_first * inv : kNaN;
  stats[MC_EXP_RET] = mean_path[H] / P.S0 - 1.0;
  stats[MC_VAR95] = 1.0 - q05 / P.S0;
  stats[MC_CVAR95] = ktail ? 1.0 - (tail / (f64)ktail) / P.S0 : kNaN;
  stats[MC_AVG_MAXDD] = sum_mdd * inv;
  stats[MC_HIST_LO] = lo;
  stats[MC_HIST_HI] = hi;
  stats[MC_MU_ANN] = P.mu_d * 252.0;
  stats[MC_SIGMA_ANN] = P.sigma_d * m::sqrt(252.0);
}

// ---------------------------------------------------------------------------
// Generator data
// ---------------------------------------------------------------------------

// Jalur harga yang melewati semua jangkar (idx menaik, idx[0]=0, idx[na-1]=n-1).
// Inovasi GARCH-like memberi clustering volatilitas; bridge menjaga titik jangkar tepat.
// common (opsional): guncangan normal baku bersama per tanggal → korelasi lintas aset ≈ ρ_i·ρ_j.
// Amplitudo deviasi bridge diskalakan min(1, √(25/span)) agar segmen panjang tidak
// menciptakan puncak/lembah baru yang tak terverifikasi.
inline void bridge(const f64* a_idx, const f64* a_val, usize na, usize n, f64 vol_d, f64 ga, f64 gb, u32 seed,
                   const f64* common, f64 rho, f64* out) {
  if (n == 0 || na == 0) return;
  Rng rng;
  rng.seed(((u64)seed << 20) ^ 0xB71D6EULL);
  f64* W = alloc<f64>(n);
  W[0] = 0;
  const f64 w0 = vol_d * vol_d * (1.0 - ga - gb);
  f64 hv = vol_d * vol_d, e = 0;
  const f64 r = clamp(rho, -0.99, 0.99), q = m::sqrt(1.0 - r * r);
  for (usize i = 1; i < n; ++i) {
    hv = w0 + ga * e * e + gb * hv;
    f64 z = rng.normal();
    if (common && finite(common[i])) z = r * common[i] + q * z;
    e = m::sqrt(hv) * z;
    W[i] = W[i - 1] + e;
  }
  for (usize k = 0; k + 1 < na; ++k) {
    const usize t0 = (usize)a_idx[k], t1 = (usize)a_idx[k + 1];
    const f64 y0 = m::log(a_val[k]), y1 = m::log(a_val[k + 1]);
    const f64 span = (f64)(t1 - t0);
    const f64 amp = span > 25.0 ? m::sqrt(25.0 / span) : 1.0;
    for (usize i = t0; i <= t1 && i < n; ++i) {
      const f64 f = span > 0 ? (f64)(i - t0) / span : 0.0;
      const f64 br = (W[i] - W[t0]) - f * (W[t1] - W[t0]);
      out[i] = m::exp(y0 + f * (y1 - y0) + amp * br);
    }
  }
  if (na == 1) for (usize i = 0; i < n; ++i) out[i] = a_val[0] * m::exp(W[i]);
}

// OHLCV sintetis dari seri close: gap pembukaan kecil, rentang intrahari ~ vol,
// volume berkorelasi dengan |return| (efek volume–volatilitas).
inline void ohlcv(const f64* c, usize n, f64 vol_d, f64 base_vol, u32 seed, f64* o, f64* h, f64* l, f64* v) {
  Rng rng;
  rng.seed(((u64)seed << 24) ^ 0x0C1EULL);
  for (usize i = 0; i < n; ++i) {
    const f64 prev = i ? c[i - 1] : c[0];
    const f64 op = prev * m::exp(0.18 * vol_d * rng.normal());
    const f64 hi_ = max(op, c[i]) * m::exp(m::fabs(rng.normal()) * 0.45 * vol_d);
    const f64 lo_ = min(op, c[i]) * m::exp(-m::fabs(rng.normal()) * 0.45 * vol_d);
    o[i] = op; h[i] = hi_; l[i] = lo_;
    const f64 rr = i ? m::fabs(m::log(c[i] / prev)) / (vol_d + 1e-12) : 1.0;
    v[i] = base_vol * m::exp(0.25 * rng.normal() + 0.35 * min(rr, 4.0));
  }
}

// Model faktor: r_t = α + β·r_m,t + ε_t (GARCH) + lompatan; harga awal S0.
inline void factor_path(const f64* mkt, usize n, f64 S0, f64 beta, f64 alpha_ann, f64 idio_ann, f64 jl_ann,
                        f64 jmu, f64 jsd, f64 ga, f64 gb, f64 ppy, u32 seed, f64* out) {
  Rng rng;
  rng.seed(((u64)seed << 28) ^ 0xFAC7ULL);
  const f64 iv = idio_ann / m::sqrt(ppy);
  const f64 w0 = iv * iv * (1.0 - ga - gb);
  f64 hv = iv * iv, e = 0;
  const f64 ad = alpha_ann / ppy, jl = jl_ann / ppy;
  out[0] = S0;
  for (usize i = 1; i < n; ++i) {
    const f64 rm = (finite(mkt[i]) && finite(mkt[i - 1]) && mkt[i - 1] > 0) ? m::log(mkt[i] / mkt[i - 1]) : 0.0;
    hv = w0 + ga * e * e + gb * hv;
    e = m::sqrt(hv) * rng.normal();
    f64 r = ad + beta * rm + e - 0.5 * hv;
    const u32 k = rng.poisson(jl);
    for (u32 j = 0; j < k; ++j) r += jmu + jsd * rng.normal();
    out[i] = out[i - 1] * m::exp(r);
  }
}

}  // namespace mxm::sim
