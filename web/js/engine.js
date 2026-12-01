// MXM Market Lab — jembatan JavaScript ↔ WebAssembly (engine C++20).
// Bekerja di browser maupun Node.js (untuk pengujian).

const MC_STATS = [
  'mean', 'median', 'p05', 'p95', 'prob_loss', 'prob_gain10', 'prob_loss20', 'prob_target', 'prob_stop',
  'prob_target_first', 'exp_ret', 'var95', 'cvar95', 'avg_maxdd', 'hist_lo', 'hist_hi', 'mu_ann', 'sigma_ann',
];
export const MC_MODELS = { gbm: 0, garch: 1, bootstrap: 2, jump: 3 };

export class Engine {
  /** @param {string|URL|ArrayBuffer|Uint8Array} source */
  static async load(source) {
    let bytes = source;
    if (typeof source === 'string' || source instanceof URL) {
      const res = await fetch(source);
      if (!res.ok) throw new Error(`Gagal memuat engine WASM (${res.status})`);
      bytes = await res.arrayBuffer();  // tidak bergantung pada MIME application/wasm
    }
    const { instance } = await WebAssembly.instantiate(bytes, {});
    return new Engine(instance.exports);
  }

  constructor(exports) {
    this.x = exports;
    this.memory = exports.memory;
    this.version = exports.mxm_version();
    this.reportFields = this.#schema(exports.mxm_report_schema());
    this.seriesFields = this.#schema(exports.mxm_series_schema());
    this.valFields = this.#schema(exports.mxm_valuation_schema());
    if (this.reportFields.length !== exports.mxm_report_count()) throw new Error('Skema laporan tidak konsisten');
    if (this.seriesFields.length !== exports.mxm_series_count()) throw new Error('Skema seri tidak konsisten');
    if (MC_STATS.length !== exports.mxm_mc_stat_count()) throw new Error('Skema Monte Carlo tidak konsisten');
  }

  get versionString() {
    const v = this.version;
    return `${Math.floor(v / 10000)}.${Math.floor(v / 100) % 100}.${v % 100}`;
  }

