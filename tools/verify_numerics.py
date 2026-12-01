#!/usr/bin/env python3
"""Uji silang numerik engine MXM (WASM) terhadap implementasi rujukan NumPy/SciPy.

Pemakaian:  make verify
            (atau) node tests/dump_reference.mjs > tests/out/engine_dump.json
                   python3 tools/verify_numerics.py tests/out/engine_dump.json
"""
import json
import sys

import numpy as np
from scipy import optimize, stats

FAIL = 0
PASS = 0


def check(name, got, ref, tol=1e-9):
    global FAIL, PASS
    got = np.asarray(got, dtype=float)
    ref = np.asarray(ref, dtype=float)
    mask = np.isfinite(ref) & np.isfinite(got)
    if got.shape != ref.shape or not mask.any():
        print(f"  ✗ {name}: bentuk/isi tidak cocok"); FAIL += 1; return
    if not np.array_equal(np.isfinite(ref), np.isfinite(got)):
        print(f"  ✗ {name}: pola NaN berbeda"); FAIL += 1; return
    err = np.max(np.abs(got[mask] - ref[mask]) / np.maximum(1.0, np.abs(ref[mask])))
    if err <= tol:
        PASS += 1
    else:
        print(f"  ✗ {name}: galat relatif {err:.3e} > {tol:.0e}"); FAIL += 1


def nanarr(x):
    return np.array([np.nan if v is None else v for v in x], dtype=float)


def sma(x, p):
    out = np.full_like(x, np.nan)
    c = np.cumsum(np.insert(x, 0, 0.0))
    out[p - 1:] = (c[p:] - c[:-p]) / p
    return out


def ema(x, p, start=0):
    out = np.full_like(x, np.nan)
    a = 2.0 / (p + 1)
    e = np.mean(x[start:start + p])
    out[start + p - 1] = e
    for i in range(start + p, len(x)):
        e = a * x[i] + (1 - a) * e
        out[i] = e
    return out


def rsi(c, p=14):
    d = np.diff(c)
    up, dn = np.clip(d, 0, None), np.clip(-d, 0, None)
    out = np.full_like(c, np.nan)
    g, l = up[:p].mean(), dn[:p].mean()
    out[p] = 100 - 100 / (1 + g / l) if l > 0 else 100.0
    for i in range(p + 1, len(c)):
        g = (g * (p - 1) + up[i - 1]) / p
        l = (l * (p - 1) + dn[i - 1]) / p
        out[i] = 100 - 100 / (1 + g / l) if l > 0 else 100.0
    return out


def true_range(h, l, c):
    tr = np.empty_like(c)
    tr[0] = h[0] - l[0]
    tr[1:] = np.maximum(h[1:] - l[1:], np.maximum(abs(h[1:] - c[:-1]), abs(l[1:] - c[:-1])))
    return tr


def atr(h, l, c, p=14):
    tr = true_range(h, l, c)
    out = np.full_like(c, np.nan)
    a = tr[1:p + 1].mean()
    out[p] = a
    for i in range(p + 1, len(c)):
        a = (a * (p - 1) + tr[i]) / p
        out[i] = a
    return out


def adx(h, l, c, p=14):
    n = len(c)
    tr = true_range(h, l, c)
    upm = np.r_[0, h[1:] - h[:-1]]
    dnm = np.r_[0, l[:-1] - l[1:]]
    pdm = np.where((upm > dnm) & (upm > 0), upm, 0.0)
    mdm = np.where((dnm > upm) & (dnm > 0), dnm, 0.0)
    pdi = np.full(n, np.nan); mdi = np.full(n, np.nan); dx = np.full(n, np.nan)
    s_tr, s_p, s_m = tr[1:p + 1].sum(), pdm[1:p + 1].sum(), mdm[1:p + 1].sum()
    for i in range(p, n):
        if i > p:
            s_tr = s_tr - s_tr / p + tr[i]; s_p = s_p - s_p / p + pdm[i]; s_m = s_m - s_m / p + mdm[i]
        pdi[i] = 100 * s_p / s_tr; mdi[i] = 100 * s_m / s_tr
        dx[i] = 100 * abs(pdi[i] - mdi[i]) / (pdi[i] + mdi[i])
    out = np.full(n, np.nan)
    a = dx[p:2 * p].mean(); out[2 * p - 1] = a
    for i in range(2 * p, n):
        a = (a * (p - 1) + dx[i]) / p; out[i] = a
    return out, pdi, mdi


def garch_nll(params, e, vl):
    a, b = params
    w = vl * (1 - a - b)
    h = vl; nll = 0.0
    for x in e:
        nll += 0.5 * (np.log(2 * np.pi) + np.log(h) + x * x / h)
        h = w + a * x * x + b * h
    return nll


