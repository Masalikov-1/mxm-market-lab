// MXM Market Lab — kolase cut-paper Renaisans dengan efek morph antar-slide.
// Ilustrasi vektor original (terinspirasi arsitektur Firenze), tanpa dependensi.
// Setiap potongan adalah <g> yang posisi, skala, rotasi, dan opasitasnya diinterpolasi
// antar-komposisi; kertas sobek (tondo) ikut berubah bentuk lewat interpolasi titik radial.

const W = 600, H = 520, CX = 300, CY = 268;
const DUR = 1100, STAGGER = 42, AUTO_MS = 7500;
const NS = 'http://www.w3.org/2000/svg';

const C = {
  ink: '#2A221B', paper: '#F2E7D2', parchment: '#F6ECD8', marble: '#EBE1CC', marbleL: '#F7EFE0',
  green: '#6E7A66', pink: '#C9937F', terra: '#C46A43', terraD: '#9F512F', terraL: '#E08E63',
  stone: '#D7C5A5', stoneD: '#B39D78', sky: '#AFBDC1', skyD: '#8F9FA5', skyL: '#C6D1D4',
  gold: '#D4A949', goldD: '#A9802E', goldL: '#F2D88E', gull: '#F6F0E4', orange: '#FB6A0A', void: '#3A2E25', leather: '#6E3A24',
};

function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

// ------------------------------------------------------------------ potongan
const LILY = 'M0 -30 C8 -20 9 -8 3 4 L3 8 L12 8 C20 -2 30 -6 34 2 C28 -2 22 2 20 10 L6 14 L6 18 L14 18 L14 22 L4 22 L4 30 L-4 30 L-4 22 L-14 22 L-14 18 L-6 18 L-6 14 L-20 10 C-22 2 -28 -2 -34 2 C-30 -6 -20 -2 -12 8 L-3 8 L-3 4 C-9 -8 -8 -20 0 -30 Z';

function sky() {
  return `<circle r="118" fill="${C.sky}"/><circle cx="-26" cy="-28" r="78" fill="${C.skyL}" opacity=".55"/>`;
}

function cloud() {
  return `<path d="M-92 22 C-116 22 -118 -8 -94 -14 C-96 -46 -54 -54 -38 -30 C-30 -64 22 -68 34 -34 C52 -54 94 -42 88 -10 C114 -8 114 22 92 22 Z" fill="${C.skyD}"/>
  <path d="M-94 -14 C-96 -46 -54 -54 -38 -30 C-30 -64 22 -68 34 -34 C52 -54 94 -42 88 -10 C62 -20 22 -22 -10 -16 C-40 -12 -70 -10 -94 -14Z" fill="${C.skyL}"/>
  <path d="M6 20 L-14 58 L2 58 L-10 96 L26 46 L10 46 L24 20Z" fill="${C.orange}"/>
  <path d="M-62 30 l-8 18 M-40 30 l-8 18 M48 30 l-8 18 M70 30 l-8 18" stroke="${C.skyD}" stroke-width="3" stroke-linecap="round"/>`;
}

function tower() {
  const secs = [[0, -84], [-84, -156], [-156, -232], [-232, -310]];
  let g = `<rect x="-32" y="-318" width="64" height="318" fill="${C.marble}"/>`;
  g += `<rect x="12" y="-318" width="20" height="318" fill="${C.stoneD}" opacity=".32"/>`;
  secs.forEach(([y0, y1], k) => {
    g += `<rect x="-32" y="${y1}" width="64" height="5" fill="${C.green}"/>`;
    g += `<rect x="-24" y="${y1 + 10}" width="48" height="${y0 - y1 - 16}" fill="none" stroke="${C.green}" stroke-width="2.5"/>`;
    const top = y1 + 14, h = y0 - y1 - 26;
    const win = (x, w) => `<path d="M${x - w / 2} ${top + h} V${top + w / 2} A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${top + w / 2} V${top + h} Z" fill="${C.void}"/>`;
    if (k === 0) g += `<rect x="-17" y="${y1 + 18}" width="34" height="${y0 - y1 - 32}" fill="${C.pink}" opacity=".85"/>`;
    else if (k === 3) g += win(0, 30) + `<path d="M0 ${top + 14} V${top + h}" stroke="${C.marble}" stroke-width="2.5"/>`;
    else g += win(-9, 13) + win(9, 13);
  });
  g += `<rect x="-38" y="-328" width="76" height="11" fill="${C.marble}"/><rect x="-38" y="-319" width="76" height="3" fill="${C.green}"/>`;
  for (let x = -34; x <= 30; x += 8) g += `<rect x="${x}" y="-316" width="4" height="5" fill="${C.stoneD}"/>`;
  g += `<path d="M0 -328 V-356" stroke="${C.ink}" stroke-width="1.6"/><path d="M0 -356 L15 -351 L0 -346Z" fill="${C.orange}"/>`;
  g += `<rect x="-32" y="-318" width="2.2" height="318" fill="${C.marbleL}"/>`;
  return g;
}

