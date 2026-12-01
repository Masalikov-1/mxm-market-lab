// Uji engine WASM di Node.js: `node tests/engine.test.mjs`
// Memeriksa kesesuaian numerik dasar, konsistensi skema, titik jangkar,
// serta kewarasan keluaran analisis, Monte Carlo, portofolio, dan valuasi.
import { readFile } from 'node:fs/promises';
import { Engine, MC_MODELS } from '../web/js/engine.js';
import { buildUniverse, alignTo, commonDates, parseCSV, sampleCSV } from '../web/js/market.js';
import { ANCHORED } from '../web/js/data.js';

let failed = 0, passed = 0;
const ok = (cond, msg) => { if (cond) passed++; else { failed++; console.error('  ✗', msg); } };
const close = (a, b, tol, msg) => ok(Math.abs(a - b) <= tol * Math.max(1, Math.abs(b)), `${msg}: ${a} vs ${b}`);

const bytes = await readFile(new URL('../web/wasm/mxm_market.wasm', import.meta.url));
const E = await Engine.load(bytes);
console.log(`Engine v${E.versionString} · ${E.reportFields.length} field laporan · ${E.seriesFields.length} seri`);

// 1) Matematika dasar vs Math.*
for (const x of [-700, -20, -1.5, -1e-9, 0, 1e-9, 0.3, 1, 2.5, 10, 300, 709]) close(E.exp(x), Math.exp(x), 4e-15, `exp(${x})`);
for (const x of [1e-300, 1e-9, 0.1, 0.5, 1, 1.0000001, 2, 10, 1e5, 1e300]) close(E.log(x), Math.log(x), 4e-15, `log(${x})`);
// nilai acuan scipy.stats.norm
const cdfRef = [[-5, 2.866515718791939e-07], [-1.96, 0.024997895148220435], [0, 0.5], [1, 0.8413447460685429], [3.2, 0.9993128620620841]];
for (const [x, r] of cdfRef) close(E.normCdf(x), r, 1e-12, `norm_cdf(${x})`);
const ppfRef = [[0.001, -3.090232306167813], [0.05, -1.6448536269514729], [0.5, 0], [0.975, 1.959963984540054], [0.9999, 3.719016485455709]];
for (const [p, r] of ppfRef) close(E.normPpf(p), r, 1e-12, `norm_ppf(${p})`);

// 2) Universe & titik jangkar
const U = buildUniverse(E);
ok(U.size === 18, `universe berisi 18 aset (dapat ${U.size})`);
for (const def of ANCHORED) {
  const a = U.get(def.id);
  for (const m of a.anchorsMeta) close(a.c[m.i], m.v, 1e-9, `${def.id} jangkar ${m.date}`);
  ok(a.c.every((x) => x > 0 && Number.isFinite(x)), `${def.id} harga positif & finite`);
  ok(a.dates[a.dates.length - 1] === '2026-11-30', `${def.id} berakhir 30 Nov 2026`);
}

// 3) Analisis setiap aset
for (const [id, a] of U) {
  const bench = a.bench ? alignTo(a, U.get(a.bench)) : null;
  const { report: R, series: S } = E.analyze(a, bench, 0.04);
  ok(Number.isFinite(R.vol_ann) && R.vol_ann > 0 && R.vol_ann < 3, `${id} vol_ann wajar (${R.vol_ann})`);
  ok(R.mdd <= 0 && R.mdd > -1, `${id} MDD dalam (-1, 0]`);
  ok(R.s_total >= 0 && R.s_total <= 100, `${id} skor total 0..100 (${R.s_total})`);
  ok(R.s_risk >= 0 && R.s_risk <= 100, `${id} skor risiko 0..100`);
  ok(R.rsi >= 0 && R.rsi <= 100, `${id} RSI 0..100`);
  ok(R.g_ok === 1 && R.g_persist < 1 && R.g_alpha >= 0 && R.g_beta >= 0, `${id} GARCH valid (${R.g_alpha?.toFixed(3)}, ${R.g_beta?.toFixed(3)})`);
  ok(R.h_ok === 1 && R.h_bull_prob >= 0 && R.h_bull_prob <= 1, `${id} HMM valid`);
  ok(R.cvar95_h >= R.var95_h, `${id} CVaR ≥ VaR`);
  ok(S.drawdown.length === a.c.length, `${id} panjang seri`);
  if (bench) ok(Number.isFinite(R.beta), `${id} beta terhitung`);
}

// 4) Kasus terkontrol: GBM dengan vol diketahui → estimasi mendekati
{
  const n = 2000, c = new Float64Array(n);
  let s = 100, seed = 42;
  const rnd = () => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed / 2147483648; };
  const gauss = () => Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd());
  for (let i = 0; i < n; i++) { s *= Math.exp(0.0003 + 0.01 * gauss()); c[i] = s; }
  const { report: R } = E.analyze({ c, o: c, h: c, l: c, v: null }, c, 0.0);
  close(R.vol_ann, 0.01 * Math.sqrt(252), 0.08, 'vol GBM terestimasi');
  close(R.beta, 1, 1e-9, 'beta terhadap diri sendiri = 1');
  close(R.corr_b, 1, 1e-9, 'korelasi terhadap diri sendiri = 1');
}

