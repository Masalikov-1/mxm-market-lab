// MXM Market Lab — format angka & tanggal (locale id-ID)
const nf = new Map();
const getNF = (min, max) => {
  const k = `${min}:${max}`;
  if (!nf.has(k)) nf.set(k, new Intl.NumberFormat('id-ID', { minimumFractionDigits: min, maximumFractionDigits: max }));
  return nf.get(k);
};

export const ok = (x) => typeof x === 'number' && Number.isFinite(x);
export const num = (x, d = 2) => (ok(x) ? getNF(d, d).format(x).replace('-', '−') : '—');
export const pct = (x, d = 1, sign = false) => {
  if (!ok(x)) return '—';
  const s = getNF(d, d).format(Math.abs(x * 100));
  return `${x < 0 ? '−' : sign && x > 0 ? '+' : ''}${s}%`;
};
export const pp = (x, d = 1) => (ok(x) ? `${num(x, d)}` : '—');
export const price = (x, dec = 2) => (ok(x) ? getNF(dec, dec).format(x) : '—');
export const compact = (x) => {
  if (!ok(x)) return '—';
  const a = Math.abs(x);
  if (a >= 1e12) return `${num(x / 1e12, 2)} T`;
  if (a >= 1e9) return `${num(x / 1e9, 2)} M`;
  if (a >= 1e6) return `${num(x / 1e6, 1)} jt`;
  if (a >= 1e3) return `${num(x / 1e3, 1)} rb`;
  return num(x, 0);
};
export const priceDec = (asset, x) => {
  if (asset?.dec != null) return asset.dec;
  return Math.abs(x) >= 1000 ? 0 : 2;
};

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des'];
const MONTHS_LONG = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
export const dateShort = (s) => `${+s.slice(8, 10)} ${MONTHS[+s.slice(5, 7) - 1]} ${s.slice(2, 4)}`;
export const dateLong = (s) => `${+s.slice(8, 10)} ${MONTHS_LONG[+s.slice(5, 7) - 1]} ${s.slice(0, 4)}`;
export const monthLabel = (s) => `${MONTHS[+s.slice(5, 7) - 1]}${s.slice(5, 7) === '01' ? ` ${s.slice(2, 4)}` : ''}`;

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

/** Arah: ▲ naik, ▼ turun — warna tidak pernah satu-satunya penanda. */
export const arrow = (x) => (!ok(x) || x === 0 ? '■' : x > 0 ? '▲' : '▼');
export const tone = (x) => (!ok(x) || x === 0 ? 'flat' : x > 0 ? 'up' : 'down');