function dome() {
  let g = `<rect x="-86" y="-62" width="172" height="62" fill="${C.marble}"/>
  <rect x="30" y="-62" width="56" height="62" fill="${C.stoneD}" opacity=".3"/>
  <rect x="-86" y="-62" width="172" height="7" fill="${C.green}"/><rect x="-86" y="-7" width="172" height="7" fill="${C.green}"/>
  <path d="M-30 -55 V-7 M30 -55 V-7" stroke="${C.green}" stroke-width="3"/>`;
  for (const x of [-58, 0, 58]) g += `<circle cx="${x}" cy="-31" r="11" fill="${C.void}" stroke="${C.green}" stroke-width="4"/>`;
  g += `<path d="M-80 -62 C-80 -140 -42 -176 0 -184 C42 -176 80 -140 80 -62 Z" fill="${C.terra}"/>
  <path d="M0 -184 C42 -176 80 -140 80 -62 L30 -62 C32 -122 20 -164 0 -184Z" fill="${C.terraD}" opacity=".85"/>
  <path d="M-66 -72 C-66 -128 -38 -162 -12 -176" stroke="${C.terraL}" stroke-width="4" fill="none" stroke-linecap="round" opacity=".75"/>
  <path d="M0 -184 L0 -66 M0 -184 C-24 -170 -48 -122 -48 -66 M0 -184 C24 -170 48 -122 48 -66" stroke="${C.marbleL}" stroke-width="5" fill="none"/>
  <rect x="-86" y="-70" width="172" height="9" fill="${C.marbleL}"/>
  <rect x="-12" y="-206" width="24" height="24" fill="${C.marbleL}"/>
  <path d="M-6 -202 V-188 M6 -202 V-188" stroke="${C.void}" stroke-width="3"/>
  <path d="M-15 -206 L0 -226 L15 -206Z" fill="${C.marble}"/><circle cy="-231" r="5.5" fill="${C.gold}"/>`;
  return g;
}

function loggia() {
  let g = `<path d="M-152 -94 L152 -94 L128 -122 L-128 -122Z" fill="${C.terra}"/>
  <path d="M30 -94 L152 -94 L128 -122 L20 -122Z" fill="${C.terraD}" opacity=".7"/>
  <rect x="-142" y="-96" width="284" height="18" fill="${C.marbleL}"/>`;
  for (let x = -138; x < 140; x += 9) g += `<rect x="${x}" y="-82" width="4" height="4" fill="${C.stoneD}"/>`;
  g += `<rect x="-142" y="-78" width="284" height="78" fill="${C.stone}"/>
  <rect x="70" y="-78" width="72" height="78" fill="${C.stoneD}" opacity=".35"/>`;
  for (const cx of [-104, -52, 0, 52, 104]) {
    g += `<path d="M${cx - 20} 0 V-46 A20 20 0 0 1 ${cx + 20} -46 V0 Z" fill="${C.void}"/>`;
    g += `<path d="M${cx - 20} 0 V-46 A20 20 0 0 1 ${cx + 20} -46 V0" fill="none" stroke="${C.marbleL}" stroke-width="3"/>`;
  }
  g += `<rect x="-142" y="-4" width="284" height="4" fill="${C.stoneD}"/><rect x="-142" y="-78" width="2.2" height="78" fill="${C.marbleL}"/>`;
  return g;
}

function palazzo() {
  let g = `<rect x="-55" y="-172" width="110" height="172" fill="${C.stone}"/>
  <rect x="18" y="-172" width="37" height="172" fill="${C.stoneD}" opacity=".4"/>`;
  for (let y = -158; y < 0; y += 14) g += `<path d="M-55 ${y} H55" stroke="${C.ink}" stroke-opacity=".12"/>`;
  for (let x = -55; x < 55; x += 20) g += `<rect x="${x}" y="-186" width="12" height="16" fill="${C.stone}"/>`;
  for (const [x, y] of [[-30, -132], [0, -132], [30, -132], [-30, -80], [0, -80], [30, -80]]) {
    g += `<path d="M${x - 7} ${y + 22} V${y + 7} A7 7 0 0 1 ${x + 7} ${y + 7} V${y + 22} Z" fill="${C.void}"/>`;
  }
  g += `<path d="M-14 0 V-30 A14 14 0 0 1 14 -30 V0Z" fill="${C.void}"/>
  <rect x="-20" y="-276" width="40" height="92" fill="${C.stone}"/><rect x="6" y="-276" width="14" height="92" fill="${C.stoneD}" opacity=".45"/>
  <circle cy="-232" r="11" fill="${C.marbleL}" stroke="${C.ink}" stroke-width="1.2"/><path d="M0 -232 V-240 M0 -232 L6 -229" stroke="${C.ink}" stroke-width="1.4"/>
  <path d="M-8 -196 V-208 A8 8 0 0 1 8 -208 V-196Z" fill="${C.void}"/>`;
  for (let x = -20; x < 20; x += 10) g += `<rect x="${x}" y="-288" width="6" height="12" fill="${C.stone}"/>`;
  g += `<rect x="-55" y="-172" width="2.2" height="172" fill="${C.marbleL}"/>`;
  return g;
}

