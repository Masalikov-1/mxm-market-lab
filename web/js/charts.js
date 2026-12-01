// MXM Market Lab — pustaka grafik Canvas 2D (tanpa dependensi).
// Prinsip: garis tipis, grid samar, label teks memakai tinta teks (bukan warna seri),
// crosshair + tooltip pada semua grafik, warna naik/turun selalu disertai bentuk
// (candle naik berongga, turun terisi; ▲▼ di teks).
import { dateShort, monthLabel, num, ok, pct, price } from './fmt.js';

export const T = {};
export function readTheme() {
  const s = getComputedStyle(document.documentElement);
  const g = (n) => s.getPropertyValue(n).trim();
  Object.assign(T, {
    text: g('--text'), text2: g('--text-2'), text3: g('--text-3'), cream: g('--cream'),
    up: g('--up'), down: g('--down'), orange: g('--orange'), warm: g('--warm'),
    panel: g('--panel'), panel3: g('--panel-3'),
    grid: 'rgba(239,226,201,0.07)', axis: 'rgba(239,226,201,0.20)', cross: 'rgba(239,226,201,0.45)',
    c: [g('--c1'), g('--c2'), g('--c3'), g('--c4'), g('--c5'), g('--c6'), g('--c7'), g('--c8')],
    font: g('--font-ui') || 'system-ui, sans-serif',
  });
}

const LIVE = new Set();
/** Lepas semua observer grafik (dipanggil sebelum halaman dirender ulang). */
export function disposeCharts() { for (const ro of LIVE) ro.disconnect(); LIVE.clear(); }

const DPR = () => Math.min(window.devicePixelRatio || 1, 3);
export const alpha = (hex, a) => {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((x) => x + x).join('') : h, 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

export function niceTicks(lo, hi, count = 5) {
  if (!(hi > lo)) { const d = Math.abs(lo) * 0.05 || 1; lo -= d; hi += d; }
  const span = hi - lo;
  const step0 = span / Math.max(1, count);
  const mag = 10 ** Math.floor(Math.log10(step0));
  const err = step0 / mag;
  const step = (err >= 7.5 ? 10 : err >= 3.5 ? 5 : err >= 1.5 ? 2 : 1) * mag;
  const out = [];
  for (let v = Math.ceil(lo / step) * step; v <= hi + step * 1e-9; v += step) out.push(Math.abs(v) < step * 1e-9 ? 0 : +v.toPrecision(12));
  return out;
}
export const tickFmt = (ticks, unit = (v, d) => price(v, d)) => {
  const step = ticks.length > 1 ? Math.abs(ticks[1] - ticks[0]) : 1;
  const d = step >= 1 ? 0 : step >= 0.1 ? 1 : step >= 0.01 ? 2 : 3;
  return (v) => unit(v, d);
};
const lin = (d0, d1, r0, r1) => (v) => r0 + ((v - d0) / (d1 - d0 || 1)) * (r1 - r0);

function extent(arrs, i0 = 0, i1 = Infinity) {
  let lo = Infinity, hi = -Infinity;
  for (const a of arrs) {
    if (!a) continue;
    const e = Math.min(a.length, i1);
    for (let i = i0; i < e; i++) { const v = a[i]; if (ok(v)) { if (v < lo) lo = v; if (v > hi) hi = v; } }
  }
  return [lo, hi];
}

function font(ctx, size = 12, weight = 400) { ctx.font = `${weight} ${size}px ${T.font}`; }

function gridY(ctx, L, R, ticks, y, fmt, labelX, align = 'left') {
  font(ctx, 11.5);
  ctx.textBaseline = 'middle';
  ctx.textAlign = align;
  for (const t of ticks) {
    const yy = Math.round(y(t)) + 0.5;
    ctx.strokeStyle = T.grid; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke();
    ctx.fillStyle = T.text3;
    ctx.fillText(fmt(t), labelX, yy);
  }
}

function dateAxis(ctx, dates, i0, i1, xOf, y, minGap = 56) {
  font(ctx, 11.5);
  ctx.fillStyle = T.text3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
  const lo = xOf(i0), hi = xOf(i1 - 1);
  let lastX = -Infinity;
  for (let i = Math.max(i0, 1); i < i1; i++) {
    if (dates[i].slice(5, 7) === dates[i - 1].slice(5, 7)) continue;
    const x = xOf(i);
    if (x - lastX < minGap) continue;
    ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(Math.round(x) + 0.5, 0); ctx.lineTo(Math.round(x) + 0.5, y - 4); ctx.stroke();
    const label = monthLabel(dates[i]), tw = ctx.measureText(label).width;
    ctx.fillText(label, Math.max(lo + tw / 2, Math.min(hi - tw / 2, x)), y);
    lastX = x;
  }
}
function edgeText(ctx, text, x, y, k, count) {
  ctx.textAlign = k === 0 ? 'left' : k === count - 1 ? 'right' : 'center';
  ctx.fillText(text, x, y);
}

function polyline(ctx, xs, vals, i0, i1, xOf, yOf, color, width = 1.5, dash = null) {
  ctx.save();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  let pen = false;
  for (let i = i0; i < i1; i++) {
    const v = vals[i];
    if (!ok(v)) { pen = false; continue; }
    const x = xOf(i), y = yOf(v);
    if (pen) ctx.lineTo(x, y); else { ctx.moveTo(x, y); pen = true; }
  }
  ctx.stroke();
  ctx.restore();
}

function tag(ctx, x, y, text, bg, fg) {
  font(ctx, 11.5, 600);
  const w = ctx.measureText(text).width + 12, h = 20;
  ctx.fillStyle = bg;
  roundRect(ctx, x, y - h / 2, w, h, 4); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  ctx.fillText(text, x + 6, y + 0.5);
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}

// ------------------------------------------------------------------ mount
export function mount(host, spec) {
  if (host._chart) { host._chart.update(spec); return host._chart; }
  let canvas = host.querySelector('canvas');
  if (!canvas) { canvas = document.createElement('canvas'); host.prepend(canvas); }
  let tip = host.querySelector('.tip');
  if (!tip) { tip = document.createElement('div'); tip.className = 'tip'; tip.hidden = true; tip.setAttribute('aria-hidden', 'true'); host.append(tip); }
  const st = { hover: null, layout: null, spec, w: 0, h: 0 };
  const render = () => {
    const w = host.clientWidth, h = host.clientHeight;
    if (!w || !h) return;
    const dpr = DPR();
    if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
      canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
      canvas.style.width = `${w}px`; canvas.style.height = `${h}px`;
    }
    st.w = w; st.h = h;
    const ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    st.layout = st.spec.draw(ctx, w, h, st.hover) || null;
  };
  const showTip = () => {
    const t = st.hover && st.spec.tip ? st.spec.tip(st.layout, st.hover) : null;
    if (!t) { tip.hidden = true; return; }
    tip.innerHTML = t;
    tip.hidden = false;
    const tw = tip.offsetWidth, th = tip.offsetHeight;
    let x = st.hover.x + 16, y = st.hover.y + 16;
    if (x + tw > st.w - 4) x = st.hover.x - tw - 16;
    if (y + th > st.h - 4) y = Math.max(4, st.hover.y - th - 12);
    tip.style.transform = `translate(${Math.max(4, x)}px, ${y}px)`;
  };
  const move = (e) => {
    const r = canvas.getBoundingClientRect();
    st.hover = { x: e.clientX - r.left, y: e.clientY - r.top };
    render(); showTip();
  };
  host.addEventListener('pointermove', move);
  host.addEventListener('pointerdown', move);
  host.addEventListener('pointerleave', () => { st.hover = null; tip.hidden = true; render(); });
  const ro = new ResizeObserver(() => render());
  ro.observe(host);
  LIVE.add(ro);
  host._chart = { update(s) { st.spec = s; render(); if (st.hover) showTip(); }, render };
  render();
  return host._chart;
}

