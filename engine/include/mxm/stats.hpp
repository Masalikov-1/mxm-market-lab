// MXM Market Lab — statistik deskriptif & inferensial.
#pragma once
#include "algo.hpp"

namespace mxm::st {

inline f64 mean(const f64* x, usize n) {
  if (n == 0) return kNaN;
  f64 s = 0.0;
  for (usize i = 0; i < n; ++i) s += x[i];
  return s / (f64)n;
}

// Varians sampel (ddof = 1), algoritma dua-lintasan.
inline f64 var(const f64* x, usize n) {
  if (n < 2) return kNaN;
  const f64 mu = mean(x, n);
  f64 s = 0.0, c = 0.0;
  for (usize i = 0; i < n; ++i) { const f64 d = x[i] - mu; s += d * d; c += d; }
  return (s - c * c / (f64)n) / (f64)(n - 1);
}
inline f64 sd(const f64* x, usize n) { return m::sqrt(var(x, n)); }

struct Moments { f64 mean, sd, skew, kurt, jb, jb_p; };

// Skewness & excess kurtosis populasi (setara scipy.stats default bias=True).
inline Moments moments(const f64* x, usize n) {
  Moments r{kNaN, kNaN, kNaN, kNaN, kNaN, kNaN};
  if (n < 4) return r;
  const f64 mu = mean(x, n);
  f64 m2 = 0, m3 = 0, m4 = 0;
  for (usize i = 0; i < n; ++i) {
    const f64 d = x[i] - mu, d2 = d * d;
    m2 += d2; m3 += d2 * d; m4 += d2 * d2;
  }
  m2 /= (f64)n; m3 /= (f64)n; m4 /= (f64)n;
  r.mean = mu;
  r.sd = sd(x, n);
  if (m2 <= 0) { r.skew = 0; r.kurt = 0; r.jb = 0; r.jb_p = 1; return r; }
  r.skew = m3 / (m2 * m::sqrt(m2));
  r.kurt = m4 / (m2 * m2) - 3.0;
  r.jb = (f64)n / 6.0 * (r.skew * r.skew + 0.25 * r.kurt * r.kurt);
  r.jb_p = m::exp(-0.5 * r.jb);  // survival chi-kuadrat df=2
  return r;
}

// Kovarians & korelasi pasangan, mengabaikan pasangan yang memuat NaN.
struct PairStats { f64 cov, corr, var_x, var_y, mean_x, mean_y; usize n; };
inline PairStats pair(const f64* x, const f64* y, usize n) {
  PairStats p{kNaN, kNaN, kNaN, kNaN, kNaN, kNaN, 0};
  f64 sx = 0, sy = 0;
  usize k = 0;
  for (usize i = 0; i < n; ++i) if (finite(x[i]) && finite(y[i])) { sx += x[i]; sy += y[i]; ++k; }
  if (k < 3) return p;
  const f64 mx = sx / (f64)k, my = sy / (f64)k;
  f64 cxx = 0, cyy = 0, cxy = 0;
  for (usize i = 0; i < n; ++i) if (finite(x[i]) && finite(y[i])) {
    const f64 dx = x[i] - mx, dy = y[i] - my;
    cxx += dx * dx; cyy += dy * dy; cxy += dx * dy;
  }
  p.n = k;
  p.mean_x = mx; p.mean_y = my;
  p.var_x = cxx / (f64)(k - 1);
  p.var_y = cyy / (f64)(k - 1);
  p.cov = cxy / (f64)(k - 1);
  p.corr = (cxx > 0 && cyy > 0) ? cxy / m::sqrt(cxx * cyy) : kNaN;
  return p;
}

// Autokorelasi lag-k.
inline f64 autocorr(const f64* x, usize n, usize lag) {
  if (n <= lag + 2) return kNaN;
  const f64 mu = mean(x, n);
  f64 num = 0, den = 0;
  for (usize i = 0; i < n; ++i) {
    const f64 d = x[i] - mu;
    den += d * d;
    if (i >= lag) num += d * (x[i - lag] - mu);
  }
  return den > 0 ? num / den : kNaN;
}

// Eksponen Hurst dengan analisis R/S (rescaled range).
inline f64 hurst(const f64* x, usize n) {
  if (n < 64) return kNaN;
  f64 lx[16], ly[16];
  usize pts = 0;
  for (usize w = 8; w <= n / 2 && pts < 16; w *= 2) {
    const usize chunks = n / w;
    f64 acc = 0;
    usize used = 0;
    for (usize c = 0; c < chunks; ++c) {
      const f64* s = x + c * w;
      const f64 mu = mean(s, w);
      f64 cum = 0, mn = 0, mx = 0, ss = 0;
      for (usize i = 0; i < w; ++i) {
        const f64 d = s[i] - mu;
        cum += d;
        mn = min(mn, cum);
        mx = max(mx, cum);
        ss += d * d;
      }
      const f64 sdv = m::sqrt(ss / (f64)w);
      if (sdv > 0) { acc += (mx - mn) / sdv; ++used; }
    }
    if (used > 0) { lx[pts] = m::log((f64)w); ly[pts] = m::log(acc / (f64)used); ++pts; }
  }
  if (pts < 3) return kNaN;
  const PairStats p = pair(lx, ly, pts);
  return p.cov / p.var_x;
}

}  // namespace mxm::st