function chart() {
  const w = 300, h = 132, r = prng(7);
  let d = `M${-w / 2} ${-h / 2}`;
  for (let x = -w / 2 + 10; x <= w / 2; x += 10) d += ` L${x} ${(-h / 2 + (r() - 0.5) * 6).toFixed(1)}`;
  d += ` L${w / 2} ${h / 2}`;
  for (let x = w / 2 - 10; x >= -w / 2; x -= 10) d += ` L${x} ${(h / 2 + (r() - 0.5) * 6).toFixed(1)}`;
  let g = `<path d="${d} Z" fill="${C.parchment}"/>`;
  for (let y = -36; y <= 44; y += 20) g += `<path d="M${-w / 2 + 14} ${y} H${w / 2 - 14}" stroke="${C.ink}" stroke-opacity=".09"/>`;
  // pola terkurasi: koreksi, dasar ganda, lalu pemulihan
  const seq = [14, 22, 10, -2, 6, -12, -24, -14, -30, -18, -26, -8, 4, -4, 14, 26, 18, 34];
  const sma = [], closes = [];
  let prev = 6;
  for (let i = 0; i < seq.length; i++) {
    const x = -w / 2 + 26 + i * 14.6, o = prev, c = seq[i];
    const hi = Math.max(o, c) + 3 + r() * 6, lo = Math.min(o, c) - 3 - r() * 6;
    const up = c >= o, yo = -o + 4, yc = -c + 4;
    g += `<path d="M${x} ${(-hi + 4).toFixed(1)} V${(-lo + 4).toFixed(1)}" stroke="${C.ink}" stroke-width="1.2"/>`;
    g += `<rect x="${x - 4}" y="${Math.min(yo, yc).toFixed(1)}" width="8" height="${Math.max(2, Math.abs(yc - yo)).toFixed(1)}" ${up ? `fill="${C.parchment}" stroke="${C.ink}" stroke-width="1.2"` : `fill="${C.ink}"`}/>`;
    closes.push([x, yc]);
    prev = c;
  }
  for (let i = 0; i < closes.length; i++) {
    const s = closes.slice(Math.max(0, i - 3), i + 1);
    sma.push([closes[i][0], s.reduce((a, b) => a + b[1], 0) / s.length]);
  }
  g += `<path d="M${sma.map((p) => `${p[0].toFixed(1)} ${p[1].toFixed(1)}`).join(' L')}" fill="none" stroke="${C.terra}" stroke-width="2.2" stroke-linecap="round"/>`;
  g += `<text x="${-w / 2 + 14}" y="${-h / 2 + 17}" font-family="Inter, system-ui, sans-serif" font-size="9" font-weight="600" letter-spacing="1.6" fill="${C.ink}" opacity=".7">MXM · ANALISIS</text>`;
  return g;
}

function ledger() {
  const r = prng(11);
  let g = `<path d="M0 -60 Q-62 -80 -126 -64 L-126 86 Q-62 72 0 90 Q62 72 126 86 L126 -64 Q62 -80 0 -60Z" fill="${C.leather}"/>
  <path d="M0 -66 Q-58 -84 -118 -70 L-118 76 Q-58 62 0 80 Z" fill="${C.parchment}"/>
  <path d="M0 -66 Q58 -84 118 -70 L118 76 Q58 62 0 80 Z" fill="#EFE3CB"/>
  <path d="M0 -66 V80" stroke="${C.ink}" stroke-opacity=".3" stroke-width="2"/>
  <text x="-60" y="-46" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="17" fill="${C.ink}">Dare</text>
  <text x="60" y="-46" text-anchor="middle" font-family="'Cormorant Garamond', Georgia, serif" font-style="italic" font-size="17" fill="${C.ink}">Avere</text>
  <path d="M-34 -36 V66 M86 -36 V66" stroke="#B4472F" stroke-opacity=".55" stroke-width="1.2"/>`;
  for (let y = -30; y <= 62; y += 12) {
    g += `<path d="M-110 ${y} Q-56 ${y - 6} -8 ${y + 2}" fill="none" stroke="${C.ink}" stroke-opacity=".12"/>`;
    g += `<path d="M8 ${y + 2} Q56 ${y - 6} 110 ${y}" fill="none" stroke="${C.ink}" stroke-opacity=".12"/>`;
    if (y < 56) {
      const a = 14 + r() * 20, b = 10 + r() * 14;
      g += `<path d="M-100 ${y - 3} h${a.toFixed(1)} M${(-12 - b).toFixed(1)} ${y - 2} h${b.toFixed(1)} M18 ${y - 2} h${(a * 0.8).toFixed(1)} M${(104 - b).toFixed(1)} ${y - 3} h${b.toFixed(1)}" stroke="${C.ink}" stroke-opacity=".55" stroke-width="1.4" stroke-linecap="round"/>`;
    }
  }
  return g;
}