// ------------------------------------------------------------- sparkline
export function sparkline(host, values, color) {
  return mount(host, {
    draw(ctx, w, h) {
      const [lo, hi] = extent([values]);
      const x = lin(0, values.length - 1, 1, w - 3), y = lin(lo, hi, h - 3, 3);
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, alpha(color, 0.22)); g.addColorStop(1, alpha(color, 0));
      ctx.beginPath(); ctx.moveTo(x(0), h);
      for (let i = 0; i < values.length; i++) ctx.lineTo(x(i), y(values[i]));
      ctx.lineTo(x(values.length - 1), h); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
      polyline(ctx, null, values, 0, values.length, x, y, color, 1.5);
      ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x(values.length - 1), y(values[values.length - 1]), 2.5, 0, 7); ctx.fill();
    },
  });
}

// ------------------------------------------------------- grafik harga multi-panel
export function priceChart(host, m) {
  const fmtP = (v) => price(v, m.dec);
  return mount(host, {
    draw(ctx, w, h, hover) {
      const L = 8, R = w - 68, top = 8, bottom = h - 22;
      const i0 = m.i0, i1 = m.i1, count = i1 - i0;
      const cw = (R - L) / count;
      const xOf = (i) => L + (i - i0 + 0.5) * cw;
      const hasV = !!m.v, hasLower = !!m.lower;
      const gap = 12, avail = bottom - top - gap * ((hasV ? 1 : 0) + (hasLower ? 1 : 0));
      const fr = hasLower ? (hasV ? [0.64, 0.12, 0.24] : [0.74, 0, 0.26]) : (hasV ? [0.84, 0.16, 0] : [1, 0, 0]);
      const mainB = top + avail * fr[0];
      const volT = mainB + gap, volB = volT + avail * fr[1];
      const lowT = (hasV ? volB : mainB) + gap, lowB = bottom;

      // ---- panel harga
      const cand = m.mode === 'candle' && cw >= 2.2;
      const ext = extent([cand ? m.l : m.c, cand ? m.h : m.c, ...(m.overlays || []).map((o) => o.values), m.band?.up, m.band?.lo], i0, i1);
      const pad = (ext[1] - ext[0]) * 0.06 || ext[0] * 0.02;
      const y = lin(ext[0] - pad, ext[1] + pad, mainB, top);
      const pt = niceTicks(ext[0] - pad, ext[1] + pad, 5);
      gridY(ctx, L, R, pt, y, tickFmt(pt), R + 8);
      dateAxis(ctx, m.dates, i0, i1, xOf, bottom + 6);

      if (m.band) {
        ctx.fillStyle = 'rgba(239,226,201,0.045)';
        ctx.beginPath();
        let started = false;
        for (let i = i0; i < i1; i++) if (ok(m.band.up[i])) { const xx = xOf(i), yy = y(m.band.up[i]); if (!started) { ctx.moveTo(xx, yy); started = true; } else ctx.lineTo(xx, yy); }
        for (let i = i1 - 1; i >= i0; i--) if (ok(m.band.lo[i])) ctx.lineTo(xOf(i), y(m.band.lo[i]));
        ctx.closePath(); ctx.fill();
        polyline(ctx, null, m.band.up, i0, i1, xOf, y, 'rgba(239,226,201,0.35)', 1, [3, 3]);
        polyline(ctx, null, m.band.lo, i0, i1, xOf, y, 'rgba(239,226,201,0.35)', 1, [3, 3]);
      }
      if (cand) {
        const bw = Math.max(1, Math.min(14, cw * 0.62));
        for (let i = i0; i < i1; i++) {
          const up = m.c[i] >= m.o[i];
          const col = up ? T.up : T.down;
          const x = Math.round(xOf(i)) + 0.5;
          ctx.strokeStyle = col; ctx.lineWidth = 1;
          ctx.beginPath(); ctx.moveTo(x, y(m.h[i])); ctx.lineTo(x, y(m.l[i])); ctx.stroke();
          const yo = y(m.o[i]), yc = y(m.c[i]);
          const bt = Math.min(yo, yc), bh = Math.max(1, Math.abs(yc - yo));
          if (up) { ctx.fillStyle = T.panel; ctx.fillRect(x - bw / 2, bt, bw, bh); ctx.strokeRect(x - bw / 2, bt, bw, bh); }
          else { ctx.fillStyle = col; ctx.fillRect(x - bw / 2, bt, bw, bh); }
        }
      } else {
        const g = ctx.createLinearGradient(0, top, 0, mainB);
        g.addColorStop(0, 'rgba(239,226,201,0.16)'); g.addColorStop(1, 'rgba(239,226,201,0)');
        ctx.beginPath(); ctx.moveTo(xOf(i0), mainB);
        for (let i = i0; i < i1; i++) ctx.lineTo(xOf(i), y(m.c[i]));
        ctx.lineTo(xOf(i1 - 1), mainB); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
        polyline(ctx, null, m.c, i0, i1, xOf, y, T.cream, 1.6);
      }
      for (const o of m.overlays || []) polyline(ctx, null, o.values, i0, i1, xOf, y, o.color, o.width || 1.4, o.dash);
      // titik jangkar data
      if (m.anchors) {
        for (const a of m.anchors) {
          if (a.i < i0 || a.i >= i1) continue;
          const xx = xOf(a.i), yy = y(m.c[a.i]);
          ctx.beginPath(); ctx.arc(xx, yy, 4.2, 0, 7);
          ctx.fillStyle = T.panel; ctx.fill();
          ctx.lineWidth = 1.6;
          ctx.strokeStyle = a.status === 'e' ? T.orange : a.status === 'd' ? T.warm : T.cream;
          if (a.status === 'e') ctx.setLineDash([2, 2]);
          ctx.stroke(); ctx.setLineDash([]);
        }
      }
      // label harga terakhir
      const last = m.c[i1 - 1], prev = m.c[i1 - 2];
      tag(ctx, R + 2, y(last), fmtP(last), last >= prev ? T.up : T.down, '#0B0907');

      // ---- volume
      if (hasV) {
        const [, vmax] = extent([m.v], i0, i1);
        const yv = lin(0, vmax || 1, volB, volT);
        const bw = Math.max(1, cw * 0.62);
        for (let i = i0; i < i1; i++) {
          const up = m.c[i] >= m.o[i];
          ctx.fillStyle = alpha(up ? T.up : T.down, 0.45);
          const yy = yv(m.v[i]);
          ctx.fillRect(xOf(i) - bw / 2, yy, bw, volB - yy);
        }
        font(ctx, 11.5, 500); ctx.fillStyle = T.text3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(m.vLabel || 'Volume', L + 4, volT + 2);
      }

      // ---- panel bawah
      let yl = null;
      if (hasLower) {
        const lw = m.lower;
        let lo, hi, ticks;
        if (lw.type === 'rsi' || lw.type === 'stoch') { lo = 0; hi = 100; ticks = lw.type === 'rsi' ? [30, 50, 70] : [20, 50, 80]; }
        else if (lw.type === 'adx') { const e = extent([lw.a, lw.b, lw.c], i0, i1); lo = 0; hi = Math.max(50, e[1] * 1.05); ticks = [25, 50]; }
        else { const e = extent([lw.a, lw.b, lw.hist], i0, i1); const mm = Math.max(Math.abs(e[0]), Math.abs(e[1])) * 1.1 || 1; lo = -mm; hi = mm; ticks = niceTicks(lo, hi, 3); }
        yl = lin(lo, hi, lowB, lowT);
        gridY(ctx, L, R, ticks, yl, (t) => num(t, lw.type === 'macd' ? (Math.abs(hi) < 1 ? 3 : Math.abs(hi) < 10 ? 2 : 0) : 0), R + 8);
        if (lw.type === 'rsi' || lw.type === 'stoch') {
          const [a, b] = lw.type === 'rsi' ? [30, 70] : [20, 80];
          ctx.fillStyle = 'rgba(239,226,201,0.04)'; ctx.fillRect(L, yl(b), R - L, yl(a) - yl(b));
        }
        if (lw.type === 'macd') {
          const bw = Math.max(1, cw * 0.62);
          for (let i = i0; i < i1; i++) {
            const v = lw.hist[i]; if (!ok(v)) continue;
            const grow = i > 0 && ok(lw.hist[i - 1]) ? Math.abs(v) >= Math.abs(lw.hist[i - 1]) : true;
            ctx.fillStyle = alpha(v >= 0 ? T.up : T.down, grow ? 0.75 : 0.4);
            ctx.fillRect(xOf(i) - bw / 2, Math.min(yl(0), yl(v)), bw, Math.abs(yl(v) - yl(0)));
          }
        }
        if (lw.a) polyline(ctx, null, lw.a, i0, i1, xOf, yl, lw.colors?.[0] || T.cream, 1.4);
        if (lw.b) polyline(ctx, null, lw.b, i0, i1, xOf, yl, lw.colors?.[1] || T.c[0], 1.3);
        if (lw.c) polyline(ctx, null, lw.c, i0, i1, xOf, yl, lw.colors?.[2] || T.c[2], 1.3);
        font(ctx, 11.5, 500); ctx.fillStyle = T.text3; ctx.textAlign = 'left'; ctx.textBaseline = 'top';
        ctx.fillText(lw.label, L + 4, lowT + 2);
      }

      // ---- crosshair
      let idx = null;
      if (hover && hover.x >= L && hover.x <= R && hover.y >= top && hover.y <= bottom) {
        idx = Math.max(i0, Math.min(i1 - 1, i0 + Math.floor((hover.x - L) / cw)));
        const xx = Math.round(xOf(idx)) + 0.5;
        ctx.strokeStyle = T.cross; ctx.lineWidth = 1; ctx.setLineDash([3, 3]);
        ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bottom); ctx.stroke();
        if (hover.y <= mainB) {
          const yy = Math.round(hover.y) + 0.5;
          ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke();
          ctx.setLineDash([]);
          const inv = (ext[0] - pad) + ((mainB - hover.y) / (mainB - top)) * ((ext[1] + pad) - (ext[0] - pad));
          tag(ctx, R + 2, yy, fmtP(inv), T.panel3, T.text);
        }
        ctx.setLineDash([]);
        ctx.fillStyle = T.cream; ctx.beginPath(); ctx.arc(xOf(idx), y(m.c[idx]), 3.2, 0, 7); ctx.fill();
      }
      return { idx };
    },
    tip(layout) {
      if (!layout || layout.idx == null) return null;
      const i = layout.idx;
      const chg = i > 0 ? m.c[i] / m.c[i - 1] - 1 : NaN;
      const rows = [
        ['Buka', fmtP(m.o[i])], ['Tinggi', fmtP(m.h[i])], ['Rendah', fmtP(m.l[i])], ['Tutup', fmtP(m.c[i])],
      ];
      if (m.v) rows.push(['Volume', num(m.v[i], 0)]);
      for (const o of m.overlays || []) if (ok(o.values[i])) rows.push([o.name, fmtP(o.values[i])]);
      if (m.lower) {
        const lw = m.lower;
        if (ok(lw.a?.[i])) rows.push([lw.names[0], num(lw.a[i], 2)]);
        if (ok(lw.b?.[i])) rows.push([lw.names[1], num(lw.b[i], 2)]);
        if (ok(lw.c?.[i])) rows.push([lw.names[2], num(lw.c[i], 2)]);
      }
      const a = m.anchors?.find((x) => x.i === i);
      return `<div class="tip-h">${dateShort(m.dates[i])} <span class="${chg >= 0 ? 'up' : 'down'}">${chg >= 0 ? '▲' : '▼'} ${pct(chg, 2, true)}</span></div>` +
        `<dl>${rows.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('')}</dl>` +
        (a ? `<div class="tip-f">Titik jangkar ${a.status === 'v' ? 'terverifikasi' : a.status === 'd' ? 'turunan' : 'estimasi'} · ${a.srcLabel || ''}</div>` : '');
    },
  });
}

