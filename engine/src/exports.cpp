// MXM Market Lab — antarmuka ekspor WebAssembly (C ABI).
// Konvensi: semua array adalah f64 di linear memory; JS mengalokasikan lewat
// mxm_alloc setelah mxm_reset, mengisi data, memanggil fungsi, lalu menyalin hasil.
#include "mxm/analysis.hpp"
#include "mxm/portfolio.hpp"
#include "mxm/simulation.hpp"
#include "mxm/valuation.hpp"

#define MXM_EXPORT(name) extern "C" __attribute__((export_name(#name))) __attribute__((visibility("default")))

using namespace mxm;

// ------------------------------- memori ------------------------------------
MXM_EXPORT(mxm_version) u32 mxm_version() { return 10400; }  // 1.4.0
MXM_EXPORT(mxm_reset) void mxm_reset() { mem::reset(); }
MXM_EXPORT(mxm_alloc) void* mxm_alloc(u32 bytes) { return mem::alloc(bytes); }
MXM_EXPORT(mxm_heap_used) u32 mxm_heap_used() { return (u32)mem::used(); }

// ------------------------------- skema -------------------------------------
MXM_EXPORT(mxm_report_schema) const char* mxm_report_schema() { return kReportSchema; }
MXM_EXPORT(mxm_series_schema) const char* mxm_series_schema() { return kSeriesSchema; }
MXM_EXPORT(mxm_valuation_schema) const char* mxm_valuation_schema() { return val::kValSchema; }
MXM_EXPORT(mxm_report_count) u32 mxm_report_count() { return rep::COUNT; }
MXM_EXPORT(mxm_series_count) u32 mxm_series_count() { return ser::COUNT; }
MXM_EXPORT(mxm_valuation_count) u32 mxm_valuation_count() { return val::vf::COUNT; }
MXM_EXPORT(mxm_mc_stat_count) u32 mxm_mc_stat_count() { return sim::MC_COUNT; }
MXM_EXPORT(mxm_portfolio_size) u32 mxm_portfolio_size(u32 k, u32 nf, u32 nr) { return (u32)pf::layout(k, nf, nr).total; }

// ------------------------------- matematika (uji) --------------------------
MXM_EXPORT(mxm_exp) f64 mxm_exp(f64 x) { return m::exp(x); }
MXM_EXPORT(mxm_log) f64 mxm_log(f64 x) { return m::log(x); }
MXM_EXPORT(mxm_norm_cdf) f64 mxm_norm_cdf(f64 x) { return m::norm_cdf(x); }
MXM_EXPORT(mxm_norm_ppf) f64 mxm_norm_ppf(f64 p) { return m::norm_ppf(p); }

// ------------------------------- analisis ----------------------------------
MXM_EXPORT(mxm_analyze)
void mxm_analyze(const f64* o, const f64* h, const f64* l, const f64* c, const f64* v, u32 n, const f64* bench,
                 f64 rf, f64 ppy, f64* report, f64* series) {
  AnalyzeInput in{o, h, l, c, v, n, bench, rf, ppy};
  analyze(in, report, series);
}

MXM_EXPORT(mxm_beta)
void mxm_beta(const f64* a, const f64* b, u32 n, f64* out3) { beta_pair(a, b, n, out3); }

MXM_EXPORT(mxm_garch_forecast)
void mxm_garch_forecast(f64 omega, f64 alpha, f64 beta, f64 var_next, f64 lr_var, u32 h, f64 ppy, f64* out_vol_ann) {
  model::Garch g{omega, alpha, beta, 0, 0, var_next, lr_var, true};
  model::garch_forecast(g, h, out_vol_ann);
  const f64 s = m::sqrt(ppy);
  for (u32 i = 0; i < h; ++i) out_vol_ann[i] = m::sqrt(max(out_vol_ann[i], 0.0)) * s;
}