// 5) Monte Carlo
{
  const mc = E.monteCarlo({ model: MC_MODELS.gbm, S0: 100, mu_d: 0, sigma_d: 0.01, horizon: 252, paths: 20000, seed: 3, target: 120, stop: 85 });
  const med = mc.bands[3][252];
  close(med, 100 * Math.exp(-0.5 * 0.01 * 0.01 * 252), 0.02, 'median GBM ≈ S0·e^{-σ²T/2}');
  close(mc.stats.mean, 100, 0.02, 'mean GBM (drift 0) ≈ S0');
  ok(mc.stats.prob_target_first <= mc.stats.prob_target, 'P(target dulu) ≤ P(target)');
  for (const m of Object.values(MC_MODELS)) {
    const r = E.monteCarlo({ model: m, S0: 50, mu_d: 0.0002, sigma_d: 0.02, g_omega: 0.000016, g_alpha: 0.08, g_beta: 0.88, var0: 0.0004,
      hist: Float64Array.from({ length: 300 }, (_, i) => Math.sin(i) * 0.02), j_lambda_d: 0.02, j_mu: -0.03, j_sigma: 0.05,
      horizon: 60, paths: 3000, seed: 9 });
    ok(r.bands.every((b) => b.every(Number.isFinite)), `MC model ${m} pita finite`);
    ok(r.bands[0][60] <= r.bands[3][60] && r.bands[3][60] <= r.bands[6][60], `MC model ${m} kuantil terurut`);
  }
}

// 6) Portofolio
{
  const ids = ['SPX', 'IHSG', 'XAU', 'BRENT', 'BTC'];
  const { prices } = commonDates(ids.map((id) => U.get(id)));
  const rows = prices.map((p) => Float64Array.from({ length: p.length - 1 }, (_, i) => p[i + 1] / p[i] - 1));
  const P = E.portfolio(rows, { rf: 0.04 });
  for (const p of P.portfolios) {
    const s = p.w.reduce((a, b) => a + b, 0);
    close(s, 1, 1e-9, `${p.name}: bobot berjumlah 1`);
    ok(p.w.every((w) => w >= -1e-12), `${p.name}: long-only`);
    close(p.rc.reduce((a, b) => a + b, 0), 1, 1e-6, `${p.name}: kontribusi risiko berjumlah 1`);
  }
  const [ew, mv, ms, rp] = P.portfolios;
  ok(mv.vol <= ew.vol + 1e-12 && mv.vol <= rp.vol + 1e-12 && mv.vol <= ms.vol + 1e-12, 'MinVar punya vol terendah');
  ok(ms.sharpe >= Math.max(ew.sharpe, mv.sharpe, rp.sharpe) - 1e-9, 'MaxSharpe punya Sharpe tertinggi');
  const rc = rp.rc; ok(Math.max(...rc) - Math.min(...rc) < 1e-6, 'Risk parity: kontribusi setara');
  ok(P.corr.every((row, i) => Math.abs(row[i] - 1) < 1e-12), 'diagonal korelasi = 1');
}

// 7) Valuasi
{
  const v = E.valuation({ price: 100, eps: 5, bvps: 40, dps: 2, g1: 0.1, years: 5, gTerm: 0.03, r: 0.1, fcfConv: 1, bondY: 0.045 });
  // DCF manual
  let cf = 5, d = 1, s = 0; for (let t = 1; t <= 5; t++) { cf *= 1.1; d *= 1.1; s += cf / d; }
  const ref = s + cf * 1.03 / (0.1 - 0.03) / d;
  close(v.dcf, ref, 1e-12, 'DCF dua tahap');
  close(v.ddm, 2 * 1.03 / 0.07, 1e-12, 'Gordon DDM');
  close(v.graham, Math.sqrt(22.5 * 5 * 40), 1e-12, 'Graham number');
  const back = E.valuation({ price: v.dcf, eps: 5, bvps: 40, dps: 2, g1: 0.0, years: 5, gTerm: 0.03, r: 0.1, fcfConv: 1, bondY: 0.045 });
  close(back.implied_g, 0.1, 1e-9, 'reverse DCF memulihkan g1');
  close(v.sens[3][3], v.dcf, 1e-12, 'pusat matriks sensitivitas = DCF');
}

// 8) CSV round-trip
{
  const a = U.get('A-BANKSW');
  const parsed = parseCSV(sampleCSV(a, 200));
  ok(parsed.c.length === 200, 'CSV: 200 baris');
  close(parsed.c[199], +a.c[a.c.length - 1].toFixed(2), 1e-12, 'CSV: harga terakhir');
  const semi = 'Tanggal;Terakhir;Vol\n' + Array.from({ length: 80 }, (_, i) => `${String(1 + (i % 28)).padStart(2, '0')}/${String(1 + Math.floor(i / 28)).padStart(2, '0')}/2026;1.234,${i % 10}0;100`).join('\n');
  const p2 = parseCSV(semi);
  close(p2.c[0], 1234.0, 1e-12, 'CSV ; dengan koma desimal');
}

console.log(`\n${passed} lulus, ${failed} gagal · heap terpakai ${(E.heapUsed() / 1024).toFixed(0)} KiB`);
process.exit(failed ? 1 : 0);