// ----------------------------------------------------------- grafik garis
// m: { x: label[], series:[{name,values,color,width,dash,area,base}], yFmt, domain?, refs?, xFmt?, shade? }
export function lineChart(host, m) {
  const yFmt = m.yFmt || ((v) => num(v, 2));
  return mount(host, {
    draw(ctx, w, h, hover) {
      const L = 8, R = w - (m.rightPad ?? 60), top = 10, bottom = h - 22;
      const n = m.x.length;
      const xOf = (i) => L + (n > 1 ? (i / (n - 1)) * (R - L) : (R - L) / 2);
      let [lo, hi] = m.domain || extent(m.series.map((s) => s.values));
      if (m.refs) for (const r of m.refs) { lo = Math.min(lo, r.y); hi = Math.max(hi, r.y); }
      if (!m.domain) { const p = (hi - lo) * 0.08 || Math.abs(hi) * 0.05 || 1; lo -= m.floor0 ? 0 : p; hi += p; if (m.floor0) lo = Math.min(lo, 0); }
      const y = lin(lo, hi, bottom, top);
      if (m.shade) for (const s of m.shade) { ctx.fillStyle = s.color; ctx.fillRect(xOf(s.i0), top, xOf(s.i1) - xOf(s.i0), bottom - top); }
      gridY(ctx, L, R, m.ticks || niceTicks(lo, hi, 4), y, yFmt, R + 8);
      if (m.dates !== false && typeof m.x[0] === 'string' && m.x[0].length === 10) dateAxis(ctx, m.x, 0, n, xOf, bottom + 6);
      else if (m.xTicks) {
        font(ctx, 11.5); ctx.fillStyle = T.text3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
        m.xTicks.forEach((t, k) => edgeText(ctx, t.label, xOf(t.i), bottom + 6, k, m.xTicks.length));
      }
      for (const r of m.refs || []) {
        ctx.save(); ctx.strokeStyle = r.color || T.axis; ctx.setLineDash(r.dash || [4, 4]); ctx.lineWidth = 1;
        const yy = Math.round(y(r.y)) + 0.5;
        ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke(); ctx.restore();
        if (r.label) { font(ctx, 11.5, 500); ctx.fillStyle = T.text2; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom'; ctx.fillText(r.label, L + 4, yy - 3); }
      }
      for (const s of m.series) {
        if (s.area) {
          const base = y(s.base ?? Math.max(lo, Math.min(hi, 0)));
          const g = ctx.createLinearGradient(0, top, 0, bottom);
          g.addColorStop(0, alpha(s.color, s.areaAlpha ?? 0.28)); g.addColorStop(1, alpha(s.color, 0.02));
          ctx.beginPath(); let started = false, lastX = 0;
          for (let i = 0; i < n; i++) {
            if (!ok(s.values[i])) continue;
            const xx = xOf(i), yy = y(s.values[i]);
            if (!started) { ctx.moveTo(xx, base); ctx.lineTo(xx, yy); started = true; } else ctx.lineTo(xx, yy);
            lastX = xx;
          }
          ctx.lineTo(lastX, base); ctx.closePath(); ctx.fillStyle = g; ctx.fill();
        }
        polyline(ctx, null, s.values, 0, n, xOf, y, s.color, s.width || 1.6, s.dash);
      }
      // label langsung di ujung kanan (≤ 4 seri)
      if (m.directLabels && m.series.length <= 4) {
        font(ctx, 11.5, 600); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
        const placed = [];
        for (const s of m.series) {
          let li = n - 1; while (li > 0 && !ok(s.values[li])) li--;
          let yy = y(s.values[li]);
          for (const p of placed) if (Math.abs(p - yy) < 14) yy = p + (yy >= p ? 14 : -14);
          placed.push(yy);
          ctx.fillStyle = s.color; ctx.fillRect(R + 6, yy - 1, 6, 2);
        }
      }
      let idx = null;
      if (hover && hover.x >= L - 4 && hover.x <= R + 4 && hover.y >= top && hover.y <= bottom) {
        idx = Math.max(0, Math.min(n - 1, Math.round(((hover.x - L) / (R - L)) * (n - 1))));
        const xx = Math.round(xOf(idx)) + 0.5;
        ctx.strokeStyle = T.cross; ctx.setLineDash([3, 3]); ctx.lineWidth = 1;
        ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bottom); ctx.stroke(); ctx.setLineDash([]);
        for (const s of m.series) if (ok(s.values[idx])) {
          ctx.beginPath(); ctx.arc(xOf(idx), y(s.values[idx]), 3.6, 0, 7);
          ctx.fillStyle = s.color; ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = T.panel; ctx.stroke();
        }
      }
      return { idx };
    },
    tip(layout) {
      if (!layout || layout.idx == null) return null;
      const i = layout.idx;
      const xl = m.xFmt ? m.xFmt(i) : (typeof m.x[i] === 'string' && m.x[i].length === 10 ? dateShort(m.x[i]) : m.x[i]);
      const rows = m.series.filter((s) => ok(s.values[i]) && !s.noTip)
        .map((s) => `<dt><i class="sw" style="background:${s.color}"></i>${s.name}</dt><dd>${(s.fmt || yFmt)(s.values[i])}</dd>`);
      if (!rows.length) return null;
      return `<div class="tip-h">${xl}</div><dl>${rows.join('')}</dl>`;
    },
  });
}