// Histogram + PDF normal pembanding (fit μ, σ dari data).
MXM_EXPORT(mxm_histogram)
void mxm_histogram(const f64* x, u32 n, u32 bins, f64 lo, f64 hi, f64* counts, f64* normal_pdf) {
  fill(counts, bins, 0.0);
  const f64 bw = (hi - lo) / (f64)bins;
  f64 s = 0, s2 = 0;
  u32 k = 0;
  for (u32 i = 0; i < n; ++i) {
    if (!finite(x[i])) continue;
    s += x[i]; s2 += x[i] * x[i]; ++k;
    if (x[i] < lo || x[i] > hi || !(bw > 0)) continue;
    u32 b = (u32)((x[i] - lo) / bw);
    if (b >= bins) b = bins - 1;
    counts[b] += 1.0;
  }
  if (normal_pdf && k > 1) {
    const f64 mu = s / k, sd = m::sqrt(max(s2 / k - mu * mu, 1e-30) * k / (k - 1));
    for (u32 b = 0; b < bins; ++b) {
      const f64 xc = lo + (b + 0.5) * bw;
      normal_pdf[b] = (f64)k * bw * model::npdf(xc, mu, sd);  // dalam satuan hitungan
    }
  }
}

// ------------------------------- Monte Carlo -------------------------------
MXM_EXPORT(mxm_montecarlo)
void mxm_montecarlo(u32 model_id, f64 S0, f64 mu_d, f64 sigma_d, f64 g_omega, f64 g_alpha, f64 g_beta, f64 var0,
                    const f64* hist, u32 n_hist, f64 j_lambda_d, f64 j_mu, f64 j_sigma, u32 horizon, u32 paths,
                    u32 seed, f64 target, f64 stop, f64* bands, f64* mean_path, f64* samples, u32 n_samples,
                    f64* hist_out, u32 bins, f64* stats) {
  sim::McParams P{model_id, S0, mu_d, sigma_d, g_omega, g_alpha, g_beta, var0, hist, n_hist,
                  j_lambda_d, j_mu, j_sigma, horizon, paths, seed, target, stop};
  sim::montecarlo(P, bands, mean_path, samples, n_samples, hist_out, bins, stats);
}

// ------------------------------- Portofolio --------------------------------
MXM_EXPORT(mxm_portfolio)
void mxm_portfolio(const f64* R, u32 k, u32 T, f64 rf, f64 ppy, u32 shrink, u32 n_random, u32 n_frontier, u32 seed,
                   f64* out) {
  pf::optimize(R, k, T, rf, ppy, shrink != 0, n_random, n_frontier, seed, out);
}

// ------------------------------- Valuasi -----------------------------------
MXM_EXPORT(mxm_valuation)
void mxm_valuation(f64 price, f64 eps, f64 bvps, f64 dps, f64 g1, u32 years, f64 g_term, f64 r, f64 fcf_conv,
                   f64 bond_y, f64* out, f64* sens, u32 grid, f64 r_step, f64 g_step) {
  val::Inputs in{price, eps, bvps, dps, g1, years, g_term, r, fcf_conv, bond_y};
  val::valuate(in, out, sens, grid, r_step, g_step);
}

// ------------------------------- Generator data ----------------------------
MXM_EXPORT(mxm_bridge)
void mxm_bridge(const f64* a_idx, const f64* a_val, u32 na, u32 n, f64 vol_d, f64 ga, f64 gb, u32 seed,
                const f64* common, f64 rho, f64* out) {
  sim::bridge(a_idx, a_val, na, n, vol_d, ga, gb, seed, common, rho, out);
}

MXM_EXPORT(mxm_ohlcv)
void mxm_ohlcv(const f64* c, u32 n, f64 vol_d, f64 base_vol, u32 seed, f64* o, f64* h, f64* l, f64* v) {
  sim::ohlcv(c, n, vol_d, base_vol, seed, o, h, l, v);
}

MXM_EXPORT(mxm_factor)
void mxm_factor(const f64* mkt, u32 n, f64 S0, f64 beta, f64 alpha_ann, f64 idio_ann, f64 jl_ann, f64 jmu, f64 jsd,
                f64 ga, f64 gb, f64 ppy, u32 seed, f64* out) {
  sim::factor_path(mkt, n, S0, beta, alpha_ann, idio_ann, jl_ann, jmu, jsd, ga, gb, ppy, seed, out);
}
