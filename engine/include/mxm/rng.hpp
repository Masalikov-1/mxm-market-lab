// MXM Market Lab — generator bilangan acak deterministik (xoshiro256**).
#pragma once
#include "math.hpp"

namespace mxm {

struct Rng {
  u64 s[4];
  f64 spare;
  bool has_spare;

  static u64 splitmix(u64& x) {
    u64 z = (x += 0x9E3779B97F4A7C15ULL);
    z = (z ^ (z >> 30)) * 0xBF58476D1CE4E5B9ULL;
    z = (z ^ (z >> 27)) * 0x94D049BB133111EBULL;
    return z ^ (z >> 31);
  }
  static constexpr u64 rotl(u64 x, int k) { return (x << k) | (x >> (64 - k)); }

  void seed(u64 v) {
    u64 x = v ^ 0x6D584D2D4D41524BULL;  // "mXM-MARK"
    for (u64& w : s) w = splitmix(x);
    has_spare = false;
    spare = 0.0;
  }
  u64 next() {
    const u64 r = rotl(s[1] * 5, 7) * 9;
    const u64 t = s[1] << 17;
    s[2] ^= s[0]; s[3] ^= s[1]; s[1] ^= s[2]; s[0] ^= s[3];
    s[2] ^= t;
    s[3] = rotl(s[3], 45);
    return r;
  }
  // [0,1)
  f64 uniform() { return (f64)(next() >> 11) * 0x1.0p-53; }
  // (0,1)
  f64 uniform_open() { return ((f64)(next() >> 11) + 0.5) * 0x1.0p-53; }
  // integer di [0, n)
  u32 below(u32 n) { return (u32)(((next() >> 32) * (u64)n) >> 32); }

  // Normal baku — metode polar Marsaglia.
  f64 normal() {
    if (has_spare) { has_spare = false; return spare; }
    f64 u, v, q;
    do {
      u = 2.0 * uniform() - 1.0;
      v = 2.0 * uniform() - 1.0;
      q = u * u + v * v;
    } while (q >= 1.0 || q == 0.0);
    const f64 f = m::sqrt(-2.0 * m::log(q) / q);
    spare = v * f;
    has_spare = true;
    return u * f;
  }
  f64 exponential() { return -m::log(uniform_open()); }

  // Poisson (Knuth) — cukup untuk lambda kecil (intensitas lompatan harian).
  u32 poisson(f64 lam) {
    if (lam <= 0) return 0;
    const f64 L = m::exp(-lam);
    u32 k = 0;
    f64 p = 1.0;
    do { ++k; p *= uniform(); } while (p > L && k < 64);
    return k - 1;
  }

  // Gamma(a, 1) — Marsaglia & Tsang; a<1 via boosting.
  f64 gamma(f64 a) {
    if (a < 1.0) {
      const f64 g = gamma(a + 1.0);
      return g * m::pow(uniform_open(), 1.0 / a);
    }
    const f64 d = a - 1.0 / 3.0, c = 1.0 / m::sqrt(9.0 * d);
    for (;;) {
      f64 x, v;
      do { x = normal(); v = 1.0 + c * x; } while (v <= 0.0);
      v = v * v * v;
      const f64 u = uniform_open();
      if (u < 1.0 - 0.0331 * x * x * x * x) return d * v;
      if (m::log(u) < 0.5 * x * x + d * (1.0 - v + m::log(v))) return d * v;
    }
  }
};

}  // namespace mxm
