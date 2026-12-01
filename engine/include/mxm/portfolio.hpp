// MXM Market Lab — konstruksi portofolio long-only:
// kovarians sampel / Ledoit–Wolf (2004), equal weight, minimum variance,
// maximum Sharpe, risk parity (ERC, coordinate descent), frontier efisien,
// dan awan portofolio acak (Dirichlet) untuk visualisasi.
#pragma once
#include "rng.hpp"
#include "stats.hpp"

namespace mxm::pf {

// Tata letak keluaran (offset dalam f64) — dihitung identik di engine.js.
struct Layout {
  usize mu, vol, corr, cov, w, stats, rc, dr, frontier, cloud, total;
};
inline Layout layout(usize k, usize nf, usize nr) {
  Layout L{};
  usize o = 0;
  L.mu = o; o += k;
  L.vol = o; o += k;
  L.corr = o; o += k * k;
  L.cov = o; o += k * k;
  L.w = o; o += 4 * k;         // EW, MinVar, MaxSharpe, RiskParity
  L.stats = o; o += 4 * 3;     // ret, vol, sharpe
  L.rc = o; o += 4 * k;        // kontribusi risiko (proporsi)
  L.dr = o; o += 4;            // diversification ratio
  L.frontier = o; o += nf * 2; // vol, ret
  L.cloud = o; o += nr * 3;    // vol, ret, sharpe
  L.total = o;
  return L;
}

inline f64 quad(const f64* S, const f64* w, usize k) {
  f64 s = 0;
  for (usize i = 0; i < k; ++i) {
    f64 r = 0;
    for (usize j = 0; j < k; ++j) r += S[i * k + j] * w[j];
    s += w[i] * r;
  }
  return s;
}
inline f64 dot(const f64* a, const f64* b, usize k) {
  f64 s = 0;
  for (usize i = 0; i < k; ++i) s += a[i] * b[i];
  return s;
}

// Projected gradient (FISTA) untuk min ½w'Σw − λ μ'w pada simplex.
inline void solve_mv(const f64* S, const f64* mu, usize k, f64 lam, f64 L, f64* w) {
  f64* y = alloc<f64>(k);
  f64* g = alloc<f64>(k);
  f64* wn = alloc<f64>(k);
  f64* tmp = alloc<f64>(k);
  f64* scr = alloc<f64>(k);
  for (usize i = 0; i < k; ++i) { w[i] = 1.0 / (f64)k; y[i] = w[i]; }
  f64 t = 1.0;
  const f64 step = 1.0 / L;
  for (int it = 0; it < 4000; ++it) {
    for (usize i = 0; i < k; ++i) {
      f64 s = 0;
      for (usize j = 0; j < k; ++j) s += S[i * k + j] * y[j];
      g[i] = s - lam * mu[i];
      tmp[i] = y[i] - step * g[i];
    }
    project_simplex(wn, tmp, k, scr);
    const f64 tn = 0.5 * (1.0 + m::sqrt(1.0 + 4.0 * t * t));
    f64 diff = 0;
    for (usize i = 0; i < k; ++i) {
      const f64 d = wn[i] - w[i];
      diff += d * d;
      y[i] = wn[i] + ((t - 1.0) / tn) * d;
      w[i] = wn[i];
    }
    t = tn;
    if (diff < 1e-22) break;
  }
}

// Risk parity (ERC) — coordinate descent Griveau-Billion, Richard & Roncalli (2013).
inline void risk_parity(const f64* S, usize k, f64* w) {
  f64* y = alloc<f64>(k);
  for (usize i = 0; i < k; ++i) y[i] = 1.0 / m::sqrt(max(S[i * k + i], 1e-18));
  const f64 b = 1.0 / (f64)k;
  for (int it = 0; it < 500; ++it) {
    f64 change = 0;
    for (usize i = 0; i < k; ++i) {
      f64 c = 0;
      for (usize j = 0; j < k; ++j) if (j != i) c += S[i * k + j] * y[j];
      const f64 a = S[i * k + i];
      const f64 yi = (-c + m::sqrt(c * c + 4.0 * a * b)) / (2.0 * a);
      change += m::fabs(yi - y[i]);
      y[i] = yi;
    }
    if (change < 1e-14) break;
  }
  f64 s = 0;
  for (usize i = 0; i < k; ++i) s += y[i];
  for (usize i = 0; i < k; ++i) w[i] = y[i] / s;
}

// Ledoit–Wolf (2004) menuju identitas berskala, pada return terdemean.
inline void ledoit_wolf(const f64* X, usize k, usize T, f64* S /* in: sampel 1/T, out: shrunk */) {
  f64 mtr = 0;
  for (usize i = 0; i < k; ++i) mtr += S[i * k + i];
  mtr /= (f64)k;
  f64 d2 = 0;
  for (usize i = 0; i < k; ++i)
    for (usize j = 0; j < k; ++j) { const f64 d = S[i * k + j] - (i == j ? mtr : 0.0); d2 += d * d; }
  d2 /= (f64)k;
  f64 b2 = 0;
  for (usize t = 0; t < T; ++t) {
    f64 acc = 0;
    for (usize i = 0; i < k; ++i)
      for (usize j = 0; j < k; ++j) { const f64 d = X[i * T + t] * X[j * T + t] - S[i * k + j]; acc += d * d; }
    b2 += acc / (f64)k;
  }
  b2 /= (f64)T * (f64)T;
  b2 = min(b2, d2);
  const f64 delta = d2 > 0 ? b2 / d2 : 0.0;
  for (usize i = 0; i < k; ++i)
    for (usize j = 0; j < k; ++j) S[i * k + j] = (1.0 - delta) * S[i * k + j] + (i == j ? delta * mtr : 0.0);
}

// R: k×T return sederhana (baris = aset). Keluaran ditulis menurut Layout.
inline void optimize(const f64* R, usize k, usize T, f64 rf, f64 ppy, bool shrink, usize nr, usize nf, u32 seed,
                     f64* out) {
  const Layout Lo = layout(k, nf, nr);
  for (usize i = 0; i < Lo.total; ++i) out[i] = kNaN;
  if (k == 0 || T < 10) return;
  f64* X = alloc<f64>(k * T);
  f64* mu = out + Lo.mu;
  for (usize i = 0; i < k; ++i) {
    const f64 mi = st::mean(R + i * T, T);
    mu[i] = mi * ppy;
    for (usize t = 0; t < T; ++t) X[i * T + t] = R[i * T + t] - mi;
  }
  f64* S = out + Lo.cov;
  for (usize i = 0; i < k; ++i)
    for (usize j = 0; j <= i; ++j) {
      f64 s = 0;
      for (usize t = 0; t < T; ++t) s += X[i * T + t] * X[j * T + t];
      S[i * k + j] = S[j * k + i] = s / (f64)T;
    }
  if (shrink) ledoit_wolf(X, k, T, S);
  // skala ke tahunan & ddof=1
  const f64 sc = ppy * (f64)T / (f64)(T - 1);
  for (usize i = 0; i < k * k; ++i) S[i] *= sc;
  for (usize i = 0; i < k; ++i) out[Lo.vol + i] = m::sqrt(S[i * k + i]);
  for (usize i = 0; i < k; ++i)
    for (usize j = 0; j < k; ++j)
      out[Lo.corr + i * k + j] = S[i * k + j] / (out[Lo.vol + i] * out[Lo.vol + j]);

  const f64 Lmax = 2.0 * max_eigen(S, k) + 1e-12;  // gradient Lipschitz untuk ½·2Σ
  f64* W = out + Lo.w;
  // 0 EW
  for (usize i = 0; i < k; ++i) W[i] = 1.0 / (f64)k;
  // 1 MinVar
  solve_mv(S, mu, k, 0.0, Lmax / 2.0, W + k);
  // 3 Risk parity
  risk_parity(S, k, W + 3 * k);

  // frontier: sapuan λ
  f64* fw = alloc<f64>(k);
  f64 avg_var = 0, avg_mu = 0;
  for (usize i = 0; i < k; ++i) { avg_var += S[i * k + i]; avg_mu += m::fabs(mu[i]); }
  avg_var /= (f64)k; avg_mu = avg_mu / (f64)k + 1e-9;
  f64 best_sh = -kInf;
  f64* best_w = W + 2 * k;
  for (usize i = 0; i < k; ++i) best_w[i] = W[k + i];
  for (usize f = 0; f < nf; ++f) {
    const f64 u = nf > 1 ? (f64)f / (f64)(nf - 1) : 0.0;
    const f64 lam = f == 0 ? 0.0 : (avg_var / avg_mu) * m::pow(10.0, -2.0 + 4.5 * u);
    solve_mv(S, mu, k, lam, Lmax / 2.0, fw);
    const f64 v = m::sqrt(max(quad(S, fw, k), 0.0)), r = dot(mu, fw, k);
    out[Lo.frontier + 2 * f] = v;
    out[Lo.frontier + 2 * f + 1] = r;
    const f64 sh = v > 0 ? (r - rf) / v : -kInf;
    if (sh > best_sh) { best_sh = sh; for (usize i = 0; i < k; ++i) best_w[i] = fw[i]; }
  }
  // 2 MaxSharpe: penyempurnaan dengan projected gradient ascent pada rasio Sharpe
  {
    f64* g = alloc<f64>(k);
    f64* cand = alloc<f64>(k);
    f64* scr = alloc<f64>(k);
    f64* Sw = alloc<f64>(k);
    f64 step = 0.05;
    for (int it = 0; it < 3000 && step > 1e-7; ++it) {
      const f64 v2 = quad(S, best_w, k), v = m::sqrt(max(v2, 1e-18)), ex = dot(mu, best_w, k) - rf;
      for (usize i = 0; i < k; ++i) {
        f64 s = 0;
        for (usize j = 0; j < k; ++j) s += S[i * k + j] * best_w[j];
        Sw[i] = s;
      }
      for (usize i = 0; i < k; ++i) g[i] = mu[i] / v - ex * Sw[i] / (v * v2);
      for (usize i = 0; i < k; ++i) cand[i] = best_w[i] + step * g[i];
      project_simplex(cand, cand, k, scr);
      const f64 cv = m::sqrt(max(quad(S, cand, k), 1e-18));
      const f64 csh = (dot(mu, cand, k) - rf) / cv;
      if (csh > best_sh + 1e-13) { best_sh = csh; for (usize i = 0; i < k; ++i) best_w[i] = cand[i]; step *= 1.2; }
      else step *= 0.5;
    }
  }
  // statistik, kontribusi risiko, rasio diversifikasi
  for (usize p = 0; p < 4; ++p) {
    const f64* w = W + p * k;
    const f64 v2 = quad(S, w, k), v = m::sqrt(max(v2, 0.0)), r = dot(mu, w, k);
    out[Lo.stats + p * 3 + 0] = r;
    out[Lo.stats + p * 3 + 1] = v;
    out[Lo.stats + p * 3 + 2] = v > 0 ? (r - rf) / v : kNaN;
    f64 wsig = 0;
    for (usize i = 0; i < k; ++i) {
      f64 s = 0;
      for (usize j = 0; j < k; ++j) s += S[i * k + j] * w[j];
      out[Lo.rc + p * k + i] = v2 > 0 ? w[i] * s / v2 : kNaN;
      wsig += w[i] * out[Lo.vol + i];
    }
    out[Lo.dr + p] = v > 0 ? wsig / v : kNaN;
  }
  // awan acak: campuran Dirichlet(1) dan Dirichlet(0.35) (lebih terkonsentrasi)
  Rng rng;
  rng.seed(((u64)seed << 16) ^ 0xC10DULL);
  f64* rw = alloc<f64>(k);
  for (usize s = 0; s < nr; ++s) {
    const f64 a = (s & 1) ? 0.35 : 1.0;
    f64 tot = 0;
    for (usize i = 0; i < k; ++i) { rw[i] = a == 1.0 ? rng.exponential() : rng.gamma(a); tot += rw[i]; }
    for (usize i = 0; i < k; ++i) rw[i] /= tot;
    const f64 v = m::sqrt(max(quad(S, rw, k), 0.0)), r = dot(mu, rw, k);
    out[Lo.cloud + 3 * s] = v;
    out[Lo.cloud + 3 * s + 1] = r;
    out[Lo.cloud + 3 * s + 2] = v > 0 ? (r - rf) / v : kNaN;
  }
}

}  // namespace mxm::pf