// ------------------------------------------------------------- histogram
export function histChart(host, m) {
  return mount(host, {
    draw(ctx, w, h, hover) {
      const L = 8, R = w - 52, top = 22, bottom = h - 22;
      const bins = m.counts.length, bw = (R - L) / bins;
      const [, cmax] = extent([m.counts, m.pdf]);
      const y = lin(0, cmax * 1.08, bottom, top);
      const xv = lin(m.lo, m.hi, L, R);
      gridY(ctx, L, R, niceTicks(0, cmax * 1.08, 4), y, (t) => num(t, 0), R + 8);
      font(ctx, 11.5); ctx.fillStyle = T.text3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const t of niceTicks(m.lo, m.hi, 6)) ctx.fillText(m.xFmt(t), xv(t), bottom + 6);
      const cut = m.tailBelow;
      for (let b = 0; b < bins; b++) {
        const x0 = L + b * bw, center = m.lo + (b + 0.5) * (m.hi - m.lo) / bins;
        const tail = ok(cut) && center <= cut;
        ctx.fillStyle = tail ? alpha(T.down, 0.8) : (m.color ? alpha(m.color, 0.55) : 'rgba(239,226,201,0.38)');
        const yy = y(m.counts[b]);
        ctx.fillRect(x0 + 1, yy, Math.max(1, bw - 2), bottom - yy);
      }
      if (m.pdf) {
        ctx.save(); ctx.strokeStyle = T.c[0]; ctx.lineWidth = 1.8; ctx.beginPath();
        for (let b = 0; b < bins; b++) { const xx = L + (b + 0.5) * bw, yy = y(m.pdf[b]); b ? ctx.lineTo(xx, yy) : ctx.moveTo(xx, yy); }
        ctx.stroke(); ctx.restore();
      }
      const placed = [];
      for (const mk of m.markers || []) {
        const xx = Math.round(xv(mk.x)) + 0.5;
        if (xx < L || xx > R) continue;
        ctx.save(); ctx.strokeStyle = mk.color || T.cream; ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(xx, top - 4); ctx.lineTo(xx, bottom); ctx.stroke(); ctx.restore();
        font(ctx, 11.5, 600); ctx.fillStyle = T.text; ctx.textBaseline = 'bottom';
        let ly = top - 6;
        for (const p of placed) if (Math.abs(p.x - xx) < 70 && p.y === ly) ly -= 0;
        ctx.textAlign = xx > (L + R) / 2 ? 'right' : 'left';
        ctx.fillText(mk.label, xx + (ctx.textAlign === 'right' ? -4 : 4), ly + (placed.some((p) => Math.abs(p.x - xx) < 90) ? 16 : 0));
        placed.push({ x: xx, y: ly });
      }
      let b = null;
      if (hover && hover.x >= L && hover.x <= R && hover.y >= top && hover.y <= bottom) {
        b = Math.min(bins - 1, Math.floor((hover.x - L) / bw));
        ctx.strokeStyle = T.cross; ctx.lineWidth = 1; ctx.strokeRect(L + b * bw + 0.5, top, bw - 1, bottom - top);
      }
      return { b };
    },
    tip(layout) {
      if (!layout || layout.b == null) return null;
      const b = layout.b, step = (m.hi - m.lo) / m.counts.length;
      const a = m.lo + b * step, z = a + step;
      return `<div class="tip-h">${m.xFmt(a)} … ${m.xFmt(z)}</div><dl><dt>${m.countLabel || 'Frekuensi'}</dt><dd>${num(m.counts[b], 0)}</dd>` +
        (m.pdf ? `<dt>Normal (acuan)</dt><dd>${num(m.pdf[b], 1)}</dd>` : '') + '</dl>';
    },
  });
}

