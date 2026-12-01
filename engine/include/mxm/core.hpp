// MXM Market Lab — engine core
// Freestanding C++20: tidak memakai pustaka standar sama sekali (tanpa libc/libc++),
// sehingga bisa dikompilasi langsung ke wasm32 dengan clang + wasm-ld saja.
#pragma once
#include <stddef.h>
#include <stdint.h>

namespace mxm {

using f64 = double;
using u32 = uint32_t;
using i32 = int32_t;
using u64 = uint64_t;
using i64 = int64_t;
using usize = size_t;

// ---------------------------------------------------------------------------
// Concepts (C++20) — dibangun dari type-trait bawaan compiler karena <concepts>
// tidak tersedia di lingkungan freestanding tanpa sysroot.
// ---------------------------------------------------------------------------
template <class A, class B>
concept SameAs = __is_same(A, B) && __is_same(B, A);

template <class T>
concept Floating = __is_floating_point(T);

template <class T>
concept Integral = __is_integral(T);

template <class T>
concept Number = Floating<T> || Integral<T>;

template <class F, class T>
concept StrictOrder = requires(F f, const T& a, const T& b) {
  { f(a, b) } -> SameAs<bool>;
};

template <class F>
concept Objective = requires(F f, const f64* x) {
  { f(x) } -> SameAs<f64>;
};

// ---------------------------------------------------------------------------
// Konstanta & utilitas dasar
// ---------------------------------------------------------------------------
inline constexpr f64 kNaN = __builtin_nan("");
inline constexpr f64 kInf = __builtin_inf();

constexpr bool isnan(f64 x) { return x != x; }
constexpr bool finite(f64 x) { return x == x && (x - x) == 0.0; }

template <Number T>
constexpr T min(T a, T b) { return b < a ? b : a; }
template <Number T>
constexpr T max(T a, T b) { return a < b ? b : a; }
template <Number T>
constexpr T clamp(T x, T lo, T hi) { return x < lo ? lo : (hi < x ? hi : x); }
template <class T>
constexpr void swap(T& a, T& b) { T t = a; a = b; b = t; }

// Span ringan (pengganti std::span)
template <class T>
struct Span {
  T* ptr = nullptr;
  usize len = 0;
  constexpr T& operator[](usize i) const { return ptr[i]; }
  constexpr usize size() const { return len; }
  constexpr bool empty() const { return len == 0; }
  constexpr T* begin() const { return ptr; }
  constexpr T* end() const { return ptr + len; }
  constexpr T& back() const { return ptr[len - 1]; }
  constexpr Span sub(usize off, usize n) const { return {ptr + off, n}; }
};

template <class T>
inline void fill(T* p, usize n, T v) { for (usize i = 0; i < n; ++i) p[i] = v; }
template <class T>
inline void copy(T* dst, const T* src, usize n) { for (usize i = 0; i < n; ++i) dst[i] = src[i]; }

// ---------------------------------------------------------------------------
// Arena (bump allocator) di atas linear memory WebAssembly.
// JS memanggil mxm_reset() di awal setiap "job", lalu semua alokasi hidup
// sampai reset berikutnya. Tidak ada free individual → nol fragmentasi.
// ---------------------------------------------------------------------------
namespace mem {
#if defined(__wasm__)
extern "C" unsigned char __heap_base;
inline usize g_top = 0;
inline usize g_peak = 0;
inline usize heap_start() { return ((usize)&__heap_base + 15u) & ~usize(15); }
inline void reset() { g_top = heap_start(); }
inline void* alloc(usize bytes) {
  if (g_top == 0) reset();
  usize p = (g_top + 15u) & ~usize(15);
  usize end = p + bytes;
  usize cap = __builtin_wasm_memory_size(0) * 65536u;
  if (end > cap) {
    usize pages = (end - cap + 65535u) / 65536u;
    if (__builtin_wasm_memory_grow(0, pages) == (usize)-1) return nullptr;
  }
  g_top = end;
  if (end > g_peak) g_peak = end;
  return (void*)p;
}
inline usize used() { return g_top ? g_top - heap_start() : 0; }
#else
// Build native (untuk uji di desktop): buffer statis.
alignas(16) inline unsigned char g_native_heap[1u << 28];
inline usize g_top = 0;
inline usize g_peak = 0;
inline void reset() { g_top = 0; }
inline void* alloc(usize bytes) {
  usize p = (g_top + 15u) & ~usize(15);
  if (p + bytes > sizeof(g_native_heap)) return nullptr;
  g_top = p + bytes;
  if (g_top > g_peak) g_peak = g_top;
  return g_native_heap + p;
}
inline usize used() { return g_top; }
#endif
}  // namespace mem

template <class T>
inline T* alloc(usize n) { return static_cast<T*>(mem::alloc(n * sizeof(T) + 16)); }

template <class T>
inline Span<T> make(usize n, T init) {
  T* p = alloc<T>(n);
  fill(p, n, init);
  return {p, n};
}

}  // namespace mxm
