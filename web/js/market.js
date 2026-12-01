// MXM Market Lab — membangun universe aset dari data berjangkar, arketipe,
// dan CSV impor; serta utilitas penyelarasan tanggal.
import { ANCHORED, ARCHETYPES } from './data.js';

const DAY = 86400000;
const toUTC = (s) => Date.UTC(+s.slice(0, 4), +s.slice(5, 7) - 1, +s.slice(8, 10));
const iso = (t) => new Date(t).toISOString().slice(0, 10);

/** Hari kerja (Senin–Jumat) inklusif. */
export function weekdays(start, end) {
  const out = [];
  for (let t = toUTC(start); t <= toUTC(end); t += DAY) {
    const d = new Date(t).getUTCDay();
    if (d !== 0 && d !== 6) out.push(iso(t));
  }
  return out;
}

/** Indeks hari kerja terakhir ≤ tanggal. */
function snapIndex(dates, date) {
  let lo = 0, hi = dates.length - 1, ans = 0;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (dates[mid] <= date) { ans = mid; lo = mid + 1; } else hi = mid - 1;
  }
  return ans;
}

// Guncangan "risiko global" bersama per tanggal (deterministik): hash FNV-1a → mulberry32 → Box–Muller.
function dateNormal(d) {
  let h = 0x811c9dc5;
  for (let i = 0; i < d.length; i++) { h ^= d.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  const rnd = () => { h = (h + 0x6D2B79F5) >>> 0; let t = h; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const u = rnd() || 1e-12, v = rnd();
  return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
}

export function buildAnchored(engine, def) {
  const dates = weekdays(def.anchors[0][0], def.anchors[def.anchors.length - 1][0]);
  const n = dates.length;
  const idx = [], vals = [], meta = [];
  for (const [d, v, status, src] of def.anchors) {
    const i = snapIndex(dates, d);
    if (idx.length && i <= idx[idx.length - 1]) continue;  // jaga indeks menaik
    idx.push(i); vals.push(v); meta.push({ i, date: d, v, status, src });
  }
  idx[idx.length - 1] = n - 1;
  idx[0] = 0;
  const common = Float64Array.from(dates, dateNormal);
  const c = engine.bridge(idx, vals, n, def.vol, def.ga, def.gb, def.seed, common, def.rho ?? 0);
  const { o, h, l } = engine.ohlcv(c, def.vol, 1, def.seed + 7);
  return {
    ...def, dates, o, h, l, c, v: null,
    anchorsMeta: meta,
    provenance: 'anchored',
    provenanceText: 'Jalur harian disintesis (Brownian bridge heteroskedastik dengan faktor risiko global bersama) melalui titik jangkar bersumber; OHLC intrahari disimulasikan. Statistik 52 minggu & korelasi ikut mencerminkan jalur sintetis.',
  };
}

export function buildArchetype(engine, def, factorAsset) {
  const c = engine.factor(factorAsset.c, def);
  const dv = def.idio / Math.sqrt(252) * 1.1;
  const { o, h, l, v } = engine.ohlcv(c, dv, def.baseVol, def.seed + 11);
  const last = c[c.length - 1];
  const fin = def.fin;
  return {
    ...def, kind: 'Arketipe', dec: def.ccy === 'IDR' ? 0 : 2,
    dates: factorAsset.dates, o, h, l, c, v,
    bench: def.factor === 'SPX' || def.ccy === 'USD' ? 'SPX' : 'IHSG',
    region: def.ccy === 'IDR' ? 'ID' : 'AS',
    fundamentals: {
      eps: last / fin.pe, bvps: last / fin.pb, dps: last * fin.dy, g: fin.g,
    },
    provenance: 'synthetic',
    provenanceText: `Arketipe SINTETIS — bukan saham nyata. Digerakkan faktor ${factorAsset.name} (β ${def.beta}) + idiosinkratik GARCH & lompatan.`,
  };
}

export function buildUniverse(engine) {
  const map = new Map();
  for (const def of ANCHORED) map.set(def.id, buildAnchored(engine, def));
  for (const def of ARCHETYPES) map.set(def.id, buildArchetype(engine, def, map.get(def.factor)));
  return map;
}

/** Harga `other` sejajar dengan tanggal `asset` (NaN bila tidak ada). */
export function alignTo(asset, other) {
  const m = new Map();
  other.dates.forEach((d, i) => m.set(d, other.c[i]));
  return Float64Array.from(asset.dates, (d) => (m.has(d) ? m.get(d) : NaN));
}

/** Tanggal bersama untuk beberapa aset + matriks harga. */
export function commonDates(assets) {
  let set = new Set(assets[0].dates);
  for (const a of assets.slice(1)) { const s = new Set(a.dates); set = new Set([...set].filter((d) => s.has(d))); }
  const dates = [...set].sort();
  const prices = assets.map((a) => {
    const m = new Map(); a.dates.forEach((d, i) => m.set(d, a.c[i]));
    return Float64Array.from(dates, (d) => m.get(d));
  });
  return { dates, prices };
}

export function sliceAsset(a, i0, i1) {
  const s = (x) => (x ? x.slice(i0, i1) : null);
  return { ...a, dates: a.dates.slice(i0, i1), o: s(a.o), h: s(a.h), l: s(a.l), c: s(a.c), v: s(a.v) };
}

// ------------------------------------------------------------------- CSV
function parseNum(s, decimalComma) {
  if (s == null) return NaN;
  let t = String(s).trim().replace(/^"|"$/g, '');
  if (!t || /^(null|nan|-)$/i.test(t)) return NaN;
  if (decimalComma) t = t.replace(/\./g, '').replace(',', '.');
  else t = t.replace(/,/g, '');
  return Number(t);
}

function parseDate(s, order) {
  const t = String(s).trim().replace(/^"|"$/g, '');
  let m = t.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = t.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})/);
  if (m) {
    const [a, b] = order === 'mdy' ? [m[2], m[1]] : [m[1], m[2]];
    return `${m[3]}-${b.padStart(2, '0')}-${a.padStart(2, '0')}`;
  }
  const d = new Date(t);
  return isNaN(d) ? null : iso(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
}