// ------------------------------------------------------------- fan chart
export function fanChart(host, m) {
  const fmtP = (v) => price(v, m.dec);
  return mount(host, {
    draw(ctx, w, h, hover) {
      const L = 64, R = w - 58, top = 12, bottom = h - 24;
      const H = m.bands[0].length - 1;
      const xOf = (t) => L + (t / H) * (R - L);
      const ext = extent([m.bands[0], m.bands[6], m.target ? [m.target] : null, m.stop ? [m.stop] : null, [m.S0]]);
      const pad = (ext[1] - ext[0]) * 0.06;
      const y = lin(ext[0] - pad, ext[1] + pad, bottom, top);
      const ft = niceTicks(ext[0] - pad, ext[1] + pad, 5);
      gridY(ctx, L, R, ft, y, tickFmt(ft), L - 8, 'right');
      font(ctx, 11.5); ctx.fillStyle = T.text3; ctx.textBaseline = 'top';
      const step = H > 180 ? 63 : H > 90 ? 21 : H > 40 ? 10 : 5;
      const ts = []; for (let t = 0; t <= H; t += step) ts.push(t);
      ts.forEach((t, k) => edgeText(ctx, t === 0 ? 'Kini' : `+${t}h`, xOf(t), bottom + 6, k, ts[ts.length - 1] === H ? ts.length : ts.length + 1));
      const band = (a, b, alphaV) => {
        ctx.beginPath();
        for (let t = 0; t <= H; t++) (t ? ctx.lineTo : ctx.moveTo).call(ctx, xOf(t), y(m.bands[b][t]));
        for (let t = H; t >= 0; t--) ctx.lineTo(xOf(t), y(m.bands[a][t]));
        ctx.closePath(); ctx.fillStyle = `rgba(239,226,201,${alphaV})`; ctx.fill();
      };
      for (const s of m.samples || []) polyline(ctx, null, s, 0, H + 1, xOf, y, 'rgba(91,159,227,0.16)', 1);
      band(0, 6, 0.07); band(1, 5, 0.08); band(2, 4, 0.12);
      polyline(ctx, null, m.bands[3], 0, H + 1, xOf, y, T.cream, 2);
      polyline(ctx, null, m.mean, 0, H + 1, xOf, y, T.c[0], 1.4, [5, 4]);
      const ref = (v, color, label) => {
        if (!ok(v) || v <= 0) return;
        const yy = Math.round(y(v)) + 0.5;
        ctx.save(); ctx.strokeStyle = color; ctx.setLineDash([2, 4]); ctx.lineWidth = 1.2;
        ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(R, yy); ctx.stroke(); ctx.restore();
        font(ctx, 11.5, 600); ctx.fillStyle = T.text; ctx.textAlign = 'left'; ctx.textBaseline = 'bottom';
        ctx.fillText(label, L + 4, yy - 3);
      };
      ref(m.S0, T.axis, `Harga kini ${fmtP(m.S0)}`);
      ref(m.target, T.up, `▲ Target ${fmtP(m.target)}`);
      ref(m.stop, T.down, `▼ Batas rugi ${fmtP(m.stop)}`);
      // label pita di kanan
      font(ctx, 11.5, 500); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = T.text2;
      const lab = [[6, 'P95'], [3, 'Median'], [0, 'P5']];
      let prevY = -99;
      for (const [q, l] of lab) { let yy = y(m.bands[q][H]); if (Math.abs(yy - prevY) < 14) yy = prevY + 14; ctx.fillText(l, R + 6, yy); prevY = yy; }
      let t = null;
      if (hover && hover.x >= L && hover.x <= R && hover.y >= top && hover.y <= bottom) {
        t = Math.round(((hover.x - L) / (R - L)) * H);
        const xx = Math.round(xOf(t)) + 0.5;
        ctx.strokeStyle = T.cross; ctx.setLineDash([3, 3]); ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bottom); ctx.stroke(); ctx.setLineDash([]);
      }
      return { t };
    },
    tip(layout) {
      if (!layout || layout.t == null) return null;
      const t = layout.t;
      const q = ['P5', 'P10', 'P25', 'Median', 'P75', 'P90', 'P95'];
      const rows = [6, 5, 4, 3, 2, 1, 0].map((k) => `<dt>${q[k]}</dt><dd>${fmtP(m.bands[k][t])} <small>${pct(m.bands[k][t] / m.S0 - 1, 1, true)}</small></dd>`);
      return `<div class="tip-h">${t === 0 ? 'Hari ini' : `Hari bursa ke-${t}`}</div><dl>${rows.join('')}<dt>Rata-rata</dt><dd>${fmtP(m.mean[t])}</dd></dl>`;
    },
  });
}