def verify_asset(name, A):
    print(f"• {name}")
    c, h, l = nanarr(A["c"]), nanarr(A["h"]), nanarr(A["l"])
    S, R = A["series"], A["report"]
    r = c[1:] / c[:-1] - 1
    lr = np.log(c[1:] / c[:-1])
    # indikator
    check("SMA20", nanarr(S["sma20"]), sma(c, 20))
    check("SMA200", nanarr(S["sma200"]), sma(c, 200))
    check("EMA20", nanarr(S["ema20"]), ema(c, 20))
    check("RSI14", nanarr(S["rsi"]), rsi(c))
    line = ema(c, 12) - ema(c, 26)
    sig = ema(line, 9, start=25)
    check("MACD", nanarr(S["macd"]), line)
    check("MACD signal", nanarr(S["macd_sig"]), sig)
    mid = sma(c, 20)
    sd = np.array([np.std(c[i - 19:i + 1]) if i >= 19 else np.nan for i in range(len(c))])
    check("Bollinger atas", nanarr(S["bb_up"]), mid + 2 * sd)
    check("ATR14", nanarr(S["atr"]), atr(h, l, c))
    ax, pd_, md_ = adx(h, l, c)
    check("ADX14", nanarr(S["adx"]), ax)
    check("+DI", nanarr(S["pdi"]), pd_)
    # risiko & distribusi
    check("vol tahunan", R["vol_ann"], np.std(lr, ddof=1) * np.sqrt(252))
    check("Sharpe", R["sharpe"], (r.mean() - 0.04 / 252) / r.std(ddof=1) * np.sqrt(252))
    dd = np.minimum(r - 0.04 / 252, 0)
    check("Sortino", R["sortino"], (r.mean() - 0.04 / 252) / np.sqrt(np.mean(dd ** 2)) * np.sqrt(252))
    check("skewness", R["skew"], stats.skew(r))
    check("kurtosis (excess)", R["kurt"], stats.kurtosis(r))
    jb = stats.jarque_bera(r)
    check("Jarque–Bera", R["jb"], jb.statistic)
    check("JB p-value", R["jb_p"], jb.pvalue, 1e-7)
    check("VaR95 historis", R["var95_h"], -np.quantile(r, 0.05))
    check("VaR99 historis", R["var99_h"], -np.quantile(r, 0.01))
    q = np.quantile(r, 0.05)
    check("CVaR95", R["cvar95_h"], -r[r <= q].mean())
    check("VaR95 parametrik", R["var95_p"], -(r.mean() + stats.norm.ppf(0.05) * r.std(ddof=1)))
    peak = np.maximum.accumulate(c)
    check("Max drawdown", R["mdd"], (c / peak - 1).min())
    check("drawdown seri", nanarr(S["drawdown"]), c / peak - 1)
    b = nanarr(A["bench"])
    rb = b[1:] / b[:-1] - 1
    m = np.isfinite(rb)
    slope = np.cov(r[m], rb[m], ddof=1)[0, 1] / np.var(rb[m], ddof=1)
    check("beta", R["beta"], slope)
    check("korelasi", R["corr_b"], np.corrcoef(r[m], rb[m])[0, 1])
    # GARCH: log-likelihood konsisten & tidak ada solusi jauh lebih baik
    e = lr - lr.mean()
    vl = np.var(e, ddof=1)
    nll_engine = garch_nll((R["g_alpha"], R["g_beta"]), e, vl)
    check("GARCH log-likelihood", -nll_engine, R["g_ll"], 1e-9)
    best = optimize.minimize(garch_nll, x0=[0.05, 0.9], args=(e, vl), method="SLSQP",
                             bounds=[(1e-6, 0.5), (0.0, 0.9995)],
                             constraints=[{"type": "ineq", "fun": lambda p: 0.9995 - p[0] - p[1]}])
    global PASS, FAIL
    if -nll_engine >= -best.fun - 0.05:
        PASS += 1
    else:
        print(f"  ✗ GARCH MLE: SciPy menemukan ll {-best.fun:.3f} > engine {-nll_engine:.3f}"); FAIL += 1


def verify_portfolio(P):
    print("• Portofolio")
    R = np.array(P["rows"])
    k, T = R.shape
    mu = R.mean(axis=1) * 252
    cov = np.cov(R, ddof=1) * 252
    check("μ tahunan", P["mu"], mu)
    check("Σ tahunan", P["cov"], cov)
    cons = [{"type": "eq", "fun": lambda w: w.sum() - 1}]
    bnd = [(0, 1)] * k
    w0 = np.ones(k) / k
    mv = optimize.minimize(lambda w: w @ cov @ w, w0, method="SLSQP", bounds=bnd, constraints=cons, options={"ftol": 1e-15, "maxiter": 1000})
    eng = {p["name"]: p for p in P["portfolios"]}
    check("vol MinVar", eng["Varians Minimum"]["vol"], np.sqrt(mv.fun), 1e-5)
    best = -np.inf
    for s in range(30):
        start = np.random.default_rng(s).dirichlet(np.ones(k))
        ms = optimize.minimize(lambda w: -(w @ mu - P["rf"]) / np.sqrt(w @ cov @ w), start, method="SLSQP", bounds=bnd,
                               constraints=cons, options={"ftol": 1e-14, "maxiter": 2000})
        best = max(best, -ms.fun)
    check("Sharpe maksimum", eng["Sharpe Maksimum"]["sharpe"], best, 1e-4)


if __name__ == "__main__":
    data = json.load(open(sys.argv[1]))
    for name, A in data["assets"].items():
        verify_asset(name, A)
    verify_portfolio(data["portfolio"])
    print(f"\n{PASS} lulus, {FAIL} gagal")
    sys.exit(1 if FAIL else 0)