  #schema(ptr) {
    const u8 = new Uint8Array(this.memory.buffer);
    const names = [];
    let s = '';
    for (let i = ptr; i < u8.length; i++) {
      const ch = u8[i];
      if (ch === 0) { if (!s) break; names.push(s); s = ''; } else s += String.fromCharCode(ch);
    }
    return names;
  }

  reset() { this.x.mxm_reset(); }
  heapUsed() { return this.x.mxm_heap_used(); }
  alloc(n) {
    const p = this.x.mxm_alloc(Math.max(1, n) * 8);
    if (!p) throw new Error('Memori WASM habis');
    return p;
  }
  put(arr) {
    if (!arr) return 0;
    const p = this.alloc(arr.length);
    new Float64Array(this.memory.buffer, p, arr.length).set(arr);
    return p;
  }
  get(p, n) { return new Float64Array(this.memory.buffer, p, n).slice(); }

  // ------------------------------------------------------------------ analisis
  analyze({ o, h, l, c, v }, bench = null, rf = 0.04, ppy = 252) {
    const n = c.length;
    this.reset();
    const po = this.put(o || c), ph = this.put(h || c), pl = this.put(l || c), pc = this.put(c);
    const pv = v ? this.put(v) : 0, pb = bench ? this.put(bench) : 0;
    const R = this.reportFields.length, S = this.seriesFields.length;
    const pr = this.alloc(R), ps = this.alloc(S * n);
    this.x.mxm_analyze(po, ph, pl, pc, pv, n, pb, rf, ppy, pr, ps);
    const rv = this.get(pr, R), sv = this.get(ps, S * n);
    const report = {}, series = {};
    this.reportFields.forEach((f, i) => { report[f] = rv[i]; });
    this.seriesFields.forEach((f, i) => { series[f] = sv.subarray(i * n, (i + 1) * n); });
    return { report, series };
  }

  beta(a, b) {
    this.reset();
    const pa = this.put(a), pb = this.put(b), po = this.alloc(3);
    this.x.mxm_beta(pa, pb, a.length, po);
    const [beta, corr, n] = this.get(po, 3);
    return { beta, corr, n };
  }

  garchForecast(report, h = 60, ppy = 252) {
    this.reset();
    const lrVar = (report.g_lr_vol / Math.sqrt(ppy)) ** 2;
    const po = this.alloc(h);
    this.x.mxm_garch_forecast(report.g_omega, report.g_alpha, report.g_beta, report.g_var_next, lrVar, h, ppy, po);
    return this.get(po, h);
  }

  histogram(x, bins, lo, hi) {
    this.reset();
    const px = this.put(x), pc = this.alloc(bins), pn = this.alloc(bins);
    this.x.mxm_histogram(px, x.length, bins, lo, hi, pc, pn);
    return { counts: this.get(pc, bins), pdf: this.get(pn, bins), lo, hi, bins };
  }

  // --------------------------------------------------------------- Monte Carlo
  monteCarlo(p) {
    const H = p.horizon, W = H + 1, ns = Math.min(p.samples ?? 40, p.paths), bins = p.bins ?? 48;
    this.reset();
    const ph = p.hist ? this.put(p.hist) : 0;
    const pBands = this.alloc(W * 7), pMean = this.alloc(W), pSamp = this.alloc(ns * W);
    const pHist = this.alloc(bins), pStats = this.alloc(MC_STATS.length);
    this.x.mxm_montecarlo(
      p.model, p.S0, p.mu_d, p.sigma_d, p.g_omega ?? 0, p.g_alpha ?? 0, p.g_beta ?? 0, p.var0 ?? 0,
      ph, p.hist ? p.hist.length : 0, p.j_lambda_d ?? 0, p.j_mu ?? 0, p.j_sigma ?? 0,
      H, p.paths, p.seed ?? 1, p.target ?? 0, p.stop ?? 0, pBands, pMean, pSamp, ns, pHist, bins, pStats);
    const flat = this.get(pBands, W * 7);
    const bands = Array.from({ length: 7 }, (_, q) => Float64Array.from({ length: W }, (_, t) => flat[t * 7 + q]));
    const sv = this.get(pStats, MC_STATS.length);
    const stats = {};
    MC_STATS.forEach((k, i) => { stats[k] = sv[i]; });
    const sflat = this.get(pSamp, ns * W);
    const samples = Array.from({ length: ns }, (_, i) => sflat.subarray(i * W, (i + 1) * W));
    return { bands, mean: this.get(pMean, W), samples, hist: this.get(pHist, bins), stats, horizon: H };
  }

  // ---------------------------------------------------------------- Portofolio
  portfolio(rows, { rf = 0.04, ppy = 252, shrink = true, nRandom = 2500, nFrontier = 40, seed = 7 } = {}) {
    const k = rows.length, T = rows[0].length;
    this.reset();
    const flat = new Float64Array(k * T);
    rows.forEach((r, i) => flat.set(r, i * T));
    const pr = this.put(flat);
    const size = this.x.mxm_portfolio_size(k, nFrontier, nRandom);
    const po = this.alloc(size);
    this.x.mxm_portfolio(pr, k, T, rf, ppy, shrink ? 1 : 0, nRandom, nFrontier, seed, po);
    const out = this.get(po, size);
    // tata letak identik dengan pf::layout di portfolio.hpp
    let o = 0;
    const take = (len) => { const s = out.subarray(o, o + len); o += len; return s; };
    const mu = take(k), vol = take(k), corrF = take(k * k), covF = take(k * k);
    const wF = take(4 * k), st = take(12), rcF = take(4 * k), dr = take(4), fr = take(nFrontier * 2), cl = take(nRandom * 3);
    if (o !== size) throw new Error('Tata letak portofolio tidak cocok');
    const mat = (f) => Array.from({ length: k }, (_, i) => Array.from(f.subarray(i * k, (i + 1) * k)));
    const names = ['Bobot Setara', 'Varians Minimum', 'Sharpe Maksimum', 'Paritas Risiko'];
    const portfolios = names.map((name, p) => ({
      name,
      w: Array.from(wF.subarray(p * k, (p + 1) * k)),
      ret: st[p * 3], vol: st[p * 3 + 1], sharpe: st[p * 3 + 2],
      rc: Array.from(rcF.subarray(p * k, (p + 1) * k)),
      dr: dr[p],
    }));
    const frontier = Array.from({ length: nFrontier }, (_, i) => ({ vol: fr[2 * i], ret: fr[2 * i + 1] }));
    const cloud = { vol: new Float64Array(nRandom), ret: new Float64Array(nRandom), sharpe: new Float64Array(nRandom) };
    for (let i = 0; i < nRandom; i++) { cloud.vol[i] = cl[3 * i]; cloud.ret[i] = cl[3 * i + 1]; cloud.sharpe[i] = cl[3 * i + 2]; }
    return { mu: Array.from(mu), vol: Array.from(vol), corr: mat(corrF), cov: mat(covF), portfolios, frontier, cloud };
  }

  // ------------------------------------------------------------------- Valuasi
  valuation(p, grid = 7, rStep = 0.01, gStep = 0.005) {
    this.reset();
    const nf = this.valFields.length;
    const po = this.alloc(nf), ps = this.alloc(grid * grid);
    this.x.mxm_valuation(p.price, p.eps, p.bvps, p.dps, p.g1, p.years, p.gTerm, p.r, p.fcfConv ?? 1, p.bondY ?? 0,
      po, ps, grid, rStep, gStep);
    const v = this.get(po, nf), s = this.get(ps, grid * grid);
    const out = {};
    this.valFields.forEach((f, i) => { out[f] = v[i]; });
    out.sens = Array.from({ length: grid }, (_, i) => Array.from(s.subarray(i * grid, (i + 1) * grid)));
    out.grid = grid; out.rStep = rStep; out.gStep = gStep;
    return out;
  }

  // ---------------------------------------------------------- Generator data
  bridge(idx, vals, n, vol, ga, gb, seed, common = null, rho = 0) {
    this.reset();
    const pi = this.put(idx), pv = this.put(vals), pc = common ? this.put(common) : 0, po = this.alloc(n);
    this.x.mxm_bridge(pi, pv, idx.length, n, vol, ga, gb, seed, pc, rho, po);
    return this.get(po, n);
  }
  ohlcv(c, vol, baseVol, seed) {
    const n = c.length;
    this.reset();
    const pc = this.put(c), po = this.alloc(n), ph = this.alloc(n), pl = this.alloc(n), pv = this.alloc(n);
    this.x.mxm_ohlcv(pc, n, vol, baseVol, seed, po, ph, pl, pv);
    return { o: this.get(po, n), h: this.get(ph, n), l: this.get(pl, n), v: this.get(pv, n) };
  }
  factor(mkt, d) {
    const n = mkt.length;
    this.reset();
    const pm = this.put(mkt), po = this.alloc(n);
    this.x.mxm_factor(pm, n, d.S0, d.beta, d.alpha, d.idio, d.jl, d.jmu, d.jsd, d.ga ?? 0.06, d.gb ?? 0.9, 252, d.seed, po);
    return this.get(po, n);
  }

  // Fungsi matematika (diuji silang)
  normCdf(x) { return this.x.mxm_norm_cdf(x); }
  normPpf(p) { return this.x.mxm_norm_ppf(p); }
  exp(x) { return this.x.mxm_exp(x); }
  log(x) { return this.x.mxm_log(x); }
}