// ------------------------------------------------- scatter frontier efisien
const SEQ = ['#0e3d7e', '#1757ac', '#1b64be', '#257de0', '#338ced', '#519ced', '#84b9f3', '#b6d5f8'];
export function frontierChart(host, m) {
  return mount(host, {
    draw(ctx, w, h, hover) {
      const L = 52, R = w - 16, top = 14, bottom = h - 34;
      const xs = [...m.cloud.vol, ...m.frontier.map((f) => f.vol), ...m.assets.map((a) => a.vol)];
      const ys = [...m.cloud.ret, ...m.frontier.map((f) => f.ret), ...m.assets.map((a) => a.ret), m.rf];
      const xe = extent([xs]), ye = extent([ys]);
      const px = (xe[1] - xe[0]) * 0.06, py = (ye[1] - ye[0]) * 0.08;
      const x = lin(Math.max(0, xe[0] - px), xe[1] + px, L, R), y = lin(ye[0] - py, ye[1] + py, bottom, top);
      gridY(ctx, L, R, niceTicks(ye[0] - py, ye[1] + py, 5), y, (t) => pct(t, 0), L - 8, 'right');
      font(ctx, 11.5); ctx.fillStyle = T.text3; ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      for (const t of niceTicks(Math.max(0, xe[0] - px), xe[1] + px, 6)) {
        const xx = Math.round(x(t)) + 0.5;
        ctx.strokeStyle = T.grid; ctx.beginPath(); ctx.moveTo(xx, top); ctx.lineTo(xx, bottom); ctx.stroke();
        ctx.fillText(pct(t, 0), xx, bottom + 6);
      }
      ctx.fillStyle = T.text2; ctx.fillText('Volatilitas tahunan →', (L + R) / 2, bottom + 20);
      const [smin, smax] = extent([m.cloud.sharpe]);
      for (let i = 0; i < m.cloud.vol.length; i++) {
        const k = Math.max(0, Math.min(SEQ.length - 1, Math.floor(((m.cloud.sharpe[i] - smin) / (smax - smin || 1)) * (SEQ.length - 1))));
        ctx.fillStyle = alpha(SEQ[k], 0.6);
        ctx.fillRect(x(m.cloud.vol[i]) - 1.2, y(m.cloud.ret[i]) - 1.2, 2.4, 2.4);
      }
      // garis pasar modal
      const ms = m.points.find((p) => p.key === 'ms');
      if (ms && ms.vol > 0) {
        ctx.save(); ctx.strokeStyle = 'rgba(239,226,201,0.4)'; ctx.setLineDash([5, 5]); ctx.lineWidth = 1.2;
        const slope = (ms.ret - m.rf) / ms.vol, xEnd = xe[1] + px;
        ctx.beginPath(); ctx.moveTo(x(0 < xe[0] - px ? xe[0] - px : 0), y(m.rf + slope * Math.max(0, xe[0] - px))); ctx.lineTo(x(xEnd), y(m.rf + slope * xEnd)); ctx.stroke(); ctx.restore();
      }
      const fr = [...m.frontier].sort((a, b) => a.vol - b.vol);
      ctx.strokeStyle = T.cream; ctx.lineWidth = 2; ctx.beginPath();
      fr.forEach((f, i) => (i ? ctx.lineTo(x(f.vol), y(f.ret)) : ctx.moveTo(x(f.vol), y(f.ret)))); ctx.stroke();
      font(ctx, 11.5, 600);
      const boxes = m.assets.map((a) => ({ x: x(a.vol) - 5, y: y(a.ret), w: 10 }));
      for (const a of m.assets) {
        const xx = x(a.vol), yy = y(a.ret);
        ctx.fillStyle = T.panel; ctx.strokeStyle = T.text2; ctx.lineWidth = 1.4;
        ctx.fillRect(xx - 4, yy - 4, 8, 8); ctx.strokeRect(xx - 4, yy - 4, 8, 8);
      }
      for (const a of m.assets) {
        const xx = x(a.vol), yy = y(a.ret);
        const tw = ctx.measureText(a.label).width;
        const right = xx + 8 + tw < R;
        const bx = right ? xx + 8 : xx - 8 - tw;
        if (boxes.some((b) => bx < b.x + b.w + 4 && bx + tw + 4 > b.x && Math.abs(b.y - yy) < 13)) continue;
        boxes.push({ x: bx, y: yy, w: tw });
        ctx.fillStyle = T.text2; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(a.label, bx, yy);
      }
      for (const p of m.points) {
        const xx = x(p.vol), yy = y(p.ret);
        ctx.beginPath(); ctx.arc(xx, yy, 6.5, 0, 7); ctx.fillStyle = p.color; ctx.fill();
        ctx.lineWidth = 2; ctx.strokeStyle = T.panel; ctx.stroke();
      }
      let near = null;
      if (hover) {
        let best = 18 * 18;
        for (const p of [...m.points, ...m.assets]) {
          const d = (x(p.vol) - hover.x) ** 2 + (y(p.ret) - hover.y) ** 2;
          if (d < best) { best = d; near = p; }
        }
        if (near) { ctx.beginPath(); ctx.arc(x(near.vol), y(near.ret), 10, 0, 7); ctx.strokeStyle = T.cream; ctx.lineWidth = 1.2; ctx.stroke(); }
      }
      return { near };
    },
    tip(layout) {
      const p = layout?.near;
      if (!p) return null;
      return `<div class="tip-h">${p.label}</div><dl><dt>Return tahunan</dt><dd>${pct(p.ret, 1, true)}</dd><dt>Volatilitas</dt><dd>${pct(p.vol, 1)}</dd>` +
        `<dt>Sharpe</dt><dd>${num((p.ret - m.rf) / p.vol, 2)}</dd></dl>`;
    },
  });
}

// --------------------------------- warna divergen (korelasi): biru ↔ abu ↔ merah
export function divergingColor(v) {
  const mid = [56, 56, 56], pos = [51, 140, 237], neg = [235, 98, 99];
  const t = Math.max(-1, Math.min(1, v));
  const c = t >= 0 ? pos : neg, a = Math.abs(t);
  const mix = mid.map((m, i) => Math.round(m + (c[i] - m) * a));
  return `rgb(${mix.join(',')})`;
}
/** Tinta teks dengan kontras tertinggi di atas warna rgb()/hex. */
export function inkOn(color) {
  const m = color.match(/\d+/g).slice(0, 3).map(Number);
  const L = m.map((v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; });
  const lum = 0.2126 * L[0] + 0.7152 * L[1] + 0.0722 * L[2];
  return (1.05) / (lum + 0.05) >= (lum + 0.05) / 0.05 ? '#FFFFFF' : '#0B0907';
}
