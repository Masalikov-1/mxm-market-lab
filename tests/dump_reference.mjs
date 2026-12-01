// Membuang data uji + keluaran engine ke JSON untuk diverifikasi tools/verify_numerics.py
import { readFile } from 'node:fs/promises';
import { Engine } from '../web/js/engine.js';
import { buildUniverse, alignTo, commonDates } from '../web/js/market.js';

const E = await Engine.load(await readFile(new URL('../web/wasm/mxm_market.wasm', import.meta.url)));
const U = buildUniverse(E);
const arr = (x) => (x ? Array.from(x, (v) => (Number.isFinite(v) ? v : null)) : null);
const out = { assets: {} };
for (const id of ['A-AICHIP', 'IHSG', 'A-BANKSW']) {
  const a = U.get(id);
  const bench = alignTo(a, U.get(a.bench || 'SPX'));
  const { report, series } = E.analyze(a, bench, 0.04);
  const ser = {};
  for (const [k, v] of Object.entries(series)) ser[k] = arr(v);
  const rep = {};
  for (const [k, v] of Object.entries(report)) rep[k] = Number.isFinite(v) ? v : null;
  out.assets[id] = { o: arr(a.o), h: arr(a.h), l: arr(a.l), c: arr(a.c), v: arr(a.v), bench: arr(bench), report: rep, series: ser };
}
const ids = ['SPX', 'IHSG', 'XAU', 'BRENT', 'BTC', 'A-UTIL'];
const { prices } = commonDates(ids.map((id) => U.get(id)));
const rows = prices.map((p) => Array.from({ length: p.length - 1 }, (_, i) => p[i + 1] / p[i] - 1));
const P = E.portfolio(rows.map((r) => Float64Array.from(r)), { rf: 0.04, shrink: false });
out.portfolio = { rows, rf: 0.04, mu: P.mu, cov: P.cov, portfolios: P.portfolios.map((p) => ({ name: p.name, w: p.w, sharpe: p.sharpe, vol: p.vol })) };
process.stdout.write(JSON.stringify(out));
