// MXM Market Lab — analisis aset lengkap dalam satu lintasan:
// kinerja, risiko, statistik distribusi, beta, indikator teknikal, GARCH, HMM,
// deteksi lompatan, dan Skor Prospek komposit yang transparan.
#pragma once
#include "indicators.hpp"
#include "models.hpp"

namespace mxm {

// Skema laporan: nama field diekspor ke JS sebagai string ber-NUL,
// sehingga urutan field tidak perlu diduplikasi secara manual di JavaScript.
#define MXM_REPORT_FIELDS(X)                                                                 \
  X(n_obs) X(last) X(prev) X(chg_1d) X(ret_1w) X(ret_1m) X(ret_3m) X(ret_6m) X(ret_all)      \
  X(cagr) X(vol_ann) X(vol_21d) X(vol_63d) X(ewma_vol)                                       \
  X(sharpe) X(sortino) X(calmar) X(omega) X(mdd) X(mdd_days) X(cur_dd) X(ulcer)              \
  X(var95_h) X(var99_h) X(cvar95_h) X(cvar99_h) X(var95_p) X(var95_cf)                       \
  X(mean_d) X(sd_d) X(skew) X(kurt) X(jb) X(jb_p) X(best_d) X(worst_d) X(win_rate)           \
  X(tail_ratio) X(acf1) X(hurst)                                                             \
  X(beta) X(alpha_ann) X(r2) X(corr_b) X(te) X(ir) X(up_cap) X(down_cap) X(n_bench)          \
  X(hi_52w) X(lo_52w) X(dist_hi) X(dist_lo)                                                  \
  X(sma20) X(sma50) X(sma200) X(dist_sma20) X(dist_sma50) X(dist_sma200) X(sma50_slope)      \
  X(golden) X(cross_age)                                                                     \
  X(rsi) X(macd) X(macd_sig) X(macd_hist) X(macd_hist_prev) X(adx) X(pdi) X(mdi)            \
  X(stoch_k) X(stoch_d) X(bb_pctb) X(bb_width) X(atr) X(atr_pct) X(obv_slope)                \
  X(g_omega) X(g_alpha) X(g_beta) X(g_persist) X(g_lr_vol) X(g_vol_now) X(g_halflife)        \
  X(g_ll) X(g_var_next) X(g_ok)                                                              \
  X(h_bull_prob) X(h_bull_mu) X(h_bull_vol) X(h_bear_mu) X(h_bear_vol) X(h_p_bb) X(h_p_ss)   \
  X(h_dur_bull) X(h_dur_bear) X(h_ok)                                                        \
  X(j_lambda) X(j_mu) X(j_sigma) X(j_diff_vol) X(j_count)                                    \
  X(s_trend) X(s_momentum) X(s_quality) X(s_resilience) X(s_volreg) X(s_regime) X(s_total)   \
  X(s_risk)

#define MXM_SERIES_FIELDS(X)                                                                 \
  X(ret) X(sma20) X(sma50) X(sma200) X(ema20) X(bb_up) X(bb_mid) X(bb_lo) X(rsi) X(macd)     \
  X(macd_sig) X(macd_hist) X(stoch_k) X(stoch_d) X(adx) X(pdi) X(mdi) X(atr) X(obv)          \
  X(drawdown) X(garch_vol) X(ewma_vol) X(roll_vol21) X(hmm_bull)

namespace rep {
#define MXM_ENUM(name) name,
enum Field : u32 { MXM_REPORT_FIELDS(MXM_ENUM) COUNT };
#undef MXM_ENUM
}  // namespace rep

namespace ser {
#define MXM_ENUM(name) name,
enum Field : u32 { MXM_SERIES_FIELDS(MXM_ENUM) COUNT };
#undef MXM_ENUM
}  // namespace ser

#define MXM_STR(name) #name "\0"
inline constexpr char kReportSchema[] = MXM_REPORT_FIELDS(MXM_STR) "\0";
inline constexpr char kSeriesSchema[] = MXM_SERIES_FIELDS(MXM_STR) "\0";
#undef MXM_STR

// Fungsi skala halus 0..100 berpusat di 50.
inline f64 smooth_score(f64 x, f64 scale) {
  if (!finite(x)) return 50.0;
  return 50.0 + 50.0 * m::tanh(x / scale);
}

struct AnalyzeInput {
  const f64 *o, *h, *l, *c, *v;  // OHLCV (v boleh nullptr)
  usize n;
  const f64* bench;  // harga benchmark sejajar (NaN bila kosong), boleh nullptr
  f64 rf;            // suku bunga bebas risiko tahunan (desimal)
  f64 ppy;           // periode per tahun (252 untuk harian)
};

inline f64 last_finite(const f64* x, usize n) {
  for (usize i = n; i-- > 0;) if (finite(x[i])) return x[i];
  return kNaN;
}

inline void analyze(const AnalyzeInput& in, f64* R, f64* S) {
  using namespace rep;
  const usize n = in.n;
  for (u32 i = 0; i < rep::COUNT; ++i) R[i] = kNaN;
  auto col = [&](ser::Field f) { return S + (usize)f * n; };
  for (usize i = 0; i < (usize)ser::COUNT * n; ++i) S[i] = kNaN;
  R[n_obs] = (f64)n;
  if (n < 3) return;
  const f64 *c = in.c, *h = in.h ? in.h : in.c, *l = in.l ? in.l : in.c;
  const f64 ppy = in.ppy > 0 ? in.ppy : 252.0;
  const f64 sq = m::sqrt(ppy);

  // ---------------- Return ----------------
  const usize nr = n - 1;
  f64* r = alloc<f64>(nr);   // simple
  f64* lr = alloc<f64>(nr);  // log
  for (usize i = 1; i < n; ++i) {
    r[i - 1] = c[i] / c[i - 1] - 1.0;
    lr[i - 1] = m::log(c[i] / c[i - 1]);
    col(ser::ret)[i] = r[i - 1];
  }
  auto ret_back = [&](usize k) { return n > k ? c[n - 1] / c[n - 1 - k] - 1.0 : kNaN; };
  R[last] = c[n - 1];
  R[prev] = c[n - 2];
  R[chg_1d] = ret_back(1);
  R[ret_1w] = ret_back(5);
  R[ret_1m] = ret_back(21);
  R[ret_3m] = ret_back(63);
  R[ret_6m] = ret_back(126);
  R[ret_all] = c[n - 1] / c[0] - 1.0;
  R[cagr] = m::pow(c[n - 1] / c[0], ppy / (f64)nr) - 1.0;

  const st::Moments mo = st::moments(r, nr);
  const f64 lsd = st::sd(lr, nr);
  R[vol_ann] = lsd * sq;
  R[mean_d] = mo.mean;
  R[sd_d] = mo.sd;
  R[skew] = mo.skew;
  R[kurt] = mo.kurt;
  R[jb] = mo.jb;
  R[jb_p] = mo.jb_p;
  if (nr >= 21) R[vol_21d] = st::sd(lr + nr - 21, 21) * sq;
  if (nr >= 63) R[vol_63d] = st::sd(lr + nr - 63, 63) * sq;
  {
    f64* rv = col(ser::roll_vol21);
    for (usize i = 21; i <= nr; ++i) rv[i] = st::sd(lr + i - 21, 21) * sq;
  }

  // Sharpe / Sortino (aritmetika, rf harian = rf/ppy)
  const f64 rfd = in.rf / ppy;
  R[sharpe] = mo.sd > 0 ? (mo.mean - rfd) / mo.sd * sq : kNaN;
  {
    f64 dd2 = 0, gp = 0, gn = 0;
    usize wins = 0;
    f64 best = -kInf, worst = kInf;
    for (usize i = 0; i < nr; ++i) {
      const f64 x = r[i] - rfd;
      if (x < 0) dd2 += x * x;
      if (r[i] > 0) { gp += r[i]; ++wins; } else gn -= r[i];
      best = max(best, r[i]); worst = min(worst, r[i]);
    }
    const f64 dsd = m::sqrt(dd2 / (f64)nr);
    R[sortino] = dsd > 0 ? (mo.mean - rfd) / dsd * sq : kNaN;
    R[omega] = gn > 0 ? gp / gn : kNaN;
    R[win_rate] = (f64)wins / (f64)nr;
    R[best_d] = best;
    R[worst_d] = worst;
  }
  R[acf1] = st::autocorr(r, nr, 1);
  R[hurst] = st::hurst(lr, nr);

  // ---------------- Drawdown ----------------
  {
    f64* dd = col(ser::drawdown);
    f64 peak = c[0], mdd_v = 0, ss = 0;
    usize peak_i = 0, longest = 0;
    for (usize i = 0; i < n; ++i) {
      if (c[i] >= peak) { peak = c[i]; longest = max(longest, i - peak_i); peak_i = i; }
      dd[i] = c[i] / peak - 1.0;
      mdd_v = min(mdd_v, dd[i]);
      ss += (dd[i] * 100.0) * (dd[i] * 100.0);
    }
    longest = max(longest, (n - 1) - peak_i);
    R[mdd] = mdd_v;
    R[mdd_days] = (f64)longest;
    R[cur_dd] = dd[n - 1];
    R[ulcer] = m::sqrt(ss / (f64)n);
    R[calmar] = mdd_v < 0 ? R[cagr] / -mdd_v : kNaN;
  }

  // ---------------- VaR / CVaR ----------------
  {
    Span<f64> s = sorted_finite(r, nr);
    const f64 q05 = quantile_sorted(s.ptr, s.len, 0.05), q01 = quantile_sorted(s.ptr, s.len, 0.01);
    const f64 q95 = quantile_sorted(s.ptr, s.len, 0.95);
    R[var95_h] = -q05;
    R[var99_h] = -q01;
    f64 a5 = 0, a1 = 0;
    usize k5 = 0, k1 = 0;
    for (usize i = 0; i < s.len; ++i) {
      if (s[i] <= q05) { a5 += s[i]; ++k5; }
      if (s[i] <= q01) { a1 += s[i]; ++k1; }
    }
    R[cvar95_h] = k5 ? -a5 / (f64)k5 : kNaN;
    R[cvar99_h] = k1 ? -a1 / (f64)k1 : kNaN;
    R[tail_ratio] = q05 < 0 ? m::fabs(q95) / m::fabs(q05) : kNaN;
    const f64 z = m::norm_ppf(0.05);
    R[var95_p] = -(mo.mean + z * mo.sd);
    const f64 S_ = mo.skew, K_ = mo.kurt;
    const f64 zcf = z + (z * z - 1.0) * S_ / 6.0 + (z * z * z - 3.0 * z) * K_ / 24.0 -
                    (2.0 * z * z * z - 5.0 * z) * S_ * S_ / 36.0;
    R[var95_cf] = -(mo.mean + zcf * mo.sd);
  }

  // ---------------- Benchmark ----------------
  if (in.bench) {
    f64* rb = alloc<f64>(nr);
    f64* ra = alloc<f64>(nr);
    for (usize i = 1; i < n; ++i) {
      const f64 b0 = in.bench[i - 1], b1 = in.bench[i];
      const bool ok = finite(b0) && finite(b1) && b0 > 0;
      rb[i - 1] = ok ? b1 / b0 - 1.0 : kNaN;
      ra[i - 1] = ok ? r[i - 1] : kNaN;
    }
    const st::PairStats p = st::pair(ra, rb, nr);
    R[n_bench] = (f64)p.n;
    if (p.n >= 20 && p.var_y > 0) {
      const f64 bta = p.cov / p.var_y;
      R[beta] = bta;
      R[alpha_ann] = (p.mean_x - bta * p.mean_y) * ppy;
      R[corr_b] = p.corr;
      R[r2] = p.corr * p.corr;
      f64 sd_ = 0, sa = 0, upa = 0, upb = 0, dna = 0, dnb = 0;
      usize k = 0, ku = 0, kd = 0;
      for (usize i = 0; i < nr; ++i) if (finite(ra[i]) && finite(rb[i])) {
        const f64 d = ra[i] - rb[i];
        sa += d; sd_ += d * d; ++k;
        if (rb[i] > 0) { upa += ra[i]; upb += rb[i]; ++ku; }
        if (rb[i] < 0) { dna += ra[i]; dnb += rb[i]; ++kd; }
      }
      const f64 md = sa / (f64)k;
      const f64 te_d = m::sqrt(max(sd_ / (f64)k - md * md, 0.0) * (f64)k / (f64)(k - 1));
      R[te] = te_d * sq;
      R[ir] = te_d > 0 ? md / te_d * sq : kNaN;
      R[up_cap] = (ku && upb != 0) ? (upa / (f64)ku) / (upb / (f64)ku) : kNaN;
      R[down_cap] = (kd && dnb != 0) ? (dna / (f64)kd) / (dnb / (f64)kd) : kNaN;
    }
  }

  // ---------------- 52 minggu ----------------
  {
    const usize w = min<usize>(n, 252);
    f64 hi = -kInf, lo = kInf;
    for (usize i = n - w; i < n; ++i) { hi = max(hi, h[i]); lo = min(lo, l[i]); }
    R[hi_52w] = hi; R[lo_52w] = lo;
    R[dist_hi] = c[n - 1] / hi - 1.0;
    R[dist_lo] = c[n - 1] / lo - 1.0;
  }

  // ---------------- Indikator ----------------
  ta::sma(c, n, 20, col(ser::sma20));
  ta::sma(c, n, 50, col(ser::sma50));
  ta::sma(c, n, 200, col(ser::sma200));
  ta::ema(c, n, 20, col(ser::ema20));
  ta::bollinger(c, n, 20, 2.0, col(ser::bb_up), col(ser::bb_mid), col(ser::bb_lo));
  ta::rsi(c, n, 14, col(ser::rsi));
  ta::macd(c, n, 12, 26, 9, col(ser::macd), col(ser::macd_sig), col(ser::macd_hist));
  ta::stochastic(h, l, c, n, 14, 3, col(ser::stoch_k), col(ser::stoch_d));
  ta::adx(h, l, c, n, 14, col(ser::adx), col(ser::pdi), col(ser::mdi));
  ta::atr(h, l, c, n, 14, col(ser::atr));
  if (in.v) ta::obv(c, in.v, n, col(ser::obv));

  const f64 px = c[n - 1];
  R[sma20] = col(ser::sma20)[n - 1];
  R[sma50] = col(ser::sma50)[n - 1];
  R[sma200] = col(ser::sma200)[n - 1];
  R[dist_sma20] = px / R[sma20] - 1.0;
  R[dist_sma50] = px / R[sma50] - 1.0;
  R[dist_sma200] = px / R[sma200] - 1.0;
  if (n > 70) {
    const f64 a = col(ser::sma50)[n - 1], b = col(ser::sma50)[n - 21];
    R[sma50_slope] = (finite(a) && finite(b)) ? a / b - 1.0 : kNaN;
  }
  if (finite(R[sma200])) {
    const f64* s50 = col(ser::sma50);
    const f64* s200 = col(ser::sma200);
    const bool g = s50[n - 1] > s200[n - 1];
    R[golden] = g ? 1.0 : 0.0;
    usize age = 0;
    for (usize i = n; i-- > 0;) {
      if (!finite(s200[i]) || ((s50[i] > s200[i]) != g)) break;
      ++age;
    }
    R[cross_age] = (f64)age;
  }
  R[rsi] = col(ser::rsi)[n - 1];
  R[macd] = col(ser::macd)[n - 1];
  R[macd_sig] = col(ser::macd_sig)[n - 1];
  R[macd_hist] = col(ser::macd_hist)[n - 1];
  R[macd_hist_prev] = col(ser::macd_hist)[n - 2];
  R[adx] = col(ser::adx)[n - 1];
  R[pdi] = col(ser::pdi)[n - 1];
  R[mdi] = col(ser::mdi)[n - 1];
  R[stoch_k] = col(ser::stoch_k)[n - 1];
  R[stoch_d] = col(ser::stoch_d)[n - 1];
  {
    const f64 up = col(ser::bb_up)[n - 1], lo = col(ser::bb_lo)[n - 1], mid = col(ser::bb_mid)[n - 1];
    R[bb_pctb] = up > lo ? (px - lo) / (up - lo) : kNaN;
    R[bb_width] = mid > 0 ? (up - lo) / mid : kNaN;
  }
  R[atr] = col(ser::atr)[n - 1];
  R[atr_pct] = R[atr] / px;
  if (in.v && n > 21) {
    const f64* ob = col(ser::obv);
    f64 vs = 0;
    for (usize i = n - 20; i < n; ++i) vs += finite(in.v[i]) ? in.v[i] : 0;
    R[obv_slope] = vs > 0 ? (ob[n - 1] - ob[n - 21]) / vs : kNaN;
  }

  // ---------------- GARCH / EWMA ----------------
  {
    f64* cv = alloc<f64>(nr);
    const model::Garch g = model::garch_fit(lr, nr, cv);
    if (g.ok) {
      f64* gv = col(ser::garch_vol);
      for (usize i = 0; i < nr; ++i) gv[i + 1] = m::sqrt(cv[i]) * sq;
      const f64 p = g.alpha + g.beta;
      R[g_omega] = g.omega; R[g_alpha] = g.alpha; R[g_beta] = g.beta; R[g_persist] = p;
      R[g_lr_vol] = m::sqrt(p < 1 ? g.omega / (1.0 - p) : g.long_run_var) * sq;
      R[g_vol_now] = m::sqrt(g.var_next) * sq;
      R[g_halflife] = (p > 0 && p < 1) ? m::log(0.5) / m::log(p) : kNaN;
      R[g_ll] = g.loglik;
      R[g_var_next] = g.var_next;
      R[g_ok] = 1.0;
    } else {
      R[g_ok] = 0.0;
    }
    f64* ev = alloc<f64>(nr);
    const f64 vnext = model::ewma_var(lr, nr, 0.94, ev);
    for (usize i = 0; i < nr; ++i) col(ser::ewma_vol)[i + 1] = m::sqrt(ev[i]) * sq;
    R[ewma_vol] = m::sqrt(vnext) * sq;
  }

  // ---------------- HMM ----------------
  {
    f64* pb = alloc<f64>(nr);
    const model::Hmm H = model::hmm2_fit(lr, nr, 200, pb);
    if (H.ok) {
      const int b = H.bull, s = 1 - H.bull;
      for (usize i = 0; i < nr; ++i) col(ser::hmm_bull)[i + 1] = pb[i];
      R[h_bull_prob] = pb[nr - 1];
      R[h_bull_mu] = H.mu[b] * ppy;
      R[h_bull_vol] = H.sd[b] * sq;
      R[h_bear_mu] = H.mu[s] * ppy;
      R[h_bear_vol] = H.sd[s] * sq;
      R[h_p_bb] = H.P[b][b];
      R[h_p_ss] = H.P[s][s];
      R[h_dur_bull] = H.P[b][b] < 1 ? 1.0 / (1.0 - H.P[b][b]) : kInf;
      R[h_dur_bear] = H.P[s][s] < 1 ? 1.0 / (1.0 - H.P[s][s]) : kInf;
      R[h_ok] = 1.0;
    } else {
      R[h_ok] = 0.0;
    }
  }

  // ---------------- Lompatan ----------------
  {
    const model::Jumps J = model::detect_jumps(lr, nr, 3.0);
    R[j_lambda] = J.lambda_d * ppy;
    R[j_mu] = J.mu;
    R[j_sigma] = J.sigma;
    R[j_diff_vol] = J.diff_sd * sq;
    R[j_count] = (f64)J.count;
  }

  // ---------------- Skor Prospek (0–100) ----------------
  {
    // Tren
    const f64 d200 = finite(R[dist_sma200]) ? R[dist_sma200] : R[dist_sma50];
    const f64 cross = (finite(R[sma50]) && finite(R[sma200])) ? R[sma50] / R[sma200] - 1.0 : kNaN;
    const f64 adx_w = finite(R[adx]) ? clamp(R[adx] / 40.0, 0.25, 1.0) : 0.5;
    const f64 di = (finite(R[pdi]) && finite(R[mdi])) ? R[pdi] - R[mdi] : 0.0;
    const f64 t_a = smooth_score(d200, 0.10);
    const f64 t_b = smooth_score(cross, 0.05);
    const f64 t_c = smooth_score(R[sma50_slope], 0.03);
    const f64 t_d = 50.0 + (smooth_score(di, 15.0) - 50.0) * adx_w;
    R[s_trend] = 0.35 * t_a + 0.20 * t_b + 0.25 * t_c + 0.20 * t_d;

    // Momentum (12-1 ala akademik dipendekkan: 6 bulan tanpa 1 minggu terakhir)
    const f64 m6 = n > 127 ? c[n - 6] / c[n - 127] - 1.0 : R[ret_all];
    const f64 m3 = R[ret_3m];
    f64 rs = 50.0;
    if (finite(R[rsi])) {
      const f64 x = R[rsi];
      if (x > 70) rs = 90.0 - (x - 70.0) * 2.0;
      else if (x >= 45) rs = 50.0 + (x - 45.0) * 1.6;
      else rs = 50.0 - (45.0 - x) * 1.4;
      rs = clamp(rs, 0.0, 100.0);
    }
    const f64 mh = (finite(R[macd_hist]) && R[atr] > 0) ? R[macd_hist] / R[atr] : 0.0;
    R[s_momentum] = 0.40 * smooth_score(m6, 0.15) + 0.25 * smooth_score(m3, 0.08) + 0.20 * rs +
                    0.15 * smooth_score(mh, 0.30);

    // Kualitas imbal hasil terhadap risiko
    R[s_quality] = 0.6 * smooth_score(R[sharpe], 0.8) + 0.4 * smooth_score(R[sortino], 1.2);

    // Ketahanan
    R[s_resilience] = 50.0 * (1.0 - clamp(-R[mdd] / 0.6, 0.0, 1.0)) +
                      30.0 * (1.0 - clamp(-R[cur_dd] / 0.4, 0.0, 1.0)) +
                      0.2 * smooth_score(-(R[cvar95_h] - 0.025), 0.015);

    // Rezim volatilitas (GARCH kini vs jangka panjang)
    const f64 ratio = (finite(R[g_vol_now]) && R[g_lr_vol] > 0) ? R[g_vol_now] / R[g_lr_vol]
                      : (finite(R[vol_21d]) && R[vol_ann] > 0 ? R[vol_21d] / R[vol_ann] : 1.0);
    R[s_volreg] = smooth_score(-(ratio - 1.0), 0.35);

    // Rezim HMM
    R[s_regime] = finite(R[h_bull_prob]) ? 100.0 * R[h_bull_prob] : 50.0;

    R[s_total] = 0.25 * R[s_trend] + 0.20 * R[s_momentum] + 0.20 * R[s_quality] +
                 0.15 * R[s_resilience] + 0.10 * R[s_volreg] + 0.10 * R[s_regime];

    // Skor Risiko (0 = rendah, 100 = sangat tinggi)
    const f64 kt = finite(R[kurt]) ? R[kurt] : 0.0;
    R[s_risk] = 35.0 * clamp(R[vol_ann] / 0.6, 0.0, 1.0) + 25.0 * clamp(R[cvar95_h] / 0.06, 0.0, 1.0) +
                20.0 * clamp(-R[mdd] / 0.6, 0.0, 1.0) + 10.0 * clamp(kt / 10.0, 0.0, 1.0) +
                10.0 * clamp((ratio - 0.6) / 1.2, 0.0, 1.0);
  }
}

// Beta, korelasi, dan jumlah observasi berpasangan dari dua seri harga sejajar.
inline void beta_pair(const f64* a, const f64* b, usize n, f64* out) {
  out[0] = out[1] = kNaN; out[2] = 0;
  if (n < 3) return;
  f64* ra = alloc<f64>(n - 1);
  f64* rb = alloc<f64>(n - 1);
  for (usize i = 1; i < n; ++i) {
    const bool ok = finite(a[i]) && finite(a[i - 1]) && finite(b[i]) && finite(b[i - 1]) && a[i - 1] > 0 && b[i - 1] > 0;
    ra[i - 1] = ok ? a[i] / a[i - 1] - 1.0 : kNaN;
    rb[i - 1] = ok ? b[i] / b[i - 1] - 1.0 : kNaN;
  }
  const st::PairStats p = st::pair(ra, rb, n - 1);
  if (p.n >= 20 && p.var_y > 0) { out[0] = p.cov / p.var_y; out[1] = p.corr; }
  out[2] = (f64)p.n;
}

}  // namespace mxm
