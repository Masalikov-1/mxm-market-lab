// MXM Market Lab — model volatilitas & rezim:
//   • GARCH(1,1) MLE dengan variance targeting (Nelder–Mead pada parameter tertransformasi)
//   • EWMA RiskMetrics (λ = 0.94)
//   • HMM Gaussian 2-rezim (Baum–Welch dengan skala, forward–backward)
//   • Estimasi lompatan (jump) berbasis ambang robust (MAD)
#pragma once
#include "stats.hpp"

namespace mxm::model {

// ------------------------------- GARCH(1,1) --------------------------------
struct Garch {
  f64 omega, alpha, beta, mu, loglik, var_next, long_run_var;
  bool ok;
};

inline f64 garch_nll(const f64* e, usize n, f64 omega, f64 a, f64 b, f64 h0) {
  f64 h = h0, nll = 0.0;
  for (usize i = 0; i < n; ++i) {
    if (!(h > 0)) return 1e300;
    nll += m::LOG_SQRT2PI + 0.5 * (m::log(h) + e[i] * e[i] / h);
    h = omega + a * e[i] * e[i] + b * h;
  }
  return nll;
}

// condvar_out (opsional, panjang n): varians kondisional untuk tiap observasi.
inline Garch garch_fit(const f64* r, usize n, f64* condvar_out) {
  Garch g{kNaN, kNaN, kNaN, kNaN, kNaN, kNaN, kNaN, false};
  if (n < 30) return g;
  const f64 mu = st::mean(r, n);
  f64* e = alloc<f64>(n);
  for (usize i = 0; i < n; ++i) e[i] = r[i] - mu;
  const f64 vl = st::var(e, n);
  if (!(vl > 0)) return g;
  constexpr f64 PMAX = 0.9995;
  auto unpack = [&](const f64* x, f64& a, f64& b, f64& w) {
    const f64 p = PMAX * m::sigmoid(x[0]);
    const f64 s = m::sigmoid(x[1]);
    a = p * s; b = p * (1.0 - s); w = vl * (1.0 - p);
  };
  auto obj = [&](const f64* x) -> f64 {
    f64 a, b, w;
    unpack(x, a, b, w);
    return garch_nll(e, n, w, a, b, vl);
  };
  // multi-start untuk ketahanan
  const f64 starts[3][2] = {{0.98, 0.08}, {0.90, 0.15}, {0.995, 0.04}};
  f64 best[2] = {0, 0};
  f64 bestv = kInf;
  for (const auto& s0 : starts) {
    f64 x[2] = {m::logit(s0[0] / PMAX), m::logit(s0[1])};
    const f64 v = nelder_mead<2>(obj, x, 0.6, 600, 1e-11);
    if (v < bestv) { bestv = v; best[0] = x[0]; best[1] = x[1]; }
  }
  f64 a, b, w;
  unpack(best, a, b, w);
  g.omega = w; g.alpha = a; g.beta = b; g.mu = mu;
  g.loglik = -bestv;
  g.long_run_var = vl;
  f64 h = vl;
  for (usize i = 0; i < n; ++i) {
    if (condvar_out) condvar_out[i] = h;
    h = w + a * e[i] * e[i] + b * h;
  }
  g.var_next = h;
  g.ok = finite(bestv);
  return g;
}

// Prakiraan varians h langkah ke depan: σ²_{t+k} = VL + (α+β)^{k-1}(σ²_{t+1} − VL)
inline void garch_forecast(const Garch& g, usize h, f64* out_var) {
  const f64 p = g.alpha + g.beta;
  const f64 vl = (p < 1.0) ? g.omega / (1.0 - p) : g.long_run_var;
  f64 pk = 1.0;
  for (usize k = 0; k < h; ++k) { out_var[k] = vl + pk * (g.var_next - vl); pk *= p; }
}

// ------------------------------- EWMA --------------------------------------
inline f64 ewma_var(const f64* r, usize n, f64 lambda, f64* out) {
  if (n == 0) return kNaN;
  const usize seed = min<usize>(n, 20);
  f64 v = 0;
  for (usize i = 0; i < seed; ++i) v += r[i] * r[i];
  v /= (f64)seed;
  for (usize i = 0; i < n; ++i) {
    if (out) out[i] = v;
    v = lambda * v + (1.0 - lambda) * r[i] * r[i];
  }
  return v;
}

// ------------------------------- HMM 2-rezim -------------------------------
struct Hmm {
  f64 mu[2], sd[2], P[2][2], pi[2], loglik;
  int bull;  // indeks rezim "tenang/naik"
  bool ok;
};

inline f64 npdf(f64 x, f64 mu, f64 sd) {
  const f64 z = (x - mu) / sd;
  return m::exp(-0.5 * z * z) / (sd * m::SQRT2PI);
}

// prob_bull_out (opsional, n): probabilitas terhaluskan rezim bull.
inline Hmm hmm2_fit(const f64* r, usize n, u32 iters, f64* prob_bull_out) {
  Hmm H{};
  H.ok = false;
  H.bull = 0;
  if (n < 40) return H;
  const st::Moments mo = st::moments(r, n);
  const f64 s = mo.sd, mu = mo.mean;
  H.mu[0] = mu + 0.10 * s; H.sd[0] = 0.70 * s;   // tenang
  H.mu[1] = mu - 0.25 * s; H.sd[1] = 1.60 * s;   // bergejolak
  H.P[0][0] = 0.97; H.P[0][1] = 0.03; H.P[1][0] = 0.06; H.P[1][1] = 0.94;
  H.pi[0] = 0.6; H.pi[1] = 0.4;
  const f64 floor_sd = 0.05 * s + 1e-12;

  f64* al = alloc<f64>(2 * n);
  f64* be = alloc<f64>(2 * n);
  f64* sc = alloc<f64>(n);
  f64* ga = alloc<f64>(2 * n);
  f64 prev_ll = -kInf;

  for (u32 it = 0; it < iters; ++it) {
    // forward (skala)
    f64 ll = 0;
    for (usize t = 0; t < n; ++t) {
      f64 a0, a1;
      const f64 b0 = npdf(r[t], H.mu[0], H.sd[0]), b1 = npdf(r[t], H.mu[1], H.sd[1]);
      if (t == 0) { a0 = H.pi[0] * b0; a1 = H.pi[1] * b1; }
      else {
        const f64 p0 = al[2 * (t - 1)], p1 = al[2 * (t - 1) + 1];
        a0 = (p0 * H.P[0][0] + p1 * H.P[1][0]) * b0;
        a1 = (p0 * H.P[0][1] + p1 * H.P[1][1]) * b1;
      }
      f64 c = a0 + a1;
      if (!(c > 0)) c = 1e-300;
      sc[t] = c;
      al[2 * t] = a0 / c; al[2 * t + 1] = a1 / c;
      ll += m::log(c);
    }
    // backward
    be[2 * (n - 1)] = 1.0; be[2 * (n - 1) + 1] = 1.0;
    for (usize t = n - 1; t-- > 0;) {
      const f64 b0 = npdf(r[t + 1], H.mu[0], H.sd[0]), b1 = npdf(r[t + 1], H.mu[1], H.sd[1]);
      const f64 n0 = b0 * be[2 * (t + 1)], n1 = b1 * be[2 * (t + 1) + 1];
      be[2 * t] = (H.P[0][0] * n0 + H.P[0][1] * n1) / sc[t + 1];
      be[2 * t + 1] = (H.P[1][0] * n0 + H.P[1][1] * n1) / sc[t + 1];
    }
    // gamma & xi
    f64 xi[2][2] = {{0, 0}, {0, 0}};
    for (usize t = 0; t < n; ++t) {
      f64 g0 = al[2 * t] * be[2 * t], g1 = al[2 * t + 1] * be[2 * t + 1];
      const f64 z = g0 + g1;
      g0 /= z; g1 /= z;
      ga[2 * t] = g0; ga[2 * t + 1] = g1;
      if (t + 1 < n) {
        const f64 b0 = npdf(r[t + 1], H.mu[0], H.sd[0]), b1 = npdf(r[t + 1], H.mu[1], H.sd[1]);
        const f64 bn[2] = {b0 * be[2 * (t + 1)], b1 * be[2 * (t + 1) + 1]};
        f64 tmp[2][2], tot = 0;
        for (int i = 0; i < 2; ++i)
          for (int j = 0; j < 2; ++j) { tmp[i][j] = al[2 * t + i] * H.P[i][j] * bn[j]; tot += tmp[i][j]; }
        if (tot > 0)
          for (int i = 0; i < 2; ++i)
            for (int j = 0; j < 2; ++j) xi[i][j] += tmp[i][j] / tot;
      }
    }
    // M-step
    for (int i = 0; i < 2; ++i) {
      f64 sg = 0, sx = 0;
      for (usize t = 0; t < n; ++t) { sg += ga[2 * t + i]; sx += ga[2 * t + i] * r[t]; }
      if (sg < 1e-8) continue;
      const f64 mui = sx / sg;
      f64 sv = 0;
      for (usize t = 0; t < n; ++t) { const f64 d = r[t] - mui; sv += ga[2 * t + i] * d * d; }
      H.mu[i] = mui;
      H.sd[i] = max(m::sqrt(sv / sg), floor_sd);
      const f64 row = xi[i][0] + xi[i][1];
      if (row > 0) { H.P[i][0] = xi[i][0] / row; H.P[i][1] = xi[i][1] / row; }
      H.pi[i] = ga[i];
    }
    H.loglik = ll;
    if (m::fabs(ll - prev_ll) < 1e-8 * (1.0 + m::fabs(ll))) break;
    prev_ll = ll;
  }
  // Rezim "bull" = rasio μ/σ lebih tinggi (lebih tenang & lebih menguntungkan)
  const f64 q0 = H.mu[0] / H.sd[0], q1 = H.mu[1] / H.sd[1];
  H.bull = (q0 >= q1) ? 0 : 1;
  if (prob_bull_out)
    for (usize t = 0; t < n; ++t) prob_bull_out[t] = ga[2 * t + H.bull];
  H.ok = finite(H.loglik);
  return H;
}

// ------------------------------- Lompatan ----------------------------------
struct Jumps { f64 lambda_d, mu, sigma, diff_sd; usize count; };

inline Jumps detect_jumps(const f64* r, usize n, f64 k_sigma) {
  Jumps J{0, 0, 0, kNaN, 0};
  if (n < 30) return J;
  Span<f64> s = sorted_finite(r, n);
  const f64 med = quantile_sorted(s.ptr, s.len, 0.5);
  f64* dev = alloc<f64>(s.len);
  for (usize i = 0; i < s.len; ++i) dev[i] = m::fabs(s[i] - med);
  sort(dev, s.len);
  const f64 mad = quantile_sorted(dev, s.len, 0.5) * 1.4826;
  const f64 thr = k_sigma * mad;
  f64 sj = 0, sj2 = 0;
  f64* nj = alloc<f64>(n);
  usize cnt = 0, m0 = 0;
  for (usize i = 0; i < n; ++i) {
    if (m::fabs(r[i] - med) > thr) { sj += r[i]; sj2 += r[i] * r[i]; ++cnt; }
    else nj[m0++] = r[i];
  }
  J.count = cnt;
  J.lambda_d = (f64)cnt / (f64)n;
  if (cnt > 0) {
    J.mu = sj / (f64)cnt;
    J.sigma = cnt > 1 ? m::sqrt(max(sj2 / (f64)cnt - J.mu * J.mu, 0.0)) : m::fabs(J.mu) * 0.5;
  }
  J.diff_sd = st::sd(nj, m0);
  return J;
}

}  // namespace mxm::model