function florin() {
  return `<circle r="47" fill="${C.goldD}"/><circle r="42.5" fill="${C.gold}"/>
  <circle r="35.5" fill="none" stroke="${C.goldD}" stroke-width="1.8" stroke-dasharray="1.4 4.2"/>
  <path d="${LILY}" fill="${C.goldD}" transform="scale(.92)"/>
  <path d="M-31 -21 A38 38 0 0 1 9 -40" stroke="${C.goldL}" stroke-width="3.2" fill="none" stroke-linecap="round" opacity=".85"/>`;
}

function scales() {
  const coin = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="15" ry="5" fill="${C.goldD}"/><ellipse cx="${x}" cy="${y - 2}" rx="15" ry="5" fill="${C.gold}"/>`;
  return `<path d="M-48 0 L48 0 L32 -16 L-32 -16Z" fill="${C.goldD}"/>
  <rect x="-5" y="-196" width="10" height="182" fill="${C.gold}"/><rect x="2" y="-196" width="3" height="182" fill="${C.goldD}" opacity=".6"/>
  <circle cy="-206" r="9" fill="${C.gold}"/>
  <g class="beam" transform="translate(0 -190)">
    <rect x="-120" y="-4" width="240" height="8" rx="4" fill="${C.goldD}"/>
    <path d="M-112 0 L-142 80 M-112 0 L-82 80 M112 0 L82 80 M112 0 L142 80" stroke="${C.ink}" stroke-opacity=".55" stroke-width="1.3"/>
    <path d="M-150 80 Q-112 114 -74 80 Z" fill="${C.gold}"/><path d="M74 80 Q112 114 150 80 Z" fill="${C.gold}"/>
    <path d="M-150 80 H-74 M74 80 H150" stroke="${C.goldD}" stroke-width="3"/>
    ${coin(-112, 76)}${coin(-112, 68)}${coin(-112, 60)}
    <path d="M96 76 V56 L112 44 L128 56 V76Z" fill="${C.terra}"/><path d="M106 76 V64 H118 V76" fill="${C.void}"/>
  </g>`;
}

function gull(k) {
  return `<g class="gull" data-k="${k}"><g class="flap"><path d="M-30 2 C-20 -12 -10 -14 0 0 C10 -14 20 -12 30 2 C20 -4 10 -2 2 6 L-2 6 C-10 -2 -20 -4 -30 2Z" fill="${C.gull}" stroke="${C.ink}" stroke-width=".8"/>
  <path d="M-30 2 L-23 -4 L-20 1Z M30 2 L23 -4 L20 1Z" fill="${C.ink}"/></g><ellipse cy="3" rx="4" ry="2.6" fill="${C.gull}" stroke="${C.ink}" stroke-width=".6"/></g>`;
}
function birds() {
  return `<g transform="translate(0 0) scale(1.15)">${gull(0)}</g><g transform="translate(74 -38) scale(-.78 .78)">${gull(1)}</g><g transform="translate(-64 -56) scale(.6)">${gull(2)}</g>`;
}

function paths() {
  // jalur acak berbentuk kipas (gaya Monte Carlo), median ditebalkan
  const r = prng(17), N = 26, L = 250;
  const ends = [-128, -92, -58, -26, 0, 26, 58, 92, 124];
  return ends.map((end, i) => {
    let y = 0;
    const pts = ['0 0'];
    for (let k = 1; k <= N; k++) {
      const target = end * (k / N) ** 1.15;
      y += (target - y) * 0.35 + (r() - 0.5) * 9 * Math.sqrt(k / N + 0.15);
      pts.push(`${((k / N) * L).toFixed(1)} ${y.toFixed(1)}`);
    }
    const mid = i === 4;
    return `<path class="${mid ? '' : 'flow'}" d="M${pts.join(' L')}" fill="none" stroke="${mid ? C.terra : C.ink}" stroke-opacity="${mid ? 0.9 : 0.42}" stroke-width="${mid ? 2.3 : 1.2}" ${mid ? '' : 'stroke-dasharray="3 5"'} stroke-linejoin="round" stroke-linecap="round"/>
      <circle cx="${L}" cy="${y.toFixed(1)}" r="${mid ? 4 : 2.6}" fill="${mid ? C.terra : C.ink}" opacity=".75"/>`;
  }).join('') + `<circle r="5.5" fill="${C.orange}"/>`;
}

function ticks() {
  return `<rect x="-3" y="-246" width="6" height="24" fill="${C.orange}"/><rect x="-3" y="218" width="6" height="22" fill="${C.orange}"/>
  <rect x="-284" y="-3" width="24" height="6" fill="${C.orange}"/><rect x="260" y="-3" width="24" height="6" fill="${C.orange}"/>`;
}

// urutan z (belakang → depan) dan lapis bayangan (0 jauh · 1 tengah · 2 dekat · -1 tanpa)
const PIECES = [
  ['sky', sky, 0], ['cloud', cloud, 1], ['palazzo', palazzo, 1], ['tower', tower, 1], ['dome', dome, 1],
  ['loggia', loggia, 1], ['paths', paths, -1], ['chart', chart, 2], ['ledger', ledger, 2], ['scales', scales, 2],
  ['florin', florin, 2], ['birds', birds, 2], ['ticks', ticks, -1],
];

// ------------------------------------------------------------------ komposisi
// nilai: [x, y, skala, rotasi°, opasitas]
const HIDE = (x, y, s = 0.6, r = 0) => [x, y, s, r, 0];
export const SLIDES = [
  {
    id: 'pasar', label: 'Pasar', title: 'Loggia para pedagang',
    text: 'Ringkasan kondisi pasar per 30 November 2026: indeks, suku bunga, komoditas, dan enam tema penggerak.',
    note: 'Loggia del Mercato Nuovo di Firenze (1547–1551) dibangun sebagai pasar sutra dan barang mewah.',
    cta: 'Lihat indikator', paper: { a: 270, b: 200, n: 2.4, j: 0.035, seed: 3 },
    at: {
      sky: [395, 196, 1, 0, 0.95], cloud: HIDE(150, 110), palazzo: [458, 432, 0.8, 0, 1], tower: [186, 418, 0.95, 0, 1],
      dome: [318, 400, 1.04, 0, 1], loggia: [300, 462, 1, 0, 1], paths: HIDE(130, 250, 0.8), chart: HIDE(320, 240, 0.7, -4),
      ledger: HIDE(390, 360, 0.6), scales: HIDE(300, 440, 0.6), florin: [478, 118, 0.78, -8, 1], birds: [86, 172, 0.74, 0, 1], ticks: [CX, CY, 1, 0, 0.95],
    },
  },
  {
    id: 'analisis', label: 'Analisis', title: 'Menara pengukur & buku besar',
    text: 'Tren, momentum, sinyal teknikal, Skor Prospek, dan valuasi DCF untuk setiap aset.',
    note: 'Luca Pacioli memuat pembukuan berpasangan (dare/avere) dalam Summa de arithmetica, Venezia 1494.',
    cta: 'Buka Analisis', paper: { a: 252, b: 214, n: 3.4, j: 0.03, seed: 9 },
    at: {
      sky: [430, 168, 0.88, 0, 0.75], cloud: HIDE(160, 120), palazzo: HIDE(470, 430), tower: [138, 456, 1.16, 0, 1],
      dome: [478, 318, 0.55, 0, 0.92], loggia: HIDE(300, 480, 0.7), paths: HIDE(130, 250, 0.8), chart: [344, 232, 1.05, -4, 1],
      ledger: [392, 398, 0.95, 3, 1], scales: HIDE(300, 440, 0.6), florin: [528, 108, 0.5, 10, 1], birds: [236, 92, 0.56, 0, 1], ticks: [CX, CY, 1, 0, 0.95],
    },
  },
  {
    id: 'risiko', label: 'Risiko', title: 'Benteng di bawah awan badai',
    text: 'VaR & CVaR, drawdown, volatilitas GARCH(1,1), rezim HMM, dan uji tekanan skenario terkini.',
    note: 'Menara Palazzo Vecchio di Firenze (abad ke-14) menjulang sekitar 94 meter di atas Piazza della Signoria.',
    cta: 'Buka Risiko', paper: { a: 240, b: 226, n: 2.0, j: 0.06, seed: 21 },
    at: {
      sky: [384, 214, 1.06, 0, 0.85], cloud: [196, 146, 1.15, -3, 1], palazzo: [304, 478, 1.24, 0, 1], tower: [452, 462, 0.7, 0, 1],
      dome: [168, 478, 0.55, 0, 1], loggia: HIDE(300, 480, 0.7), paths: HIDE(130, 250, 0.8), chart: HIDE(330, 230, 0.7, -4),
      ledger: HIDE(400, 380, 0.6), scales: HIDE(300, 440, 0.6), florin: HIDE(500, 140, 0.4), birds: [436, 118, 0.62, 0, 1], ticks: [CX, CY, 1, 0, 0.95],
    },
  },
  {
    id: 'simulasi', label: 'Simulasi', title: 'Seribu jalur terbang',
    text: 'Monte Carlo GBM, GARCH, bootstrap, dan jump-diffusion — distribusi kemungkinan, bukan ramalan.',
    note: 'Nama "Monte Carlo" diberikan para ilmuwan Los Alamos pada 1940-an, merujuk kasino di Monako.',
    cta: 'Buka Simulasi', paper: { a: 286, b: 184, n: 2.2, j: 0.04, seed: 33 },
    at: {
      sky: [402, 276, 1.15, 0, 0.9], cloud: HIDE(160, 120), palazzo: HIDE(470, 430), tower: HIDE(250, 450, 0.5),
      dome: [130, 432, 0.75, 0, 1], loggia: [452, 448, 0.52, 0, 1], paths: [130, 259, 1.1, 0, 1], chart: HIDE(330, 230, 0.7, -4),
      ledger: HIDE(400, 380, 0.6), scales: HIDE(300, 440, 0.6), florin: HIDE(500, 380, 0.4), birds: [446, 190, 1.22, 0, 1], ticks: [CX, CY, 1, 0, 0.95],
    },
  },
  {
    id: 'portofolio', label: 'Portofolio', title: 'Timbangan & florin',
    text: 'Frontier efisien, varians minimum, Sharpe maksimum, dan paritas risiko dari engine WebAssembly.',
    note: 'Fiorino d’oro dicetak di Firenze sejak 1252 dan menjadi koin acuan perdagangan Eropa; teori portofolio Markowitz menyusul pada 1952.',
    cta: 'Buka Portofolio', paper: { a: 256, b: 210, n: 2.6, j: 0.035, seed: 47 },
    at: {
      sky: [300, 252, 1.26, 0, 0.7], cloud: HIDE(160, 120), palazzo: HIDE(470, 430), tower: [128, 462, 0.7, 0, 1],
      dome: [474, 452, 0.6, 0, 1], loggia: HIDE(300, 480, 0.7), paths: HIDE(130, 250, 0.8), chart: HIDE(330, 230, 0.7, -4),
      ledger: [446, 168, 0.66, 6, 1], scales: [300, 446, 1.15, 0, 1], florin: [170, 168, 0.95, -10, 1], birds: [494, 86, 0.45, 0, 1], ticks: [CX, CY, 1, 0, 0.95],
    },
  },
];

function paperPts(p) {
  const r = prng(p.seed), N = 72, out = [];
  for (let i = 0; i < N; i++) {
    const t = (i / N) * Math.PI * 2, c = Math.cos(t), s = Math.sin(t);
    const base = 1 / Math.pow(Math.abs(c / p.a) ** p.n + Math.abs(s / p.b) ** p.n, 1 / p.n);
    const k = 1 + (r() - 0.5) * 2 * p.j + (i % 2 ? -0.007 : 0.007);
    out.push([CX + c * base * k, CY + s * base * k]);
  }
  return out;
}
const pathOf = (pts) => `M${pts.map((q) => `${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L')}Z`;

function grainURL() {
  try {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 140;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(140, 140);
    const r = prng(5);
    for (let i = 0; i < img.data.length; i += 4) {
      const v = 120 + r() * 100;
      img.data[i] = v; img.data[i + 1] = v * 0.95; img.data[i + 2] = v * 0.86; img.data[i + 3] = r() < 0.5 ? 34 : 14;
    }
    ctx.putImageData(img, 0, 0);
    return cv.toDataURL('image/png');
  } catch { return null; }
}

// ------------------------------------------------------------------ mesin
const easeIO = (t) => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);
const easeSettle = (t) => { // mulai pelan, lewat ±3%, lalu mengendap
  const u = t ** 1.3, c1 = 0.9, c3 = c1 + 1;
  return 1 + c3 * (u - 1) ** 3 + c1 * (u - 1) ** 2;
};
let active = null;
export function disposeCollage() { if (active) { active.destroy(); active = null; } }

export function mountCollage(fig, { from = null, start = 'pasar', onCta } = {}) {
  disposeCollage();
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const grain = grainURL();
  const shadow = (id, dx, dy, b, a) => `<filter id="${id}" x="-25%" y="-25%" width="150%" height="160%"><feGaussianBlur in="SourceAlpha" stdDeviation="${b}"/><feOffset dx="${dx}" dy="${dy}" result="o"/><feComponentTransfer><feFuncA type="linear" slope="${a}"/></feComponentTransfer><feMerge><feMergeNode/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;
  fig.innerHTML = `
    <div class="collage-stage">
      <svg viewBox="0 0 ${W} ${H}" role="img" aria-labelledby="cg-title">
        <title id="cg-title">Kolase kertas Renaisans</title>
        <defs>${shadow('cg-s0', 2, 4, 2.5, 0.28)}${shadow('cg-s1', 3, 7, 4, 0.34)}${shadow('cg-s2', 5, 11, 6, 0.4)}${shadow('cg-sp', 6, 16, 12, 0.55)}
          ${grain ? `<pattern id="cg-grain" width="140" height="140" patternUnits="userSpaceOnUse"><image href="${grain}" width="140" height="140"/></pattern>` : ''}
          <clipPath id="cg-clip"><path id="cg-clip-path"/></clipPath></defs>
        <g filter="url(#cg-sp)"><path id="cg-paper" fill="${C.paper}"/></g>
        ${grain ? '<rect width="600" height="520" fill="url(#cg-grain)" clip-path="url(#cg-clip)" style="mix-blend-mode:multiply"/>' : ''}
        <path id="cg-edge" fill="none" stroke="#FBF5E9" stroke-width="2.4" stroke-linejoin="round" opacity=".9"/>
        ${PIECES.map(([id, fn, layer]) => `<g id="cg-${id}" ${layer >= 0 ? `filter="url(#cg-s${layer})"` : ''}>${fn()}</g>`).join('')}
      </svg>
    </div>
    <div class="seg collage-tabs" role="tablist" aria-label="Komposisi kolase per bagian aplikasi">
      ${SLIDES.map((s, i) => `<button type="button" role="tab" id="cg-tab-${s.id}" data-slide="${i}" aria-selected="false" aria-controls="cg-cap">${s.label}<span class="prog" aria-hidden="true"></span></button>`).join('')}
    </div>
    <div class="collage-cap" id="cg-cap" role="tabpanel">
      <h3 class="cg-title"></h3><p class="cg-text"></p><p class="cg-note"></p>
      <div class="cluster" style="--rata:center"><a class="btn cg-cta" href="#pasar"></a></div>
    </div>
    <p class="collage-credit">Ilustrasi vektor original MXM, terinspirasi arsitektur Firenze</p>`;

  const svg = fig.querySelector('svg');
  const els = Object.fromEntries(PIECES.map(([id]) => [id, svg.querySelector(`#cg-${id}`)]));
  const paper = svg.querySelector('#cg-paper'), edge = svg.querySelector('#cg-edge'), clip = svg.querySelector('#cg-clip-path');
  const gulls = [...svg.querySelectorAll('.gull .flap')];
  const beam = svg.querySelector('.beam');
  const flows = [...svg.querySelectorAll('.flow')];
  const tabs = [...fig.querySelectorAll('[role="tab"]')];
  const cap = fig.querySelector('.collage-cap');

  const idxOf = (id) => Math.max(0, SLIDES.findIndex((s) => s.id === id));
  let cur = idxOf(from || start);
  const val = {};
  for (const [id] of PIECES) val[id] = [...SLIDES[cur].at[id]];
  let paperNow = paperPts(SLIDES[cur].paper);
  let anim = null, raf = 0, visible = true, timer = 0, pausedUntil = 0, hover = false;

  const last = new Map();
  const setAttr = (el, k, v) => { const key = el.id + k; if (last.get(key) !== v) { el.setAttribute(k, v); last.set(key, v); } };
  let paperDirty = true;
  function apply(now) {
    const bob = reduce ? 0 : Math.sin(now / 900) * 3;
    for (const [id] of PIECES) {
      const [x, y, s, r, o] = val[id];
      const el = els[id];
      const rr = id === 'florin' && !reduce ? r + Math.sin(now / 1600) * 3 : r;
      const yy = id === 'birds' ? y + bob : y;
      setAttr(el, 'transform', `translate(${x.toFixed(2)} ${yy.toFixed(2)}) rotate(${rr.toFixed(2)}) scale(${s.toFixed(4)})`);
      const op = Math.max(0, Math.min(1, o));
      setAttr(el, 'opacity', op.toFixed(3));
      setAttr(el, 'display', op < 0.01 ? 'none' : 'inline');
    }
    if (!reduce) {
      gulls.forEach((g, k) => g.setAttribute('transform', `scale(1 ${(1 - 0.22 * (0.5 + 0.5 * Math.sin(now / 240 + k * 1.7))).toFixed(3)})`));
      beam.setAttribute('transform', `translate(0 -190) rotate(${(Math.sin(now / 1300) * 2.4).toFixed(2)})`);
      const off = -((now / 55) % 8);
      flows.forEach((f) => f.setAttribute('stroke-dashoffset', off.toFixed(2)));
    }
    if (paperDirty) {
      const d = pathOf(paperNow);
      paper.setAttribute('d', d); edge.setAttribute('d', d); clip.setAttribute('d', d);
      paperDirty = !!anim;
    }
  }

  function caption(i, instant) {
    const s = SLIDES[i];
    const fill = () => {
      cap.querySelector('.cg-title').textContent = s.title;
      cap.querySelector('.cg-text').textContent = s.text;
      cap.querySelector('.cg-note').textContent = s.note;
      const a = cap.querySelector('.cg-cta');
      a.textContent = `${s.cta} ${s.id === 'pasar' ? '↓' : '→'}`;
      a.setAttribute('href', `#${s.id === 'pasar' ? 'pasar' : s.id}`);
      a.dataset.slide = s.id;
      svg.querySelector('#cg-title').textContent = `Kolase kertas Renaisans: ${s.title}`;
      cap.classList.remove('fading');
    };
    tabs.forEach((t, k) => {
      t.setAttribute('aria-selected', String(k === i));
      t.tabIndex = k === i ? 0 : -1;
      const p = t.querySelector('.prog');
      p.style.animation = 'none';
      void p.offsetWidth;  // mulai ulang animasi progres
      p.style.animation = '';
    });
    if (instant) fill(); else { cap.classList.add('fading'); setTimeout(fill, 220); }
  }

  function goTo(i, user = false) {
    i = (i + SLIDES.length) % SLIDES.length;
    if (user) pausedUntil = performance.now() + 25000;
    const to = SLIDES[i];
    const fromVals = {};
    for (const [id] of PIECES) fromVals[id] = [...val[id]];
    anim = { t0: performance.now(), fromVals, to, fromPaper: paperNow.map((p) => [...p]), toPaper: paperPts(to.paper) };
    paperDirty = true;
    cur = i;
    caption(i, false);
    if (reduce) { finish(); apply(performance.now()); }
    schedule();
    kick();
  }

  function finish() {
    for (const [id] of PIECES) val[id] = [...anim.to.at[id]];
    paperNow = anim.toPaper;
    anim = null;
    paperDirty = true;
  }

  function step(now) {
    raf = 0;
    if (anim) {
      let done = true;
      PIECES.forEach(([id], k) => {
        const t = Math.max(0, Math.min(1, (now - anim.t0 - k * STAGGER) / DUR));
        if (t < 1) done = false;
        const e = easeSettle(t), eo = easeIO(t);
        const a = anim.fromVals[id], b = anim.to.at[id];
        val[id] = [a[0] + (b[0] - a[0]) * e, a[1] + (b[1] - a[1]) * e, a[2] + (b[2] - a[2]) * e, a[3] + (b[3] - a[3]) * e, a[4] + (b[4] - a[4]) * eo];
      });
      const tp = easeIO(Math.max(0, Math.min(1, (now - anim.t0) / (DUR + 200))));
      paperNow = anim.fromPaper.map((p, k) => [p[0] + (anim.toPaper[k][0] - p[0]) * tp, p[1] + (anim.toPaper[k][1] - p[1]) * tp]);
      if (done && tp >= 1) finish();
    }
    apply(now);
    if (visible && !document.hidden && (anim || !reduce)) raf = requestAnimationFrame(step);
  }
  function kick() { if (!raf && visible) raf = requestAnimationFrame(step); }

  function schedule() {
    clearTimeout(timer);
    if (reduce) return;
    fig.classList.toggle('paused', hover || performance.now() < pausedUntil);
    timer = setTimeout(() => {
      if (hover || performance.now() < pausedUntil || !visible || document.hidden) { schedule(); return; }
      goTo(cur + 1);
    }, AUTO_MS);
  }

  tabs.forEach((t) => t.addEventListener('click', () => goTo(+t.dataset.slide, true)));
  fig.querySelector('.collage-tabs').addEventListener('keydown', (e) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    goTo(cur + (e.key === 'ArrowRight' ? 1 : -1), true);
    tabs[cur].focus();
  });
  fig.querySelector('.cg-cta').addEventListener('click', (e) => {
    if (e.currentTarget.dataset.slide === 'pasar') { e.preventDefault(); onCta?.('pasar'); }
  });
  const enter = () => { hover = true; fig.classList.add('paused'); };
  const leave = () => { hover = false; schedule(); };
  fig.addEventListener('pointerenter', enter);
  fig.addEventListener('pointerleave', leave);
  fig.addEventListener('focusin', enter);
  fig.addEventListener('focusout', leave);
  const io = new IntersectionObserver((ents) => { visible = ents[0].isIntersecting; if (visible) kick(); }, { threshold: 0.05 });
  io.observe(fig);
  const onVis = () => { if (!document.hidden) kick(); };
  document.addEventListener('visibilitychange', onVis);

  caption(cur, true);
  apply(performance.now());
  const startIdx = idxOf(start);
  let tFrom = 0;
  if (from && idxOf(from) !== startIdx) tFrom = setTimeout(() => goTo(startIdx), reduce ? 0 : 650);
  else { schedule(); kick(); }

  active = {
    destroy() {
      cancelAnimationFrame(raf); clearTimeout(timer); clearTimeout(tFrom);
      io.disconnect(); document.removeEventListener('visibilitychange', onVis);
    },
    goTo: (id) => goTo(idxOf(id), true),
    get current() { return SLIDES[cur].id; },
  };
  try { window.__mxmCollage = active; } catch { /* lingkungan tanpa window */ }
  return active;
}
