// MXM Market Lab — algoritma generik: introsort, kuantil, Nelder–Mead,
// proyeksi ke simplex, iterasi pangkat (eigenvalue terbesar).
#pragma once
#include "math.hpp"

namespace mxm {

// --------------------------- Sorting (introsort) ---------------------------
template <class T, class Less>
  requires StrictOrder<Less, T>
void insertion_sort(T* a, usize n, Less less) {
  for (usize i = 1; i < n; ++i) {
    T v = a[i];
    usize j = i;
    while (j > 0 && less(v, a[j - 1])) { a[j] = a[j - 1]; --j; }
    a[j] = v;
  }
}

template <class T, class Less>
void sift_down(T* a, usize start, usize n, Less less) {
  usize root = start;
  while (2 * root + 1 < n) {
    usize child = 2 * root + 1;
    if (child + 1 < n && less(a[child], a[child + 1])) ++child;
    if (less(a[root], a[child])) { swap(a[root], a[child]); root = child; }
    else return;
  }
}

template <class T, class Less>
void heap_sort(T* a, usize n, Less less) {
  if (n < 2) return;
  for (usize s = n / 2; s-- > 0;) sift_down(a, s, n, less);
  for (usize end = n - 1; end > 0; --end) {
    swap(a[0], a[end]);
    sift_down(a, 0, end, less);
  }
}

template <class T, class Less>
void intro_rec(T* a, usize n, int depth, Less less) {
  while (n > 24) {
    if (depth-- <= 0) { heap_sort(a, n, less); return; }
    const usize mid = n / 2;
    if (less(a[mid], a[0])) swap(a[mid], a[0]);
    if (less(a[n - 1], a[0])) swap(a[n - 1], a[0]);
    if (less(a[n - 1], a[mid])) swap(a[n - 1], a[mid]);
    const T pivot = a[mid];
    i64 i = -1, j = (i64)n;
    for (;;) {
      do { ++i; } while (less(a[i], pivot));
      do { --j; } while (less(pivot, a[j]));
      if (i >= j) break;
      swap(a[i], a[j]);
    }
    const usize left = (usize)j + 1;
    if (left < n - left) { intro_rec(a, left, depth, less); a += left; n -= left; }
    else { intro_rec(a + left, n - left, depth, less); n = left; }
  }
  insertion_sort(a, n, less);
}

template <class T, class Less>
  requires StrictOrder<Less, T>
void sort(T* a, usize n, Less less) {
  int depth = 0;
  for (usize k = n; k > 1; k >>= 1) depth += 2;
  intro_rec(a, n, depth, less);
}

inline void sort(f64* a, usize n) {
  sort(a, n, [](const f64& x, const f64& y) -> bool { return x < y; });
}

// Kuantil dengan interpolasi linear (setara numpy.quantile metode "linear").
inline f64 quantile_sorted(const f64* a, usize n, f64 p) {
  if (n == 0) return kNaN;
  if (n == 1) return a[0];
  const f64 h = (f64)(n - 1) * clamp(p, 0.0, 1.0);
  const usize lo = (usize)m::floor(h);
  if (lo >= n - 1) return a[n - 1];
  return a[lo] + (h - (f64)lo) * (a[lo + 1] - a[lo]);
}

// Salin nilai finite ke buffer baru yang sudah diurutkan.
inline Span<f64> sorted_finite(const f64* x, usize n) {
  f64* buf = alloc<f64>(n);
  usize k = 0;
  for (usize i = 0; i < n; ++i) if (finite(x[i])) buf[k++] = x[i];
  sort(buf, k);
  return {buf, k};
}

// --------------------------- Nelder–Mead (≤ 8 dimensi) ----------------------
template <usize N, class F>
  requires Objective<F>
f64 nelder_mead(F f, f64* x0, f64 step, u32 max_iter, f64 tol) {
  static_assert(N >= 1 && N <= 8);
  f64 pts[N + 1][N];
  f64 val[N + 1];
  for (usize i = 0; i <= N; ++i) {
    for (usize j = 0; j < N; ++j) pts[i][j] = x0[j] + ((i == j + 1) ? step : 0.0);
    val[i] = f(pts[i]);
  }
  for (u32 it = 0; it < max_iter; ++it) {
    // urutkan simpul (N kecil → insertion)
    for (usize i = 1; i <= N; ++i) {
      for (usize k = i; k > 0 && val[k] < val[k - 1]; --k) {
        swap(val[k], val[k - 1]);
        for (usize j = 0; j < N; ++j) swap(pts[k][j], pts[k - 1][j]);
      }
    }
    if (m::fabs(val[N] - val[0]) <= tol * (m::fabs(val[0]) + 1e-12)) break;
    f64 cen[N], xr[N], xe[N], xc[N];
    for (usize j = 0; j < N; ++j) {
      cen[j] = 0;
      for (usize i = 0; i < N; ++i) cen[j] += pts[i][j];
      cen[j] /= (f64)N;
    }
    for (usize j = 0; j < N; ++j) xr[j] = cen[j] + (cen[j] - pts[N][j]);
    const f64 fr = f(xr);
    if (fr < val[0]) {
      for (usize j = 0; j < N; ++j) xe[j] = cen[j] + 2.0 * (xr[j] - cen[j]);
      const f64 fe = f(xe);
      if (fe < fr) { for (usize j = 0; j < N; ++j) pts[N][j] = xe[j]; val[N] = fe; }
      else { for (usize j = 0; j < N; ++j) pts[N][j] = xr[j]; val[N] = fr; }
    } else if (fr < val[N - 1]) {
      for (usize j = 0; j < N; ++j) pts[N][j] = xr[j];
      val[N] = fr;
    } else {
      const bool outside = fr < val[N];
      for (usize j = 0; j < N; ++j)
        xc[j] = outside ? cen[j] + 0.5 * (xr[j] - cen[j]) : cen[j] + 0.5 * (pts[N][j] - cen[j]);
      const f64 fc = f(xc);
      if (fc < (outside ? fr : val[N])) {
        for (usize j = 0; j < N; ++j) pts[N][j] = xc[j];
        val[N] = fc;
      } else {  // shrink
        for (usize i = 1; i <= N; ++i) {
          for (usize j = 0; j < N; ++j) pts[i][j] = pts[0][j] + 0.5 * (pts[i][j] - pts[0][j]);
          val[i] = f(pts[i]);
        }
      }
    }
  }
  usize best = 0;
  for (usize i = 1; i <= N; ++i) if (val[i] < val[best]) best = i;
  for (usize j = 0; j < N; ++j) x0[j] = pts[best][j];
  return val[best];
}

// --------------------------- Proyeksi ke simplex ---------------------------
// Duchi et al. (2008): argmin ||w - v|| s.t. w >= 0, sum w = 1.
inline void project_simplex(f64* w, const f64* v, usize k, f64* scratch) {
  for (usize i = 0; i < k; ++i) scratch[i] = v[i];
  sort(scratch, k, [](const f64& a, const f64& b) -> bool { return a > b; });
  f64 css = 0.0, theta = 0.0;
  for (usize j = 0; j < k; ++j) {
    css += scratch[j];
    const f64 t = (css - 1.0) / (f64)(j + 1);
    if (scratch[j] - t > 0) theta = t;
  }
  for (usize i = 0; i < k; ++i) w[i] = max(v[i] - theta, 0.0);
}

// Eigenvalue terbesar matriks simetris k×k (power iteration).
inline f64 max_eigen(const f64* A, usize k) {
  f64* v = alloc<f64>(k);
  f64* t = alloc<f64>(k);
  for (usize i = 0; i < k; ++i) v[i] = 1.0 / m::sqrt((f64)k);
  f64 lam = 0.0;
  for (int it = 0; it < 200; ++it) {
    f64 nrm = 0.0;
    for (usize i = 0; i < k; ++i) {
      f64 s = 0.0;
      for (usize j = 0; j < k; ++j) s += A[i * k + j] * v[j];
      t[i] = s;
      nrm += s * s;
    }
    nrm = m::sqrt(nrm);
    if (nrm <= 0) return 0.0;
    for (usize i = 0; i < k; ++i) v[i] = t[i] / nrm;
    if (m::fabs(nrm - lam) < 1e-14 * nrm) { lam = nrm; break; }
    lam = nrm;
  }
  return lam;
}

}  // namespace mxm
