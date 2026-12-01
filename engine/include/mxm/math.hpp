// MXM Market Lab — fungsi matematika presisi ganda tanpa libm.
// exp/log diimplementasi dengan reduksi rentang + polinomial; distribusi normal
// memakai algoritma Hart (via West 2005) dan invers Acklam + satu langkah Halley.
#pragma once
#include "core.hpp"

namespace mxm::m {

inline constexpr f64 PI = 3.14159265358979323846;
inline constexpr f64 LN2 = 0.69314718055994530942;
inline constexpr f64 LN2_HI = 6.93147180369123816490e-01;
inline constexpr f64 LN2_LO = 1.90821492927058770002e-10;
inline constexpr f64 INV_LN2 = 1.44269504088896338700;
inline constexpr f64 SQRT2 = 1.41421356237309504880;
inline constexpr f64 SQRT2PI = 2.50662827463100050242;
inline constexpr f64 LOG_SQRT2PI = 0.91893853320467274178;

inline f64 sqrt(f64 x) { return __builtin_sqrt(x); }
inline f64 fabs(f64 x) { return __builtin_fabs(x); }
inline f64 floor(f64 x) { return __builtin_floor(x); }
inline f64 ceil(f64 x) { return __builtin_ceil(x); }
inline f64 sign(f64 x) { return x > 0 ? 1.0 : (x < 0 ? -1.0 : 0.0); }

// x * 2^k
inline f64 scale2(f64 x, int k) {
  while (k > 1023) { x *= 0x1p1023; k -= 1023; }
  while (k < -1022) { x *= 0x1p-1022; k += 1022; }
  const u64 bits = (u64)(k + 1023) << 52;
  return x * __builtin_bit_cast(f64, bits);
}

inline f64 exp(f64 x) {
  if (isnan(x)) return x;
  if (x > 709.782712893384) return kInf;
  if (x < -745.1332191019412) return 0.0;
  const f64 kf = floor(x * INV_LN2 + 0.5);
  const int k = (int)kf;
  const f64 r = (x - kf * LN2_HI) - kf * LN2_LO;  // |r| <= ln2/2
  // Deret Taylor derajat 13 (galat relatif < 1e-17 pada |r| <= 0.3466)
  f64 p = 1.0 / 6227020800.0;
  p = p * r + 1.0 / 479001600.0;
  p = p * r + 1.0 / 39916800.0;
  p = p * r + 1.0 / 3628800.0;
  p = p * r + 1.0 / 362880.0;
  p = p * r + 1.0 / 40320.0;
  p = p * r + 1.0 / 5040.0;
  p = p * r + 1.0 / 720.0;
  p = p * r + 1.0 / 120.0;
  p = p * r + 1.0 / 24.0;
  p = p * r + 1.0 / 6.0;
  p = p * r + 0.5;
  p = p * r + 1.0;
  p = p * r + 1.0;
  return scale2(p, k);
}

inline f64 log(f64 x) {
  if (isnan(x) || x < 0) return kNaN;
  if (x == 0) return -kInf;
  if (x == kInf) return x;
  u64 b = __builtin_bit_cast(u64, x);
  int e = (int)((b >> 52) & 0x7ff);
  if (e == 0) {  // subnormal
    x *= 0x1p54;
    b = __builtin_bit_cast(u64, x);
    e = (int)((b >> 52) & 0x7ff) - 54;
  }
  e -= 1023;
  const u64 mb = (b & 0x000fffffffffffffULL) | 0x3ff0000000000000ULL;
  f64 mant = __builtin_bit_cast(f64, mb);  // [1, 2)
  if (mant > SQRT2) { mant *= 0.5; e += 1; }
  const f64 s = (mant - 1.0) / (mant + 1.0);
  const f64 s2 = s * s;
  // 2*atanh(s) = 2(s + s^3/3 + ... ), |s| <= 0.1716
  f64 t = 1.0 / 23.0;
  t = t * s2 + 1.0 / 21.0;
  t = t * s2 + 1.0 / 19.0;
  t = t * s2 + 1.0 / 17.0;
  t = t * s2 + 1.0 / 15.0;
  t = t * s2 + 1.0 / 13.0;
  t = t * s2 + 1.0 / 11.0;
  t = t * s2 + 1.0 / 9.0;
  t = t * s2 + 1.0 / 7.0;
  t = t * s2 + 1.0 / 5.0;
  t = t * s2 + 1.0 / 3.0;
  t = t * s2 + 1.0;
  return (f64)e * LN2_HI + ((f64)e * LN2_LO + 2.0 * s * t);
}

inline f64 log1p(f64 x) {
  const f64 u = 1.0 + x;
  if (u == 1.0) return x;
  return log(u) * x / (u - 1.0);
}

inline f64 expm1(f64 x) {
  if (fabs(x) < 1e-5) return x + 0.5 * x * x + x * x * x / 6.0;
  return exp(x) - 1.0;
}

inline f64 pow(f64 x, f64 y) {
  if (y == 0.0) return 1.0;
  if (x == 0.0) return y > 0 ? 0.0 : kInf;
  if (x < 0.0) {
    const f64 yi = floor(y);
    if (yi != y) return kNaN;
    const f64 r = exp(y * log(-x));
    const i64 iy = (i64)yi;
    return (iy & 1) ? -r : r;
  }
  return exp(y * log(x));
}

inline f64 tanh(f64 x) {
  if (x > 20.0) return 1.0;
  if (x < -20.0) return -1.0;
  if (fabs(x) < 1e-5) return x - x * x * x / 3.0;
  const f64 e2 = exp(2.0 * x);
  return (e2 - 1.0) / (e2 + 1.0);
}

inline f64 sigmoid(f64 x) { return 1.0 / (1.0 + exp(-x)); }
inline f64 logit(f64 p) { return log(p / (1.0 - p)); }

inline f64 norm_pdf(f64 x) { return exp(-0.5 * x * x) / SQRT2PI; }

// CDF normal baku — algoritma Hart 5666 (implementasi West, 2005), presisi ~1e-15.
inline f64 norm_cdf(f64 x) {
  const f64 ax = fabs(x);
  f64 c;
  if (ax > 37.0) {
    c = 0.0;
  } else {
    const f64 ex = exp(-ax * ax / 2.0);
    if (ax < 7.07106781186547) {
      f64 n = 3.52624965998911e-02 * ax + 0.700383064443688;
      n = n * ax + 6.37396220353165;
      n = n * ax + 33.912866078383;
      n = n * ax + 112.079291497871;
      n = n * ax + 221.213596169931;
      n = n * ax + 220.206867912376;
      f64 d = 8.83883476483184e-02 * ax + 1.75566716318264;
      d = d * ax + 16.064177579207;
      d = d * ax + 86.7807322029461;
      d = d * ax + 296.564248779674;
      d = d * ax + 637.333633378831;
      d = d * ax + 793.826512519948;
      d = d * ax + 440.413735824752;
      c = ex * n / d;
    } else {
      f64 b = ax + 0.65;
      b = ax + 4.0 / b;
      b = ax + 3.0 / b;
      b = ax + 2.0 / b;
      b = ax + 1.0 / b;
      c = ex / b / 2.506628274631;
    }
  }
  return x > 0 ? 1.0 - c : c;
}

// Invers CDF normal — Acklam (2003) + satu koreksi Halley → presisi penuh.
inline f64 norm_ppf(f64 p) {
  if (!(p > 0.0 && p < 1.0)) {
    if (p == 0.0) return -kInf;
    if (p == 1.0) return kInf;
    return kNaN;
  }
  constexpr f64 a[6] = {-3.969683028665376e+01, 2.209460984245205e+02, -2.759285104469687e+02,
                        1.383577518672690e+02, -3.066479806614716e+01, 2.506628277459239e+00};
  constexpr f64 b[5] = {-5.447609879822406e+01, 1.615858368580409e+02, -1.556989798598866e+02,
                        6.680131188771972e+01, -1.328068155288572e+01};
  constexpr f64 c[6] = {-7.784894002430293e-03, -3.223964580411365e-01, -2.400758277161838e+00,
                        -2.549732539343734e+00, 4.374664141464968e+00, 2.938163982698783e+00};
  constexpr f64 d[4] = {7.784695709041462e-03, 3.224671290700398e-01, 2.445134137142996e+00,
                        3.754408661907416e+00};
  constexpr f64 plow = 0.02425, phigh = 1.0 - plow;
  f64 x;
  if (p < plow) {
    const f64 q = sqrt(-2.0 * log(p));
    x = (((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1.0);
  } else if (p <= phigh) {
    const f64 q = p - 0.5, r = q * q;
    x = (((((a[0] * r + a[1]) * r + a[2]) * r + a[3]) * r + a[4]) * r + a[5]) * q /
        (((((b[0] * r + b[1]) * r + b[2]) * r + b[3]) * r + b[4]) * r + 1.0);
  } else {
    const f64 q = sqrt(-2.0 * log(1.0 - p));
    x = -(((((c[0] * q + c[1]) * q + c[2]) * q + c[3]) * q + c[4]) * q + c[5]) /
        ((((d[0] * q + d[1]) * q + d[2]) * q + d[3]) * q + 1.0);
  }
  const f64 e = norm_cdf(x) - p;
  const f64 u = e * SQRT2PI * exp(x * x / 2.0);
  return x - u / (1.0 + x * u / 2.0);
}

}  // namespace mxm::m
