// MXM Market Lab — valuasi fundamental per saham:
// DCF dua tahap (laba/FCF per saham), Gordon DDM, Graham Number, reverse DCF
// (pertumbuhan tersirat dari harga), dan matriks sensitivitas r × g_terminal.
#pragma once
#include "math.hpp"

namespace mxm::val {

#define MXM_VAL_FIELDS(X)                                                             \
  X(dcf) X(ddm) X(graham) X(blend) X(mos_dcf) X(mos_blend) X(implied_g) X(pe) X(pb)    \
  X(earn_yield) X(div_yield) X(peg) X(erp) X(pv_stage1) X(pv_terminal) X(term_share)  \
  X(roe) X(sust_g)

namespace vf {
#define MXM_ENUM(name) name,
enum Field : u32 { MXM_VAL_FIELDS(MXM_ENUM) COUNT };
#undef MXM_ENUM
}  // namespace vf

#define MXM_STR(name) #name "\0"
inline constexpr char kValSchema[] = MXM_VAL_FIELDS(MXM_STR) "\0";
#undef MXM_STR

struct Inputs {
  f64 price, eps, bvps, dps, g1;
  u32 years;
  f64 g_term, r, fcf_conv, bond_y;
};

// Nilai DCF dua tahap; pv1/pvt opsional.
inline f64 dcf_value(f64 cash0, f64 g1, u32 years, f64 gT, f64 r, f64* pv1 = nullptr, f64* pvt = nullptr) {
  if (!(r > gT) || cash0 <= 0) return kNaN;
  f64 cf = cash0, disc = 1.0, s = 0.0;
  for (u32 t = 1; t <= years; ++t) {
    cf *= (1.0 + g1);
    disc *= (1.0 + r);
    s += cf / disc;
  }
  const f64 tv = cf * (1.0 + gT) / (r - gT);
  const f64 pt = tv / disc;
  if (pv1) *pv1 = s;
  if (pvt) *pvt = pt;
  return s + pt;
}

inline void valuate(const Inputs& in, f64* out, f64* sens, usize grid, f64 r_step, f64 g_step) {
  using namespace vf;
  for (u32 i = 0; i < vf::COUNT; ++i) out[i] = kNaN;
  const f64 cash0 = in.eps * in.fcf_conv;
  f64 pv1 = kNaN, pvt = kNaN;
  out[dcf] = dcf_value(cash0, in.g1, in.years, in.g_term, in.r, &pv1, &pvt);
  out[pv_stage1] = pv1;
  out[pv_terminal] = pvt;
  out[term_share] = (finite(out[dcf]) && out[dcf] > 0) ? pvt / out[dcf] : kNaN;
  out[ddm] = (in.dps > 0 && in.r > in.g_term) ? in.dps * (1.0 + in.g_term) / (in.r - in.g_term) : kNaN;
  out[graham] = (in.eps > 0 && in.bvps > 0) ? m::sqrt(22.5 * in.eps * in.bvps) : kNaN;
  // gabungan berbobot dari metode yang tersedia
  // DDM hanya relevan bila dividen material (payout ≥ 25%)
  const f64 payout = in.eps > 0 ? in.dps / in.eps : 0.0;
  const f64 vals[3] = {out[dcf], payout >= 0.25 ? out[ddm] : kNaN, out[graham]};
  const f64 wts[3] = {0.5, 0.25, 0.25};
  f64 sw = 0, sv = 0;
  for (int i = 0; i < 3; ++i) if (finite(vals[i]) && vals[i] > 0) { sw += wts[i]; sv += wts[i] * vals[i]; }
  out[blend] = sw > 0 ? sv / sw : kNaN;
  out[mos_dcf] = finite(out[dcf]) ? (out[dcf] - in.price) / out[dcf] : kNaN;
  out[mos_blend] = finite(out[blend]) ? (out[blend] - in.price) / out[blend] : kNaN;
  out[pe] = in.eps > 0 ? in.price / in.eps : kNaN;
  out[pb] = in.bvps > 0 ? in.price / in.bvps : kNaN;
  out[earn_yield] = in.price > 0 ? in.eps / in.price : kNaN;
  out[div_yield] = in.price > 0 ? in.dps / in.price : kNaN;
  out[peg] = (finite(out[pe]) && in.g1 > 0) ? out[pe] / (in.g1 * 100.0) : kNaN;
  out[erp] = finite(out[earn_yield]) ? out[earn_yield] - in.bond_y : kNaN;
  out[roe] = in.bvps > 0 ? in.eps / in.bvps : kNaN;
  out[sust_g] = (finite(out[roe]) && in.eps > 0) ? out[roe] * (1.0 - in.dps / in.eps) : kNaN;

  // Reverse DCF: cari g1 sehingga DCF = harga (bisection, DCF monoton naik terhadap g1)
  if (cash0 > 0 && in.r > in.g_term && in.price > 0) {
    f64 lo = -0.5, hi = 1.5;
    const f64 flo = dcf_value(cash0, lo, in.years, in.g_term, in.r) - in.price;
    const f64 fhi = dcf_value(cash0, hi, in.years, in.g_term, in.r) - in.price;
    if (flo < 0 && fhi > 0) {
      for (int it = 0; it < 100; ++it) {
        const f64 mid = 0.5 * (lo + hi);
        if (dcf_value(cash0, mid, in.years, in.g_term, in.r) < in.price) lo = mid; else hi = mid;
      }
      out[implied_g] = 0.5 * (lo + hi);
    }
  }
  // Sensitivitas: baris = r, kolom = g_terminal, pusat di input
  if (sens && grid > 0) {
    const i32 half = (i32)(grid / 2);
    for (usize i = 0; i < grid; ++i)
      for (usize j = 0; j < grid; ++j) {
        const f64 rr = in.r + (f64)((i32)i - half) * r_step;
        const f64 gg = in.g_term + (f64)((i32)j - half) * g_step;
        sens[i * grid + j] = dcf_value(cash0, in.g1, in.years, gg, rr);
      }
  }
}

}  // namespace mxm::val