/**
 * Format yang didukung: ekspor Yahoo Finance / Investing.com / Stooq / buatan sendiri.
 * Kolom minimal: Date + Close (Adj Close dipakai bila ada). Pemisah , ; atau tab.
 */
export function parseCSV(text) {
  const lines = text.replace(/\r/g, '').split('\n').filter((l) => l.trim());
  if (lines.length < 3) throw new Error('CSV terlalu pendek.');
  const sep = [';', '\t', ','].find((s) => lines[0].includes(s)) || ',';
  const splitRe = new RegExp(`${sep === '\t' ? '\\t' : sep}(?=(?:[^"]*"[^"]*")*[^"]*$)`);
  const head = lines[0].split(splitRe).map((h) => h.trim().replace(/^"|"$/g, '').toLowerCase());
  const find = (...names) => head.findIndex((h) => names.some((n) => h === n || h.startsWith(n)));
  const iD = find('date', 'tanggal', 'time', 'datetime');
  const iAdj = find('adj close', 'adj_close', 'adjclose');
  const iC = find('close', 'price', 'terakhir', 'penutupan', 'last');
  const iO = find('open', 'pembukaan'), iH = find('high', 'tertinggi'), iL = find('low', 'terendah');
  const iV = find('volume', 'vol');
  if (iD < 0 || (iC < 0 && iAdj < 0)) throw new Error('Kolom "Date" dan "Close" tidak ditemukan.');
  const decimalComma = sep === ';';
  const raw = lines.slice(1).map((l) => l.split(splitRe));
  // deteksi urutan tanggal DD/MM vs MM/DD
  let order = 'dmy';
  for (const r of raw) {
    const m = String(r[iD]).match(/^"?(\d{1,2})[-/.](\d{1,2})[-/.]\d{4}/);
    if (m && +m[2] > 12) { order = 'mdy'; break; }
    if (m && +m[1] > 12) { order = 'dmy'; break; }
  }
  const rows = [];
  for (const r of raw) {
    const date = parseDate(r[iD], order);
    const close = parseNum(r[iC >= 0 ? iC : iAdj], decimalComma);
    const adj = iAdj >= 0 ? parseNum(r[iAdj], decimalComma) : close;
    if (!date || !(close > 0)) continue;
    const k = adj > 0 ? adj / close : 1;
    const op = iO >= 0 ? parseNum(r[iO], decimalComma) * k : NaN;
    const hi = iH >= 0 ? parseNum(r[iH], decimalComma) * k : NaN;
    const lo = iL >= 0 ? parseNum(r[iL], decimalComma) * k : NaN;
    const c = adj > 0 ? adj : close;
    rows.push({
      date, c,
      o: op > 0 ? op : c, h: hi > 0 ? Math.max(hi, c) : c, l: lo > 0 ? Math.min(lo, c) : c,
      v: iV >= 0 ? parseNum(r[iV], decimalComma) : NaN,
    });
  }
  rows.sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
  const dedup = rows.filter((r, i) => i === 0 || r.date !== rows[i - 1].date);
  if (dedup.length < 60) throw new Error(`Hanya ${dedup.length} baris valid — minimal 60 hari data.`);
  const hasV = dedup.some((r) => r.v > 0);
  return {
    dates: dedup.map((r) => r.date),
    o: Float64Array.from(dedup, (r) => r.o), h: Float64Array.from(dedup, (r) => r.h),
    l: Float64Array.from(dedup, (r) => r.l), c: Float64Array.from(dedup, (r) => r.c),
    v: hasV ? Float64Array.from(dedup, (r) => (r.v > 0 ? r.v : 0)) : null,
  };
}

export function sampleCSV(asset, n = 260) {
  const i0 = Math.max(0, asset.c.length - n);
  const rows = ['Date,Open,High,Low,Close,Volume'];
  for (let i = i0; i < asset.c.length; i++) {
    rows.push([asset.dates[i], asset.o[i].toFixed(2), asset.h[i].toFixed(2), asset.l[i].toFixed(2),
      asset.c[i].toFixed(2), asset.v ? Math.round(asset.v[i]) : 0].join(','));
  }
  return rows.join('\n');
}
