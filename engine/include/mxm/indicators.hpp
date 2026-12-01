// MXM Market Lab — indikator teknikal (konvensi TA-Lib / Wilder).
// Semua fungsi menulis ke buffer keluaran sepanjang n; titik pemanasan = NaN.
#pragma once
#include "stats.hpp"

namespace mxm::ta {

inline void sma(const f64* x, usize n, usize p, f64* out) {
  fill(out, n, kNaN);
  if (p == 0 || n < p) return;
  f64 s = 0;
  for (usize i = 0; i < n; ++i) {
    s += x[i];
    if (i >= p) s -= x[i - p];
    if (i + 1 >= p) out[i] = s / (f64)p;
  }
}

// EMA dengan benih SMA dari p nilai finite pertama (mulai pada indeks `start`).
inline void ema_from(const f64* x, usize n, usize p, usize start, f64* out) {
  for (usize i = 0; i < n; ++i) out[i] = kNaN;
  if (p == 0 || n < start + p) return;
  const f64 a = 2.0 / ((f64)p + 1.0);
  f64 s = 0;
  for (usize i = start; i < start + p; ++i) s += x[i];
  f64 e = s / (f64)p;
  out[start + p - 1] = e;
  for (usize i = start + p; i < n; ++i) { e = a * x[i] + (1.0 - a) * e; out[i] = e; }
}
inline void ema(const f64* x, usize n, usize p, f64* out) { ema_from(x, n, p, 0, out); }

// RSI Wilder.
inline void rsi(const f64* c, usize n, usize p, f64* out) {
  fill(out, n, kNaN);
  if (n <= p) return;
  f64 g = 0, l = 0;
  for (usize i = 1; i <= p; ++i) {
    const f64 d = c[i] - c[i - 1];
    if (d > 0) g += d; else l -= d;
  }
  g /= (f64)p; l /= (f64)p;
  auto val = [](f64 ag, f64 al) { return al == 0 ? (ag == 0 ? 50.0 : 100.0) : 100.0 - 100.0 / (1.0 + ag / al); };
  out[p] = val(g, l);
  for (usize i = p + 1; i < n; ++i) {
    const f64 d = c[i] - c[i - 1];
    const f64 up = d > 0 ? d : 0, dn = d < 0 ? -d : 0;
    g = (g * (f64)(p - 1) + up) / (f64)p;
    l = (l * (f64)(p - 1) + dn) / (f64)p;
    out[i] = val(g, l);
  }
}

inline void macd(const f64* c, usize n, usize fast, usize slow, usize sig, f64* line, f64* signal, f64* hist) {
  f64* ef = alloc<f64>(n);
  f64* es = alloc<f64>(n);
  ema(c, n, fast, ef);
  ema(c, n, slow, es);
  for (usize i = 0; i < n; ++i) line[i] = (finite(ef[i]) && finite(es[i])) ? ef[i] - es[i] : kNaN;
  ema_from(line, n, sig, slow - 1, signal);
  for (usize i = 0; i < n; ++i) hist[i] = (finite(line[i]) && finite(signal[i])) ? line[i] - signal[i] : kNaN;
}

// Bollinger: SMA ± k·σ populasi.
inline void bollinger(const f64* c, usize n, usize p, f64 k, f64* up, f64* mid, f64* lo) {
  sma(c, n, p, mid);
  for (usize i = 0; i < n; ++i) {
    if (!finite(mid[i])) { up[i] = lo[i] = kNaN; continue; }
    f64 ss = 0;
    for (usize j = i + 1 - p; j <= i; ++j) { const f64 d = c[j] - mid[i]; ss += d * d; }
    const f64 s = m::sqrt(ss / (f64)p);
    up[i] = mid[i] + k * s;
    lo[i] = mid[i] - k * s;
  }
}

inline f64 true_range(const f64* h, const f64* l, const f64* c, usize i) {
  if (i == 0) return h[0] - l[0];
  return max(h[i] - l[i], max(m::fabs(h[i] - c[i - 1]), m::fabs(l[i] - c[i - 1])));
}

inline void atr(const f64* h, const f64* l, const f64* c, usize n, usize p, f64* out) {
  fill(out, n, kNaN);
  if (n <= p) return;
  f64 s = 0;
  for (usize i = 1; i <= p; ++i) s += true_range(h, l, c, i);
  f64 a = s / (f64)p;
  out[p] = a;
  for (usize i = p + 1; i < n; ++i) { a = (a * (f64)(p - 1) + true_range(h, l, c, i)) / (f64)p; out[i] = a; }
}

inline void stochastic(const f64* h, const f64* l, const f64* c, usize n, usize kp, usize dp, f64* k, f64* d) {
  fill(k, n, kNaN);
  for (usize i = kp - 1; i < n; ++i) {
    f64 hh = h[i], ll = l[i];
    for (usize j = i + 1 - kp; j <= i; ++j) { hh = max(hh, h[j]); ll = min(ll, l[j]); }
    k[i] = hh > ll ? 100.0 * (c[i] - ll) / (hh - ll) : 50.0;
  }
  fill(d, n, kNaN);
  for (usize i = kp - 1 + dp - 1; i < n; ++i) {
    f64 s = 0;
    for (usize j = i + 1 - dp; j <= i; ++j) s += k[j];
    d[i] = s / (f64)dp;
  }
}

// ADX / DMI Wilder.
inline void adx(const f64* h, const f64* l, const f64* c, usize n, usize p, f64* adx_out, f64* pdi, f64* mdi) {
  fill(adx_out, n, kNaN); fill(pdi, n, kNaN); fill(mdi, n, kNaN);
  if (n < 2 * p + 1) return;
  f64 str = 0, spdm = 0, smdm = 0;
  f64* dx = alloc<f64>(n);
  fill(dx, n, kNaN);
  for (usize i = 1; i < n; ++i) {
    const f64 upm = h[i] - h[i - 1], dnm = l[i - 1] - l[i];
    const f64 pdm = (upm > dnm && upm > 0) ? upm : 0;
    const f64 mdm = (dnm > upm && dnm > 0) ? dnm : 0;
    const f64 tr = true_range(h, l, c, i);
    if (i <= p) {
      str += tr; spdm += pdm; smdm += mdm;
      if (i < p) continue;
    } else {
      str = str - str / (f64)p + tr;
      spdm = spdm - spdm / (f64)p + pdm;
      smdm = smdm - smdm / (f64)p + mdm;
    }
    const f64 pd = str > 0 ? 100.0 * spdm / str : 0, md = str > 0 ? 100.0 * smdm / str : 0;
    pdi[i] = pd; mdi[i] = md;
    dx[i] = (pd + md) > 0 ? 100.0 * m::fabs(pd - md) / (pd + md) : 0;
  }
  f64 a = 0;
  for (usize i = p; i < 2 * p; ++i) a += dx[i];
  a /= (f64)p;
  adx_out[2 * p - 1] = a;
  for (usize i = 2 * p; i < n; ++i) { a = (a * (f64)(p - 1) + dx[i]) / (f64)p; adx_out[i] = a; }
}

inline void obv(const f64* c, const f64* v, usize n, f64* out) {
  if (n == 0) return;
  out[0] = 0;
  for (usize i = 1; i < n; ++i) {
    const f64 vv = finite(v[i]) ? v[i] : 0;
    out[i] = out[i - 1] + (c[i] > c[i - 1] ? vv : (c[i] < c[i - 1] ? -vv : 0));
  }
}

}  // namespace mxm::ta
