// MXM Market Lab — aplikasi utama (UI, routing, render bagian).
import { Engine, MC_MODELS } from './engine.js';
import { alignTo, buildUniverse, commonDates, parseCSV, sampleCSV } from './market.js';
import * as D from './data.js';
import { arrow, compact, dateLong, dateShort, esc, num, ok, pct, price, tone } from './fmt.js';
import { T, alpha, disposeCharts, divergingColor, inkOn, fanChart, frontierChart, histChart, lineChart, priceChart, readTheme, sparkline } from './charts.js';
import { narrative, prospects, riskLabel, scoreLabel, signals } from './narrative.js';
import { disposeCollage, mountCollage } from './collage.js';

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const SECTIONS = ['pasar', 'analisis', 'risiko', 'simulasi', 'portofolio'];
const store = {
  get(k, d) { try { const v = localStorage.getItem(`mxm-market:${k}`); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(`mxm-market:${k}`, JSON.stringify(v)); } catch { /* penyimpanan tidak tersedia */ } },
};

const state = {
  E: null, U: null, cache: new Map(), betas: new Map(), imports: 0,
  sel: store.get('sel', 'IHSG'), section: 'pasar', prevSection: null,
  chart: { range: 'all', mode: 'candle', ov: { sma20: false, sma50: true, sma200: true, bb: false }, lower: 'rsi' },
  mc: { model: 'garch', horizon: 126, paths: 5000, drift: 'zero', custom: 0, target: 15, stop: 15, seed: 7 },
  pf: { ids: ['SPX', 'IHSG', 'XAU', 'BRENT', 'BTC', 'A-UTIL', 'A-BANKSW'], rf: 4, shrink: true, usd: true },
  val: new Map(),
};

// ===================================================================== util
const asset = (id = state.sel) => state.U.get(id);
const ccy = (a) => D.CCY[a.ccy] || D.CCY.USD;
const P = (a, v) => price(v, a.dec ?? (Math.abs(v) >= 1000 ? 0 : 2));
const kindChip = (a) => {
  if (a.provenance === 'synthetic') return '<span class="chip syn" title="Bukan saham nyata">Arketipe sintetis</span>';
  if (a.provenance === 'import') return '<span class="chip imp">Data impor</span>';
  return '<span class="chip anc" title="Jalur harian disintesis melalui titik jangkar bersumber">Berjangkar sumber</span>';
};
const deltaHTML = (x, d = 1, label = '') => `<span class="delta ${tone(x)}">${arrow(x)} ${pct(x, d, true)}</span>${label ? ` <span class="subtle">${label}</span>` : ''}`;
const srcLinks = (ids) => `<div class="srcs">${ids.map((id) => D.SOURCES[id]).filter(Boolean)
  .map((s) => `<a class="src" href="${s.u}" target="_blank" rel="noopener">${esc(s.p)}</a>`).join('')}</div>`;
const shortName = (a) => (a.short || a.name).replace(' (XAU/USD)', '').replace(' (BTC/USD)', '').replace('Minyak ', '');

function analysis(id) {
  if (state.cache.has(id)) return state.cache.get(id);
  const a = asset(id);
  const b = a.bench && state.U.get(a.bench) && a.bench !== id ? state.U.get(a.bench) : null;
  a.benchName = b ? b.name : null;
  const t0 = performance.now();
  const res = state.E.analyze(a, b ? alignTo(a, b) : null, ccy(a).rf);
  res.ms = performance.now() - t0;
  state.cache.set(id, res);
  return res;
}

function betaTo(a, fid) {
  const key = `${a.id}|${fid}`;
  if (state.betas.has(key)) return state.betas.get(key);
  const f = state.U.get(fid);
  const r = a.id === fid ? { beta: 1, corr: 1, n: a.c.length - 1 } : state.E.beta(a.c, alignTo(a, f));
  state.betas.set(key, r);
  return r;
}

function debounce(fn, ms = 180) { let t; return (...x) => { clearTimeout(t); t = setTimeout(() => fn(...x), ms); }; }

// ================================================================== routing
function route() {
  const h = location.hash.replace('#', '');
  state.prevSection = state.section;
  state.section = SECTIONS.includes(h) ? h : 'pasar';
  $$('[data-nav]').forEach((l) => { if (l.dataset.nav === state.section) l.setAttribute('aria-current', 'page'); else l.removeAttribute('aria-current'); });
  render();
  $('#main').scrollTo({ top: 0 });
}

function render() {
  disposeCharts();
  disposeCollage();
  const page = $('#page');
  const t0 = performance.now();
  ({ pasar: renderPasar, analisis: renderAnalisis, risiko: renderRisiko, simulasi: renderSimulasi, portofolio: renderPortofolio })[state.section](page);
  page.insertAdjacentHTML('beforeend', footer(performance.now() - t0));
  document.title = `${{ pasar: 'Kondisi Pasar', analisis: `Analisis ${asset().name}`, risiko: `Risiko ${asset().name}`, simulasi: 'Simulasi Monte Carlo', portofolio: 'Portofolio' }[state.section]} · MXM Market Lab`;
}

function footer(ms) {
  return `<footer class="foot">
    <div class="lock"><svg class="mono" viewBox="330 306 592 557" aria-hidden="true"><g fill="#EFE2C9"><polygon points="340,452 448,538.4 448,772 340,853"/><polygon points="340,316 609,512 609,662 483,756.5 483,667.25 574,599.2 340,412"/><polygon points="912,412 678,599.2 769,667.25 769,756.5 643,662 643,512 912,316"/><polygon points="912,853 804,772 804,538.4 912,452"/></g></svg>
    <span>MXM Market Lab · engine C++20/WASM v${state.E.versionString} · dirender ${num(ms, 0)} ms</span></div>
    <span>Bukan nasihat investasi. Data konteks per ${D.AS_OF_LABEL}.</span>
  </footer>`;
}

const sectionHead = (idx, label, title, dek) => `
  <div class="eyebrow"><span class="idx">${idx}</span><span>${label}</span></div>
  ${title ? `<h2 class="h2">${title}</h2>` : ''}${dek ? `<p class="dek">${dek}</p>` : ''}`;

// =================================================================== PASAR
function renderPasar(page) {
  const snap = D.ANCHORED.map((d) => ({ a: asset(d.id), R: analysis(d.id).report }));
  page.innerHTML = `
  <section class="section hero">
    <div class="hero-text stack" style="--gap: var(--s4)">
      <div class="eyebrow"><span class="idx">01</span><span>Kondisi pasar kontemporer · ${D.AS_OF_LABEL}</span></div>
      <h1 class="display">Pasar di bawah tekanan ganda: <em>inflasi energi</em> dan reset valuasi AI</h1>
      <p class="dek">S&amp;P 500 turun tiga bulan beruntun, IHSG sekitar 38% di bawah level awal tahun di tengah usulan reklasifikasi MSCI, rupiah di rekor terlemah, dan The Fed bersiap menaikkan bunga lagi pada 9 Desember. Laboratorium ini memadukan konteks tersebut dengan engine analitik C++20 yang berjalan langsung di browser Anda.</p>
      <div class="cluster hero-meta"><span class="chip anc">Engine C++20 · WASM v${state.E.versionString}</span><span class="chip">${state.U.size} aset</span><span class="chip">${Object.keys(D.SOURCES).length} sumber</span></div>
    </div>
    <figure class="collage" id="collage"></figure>
  </section>

  <section class="section" id="kpi-sec" aria-label="Indikator utama">
    <div class="kpis">${D.KPIS.map((k) => `
      <article class="kpi">
        <div class="kpi-label"><span>${esc(k.label)}</span>${k.est ? '<span class="est" title="Nilai estimasi dari sumber sekunder">EST</span>' : ''}</div>
        <div class="kpi-value">${k.valueText || `${num(k.value, k.dec)}${k.unit || ''}`}</div>
        ${ok(k.delta) ? `<div class="kpi-delta">${deltaHTML(k.delta, 1, k.deltaLabel)}</div>` : ''}
        <div class="kpi-note">${esc(k.note)}</div>
        ${k.spark ? `<div class="chart spark" data-spark="${k.spark}" role="img" aria-label="Tren ${esc(k.label)} sejak akhir 2025"></div>` : ''}
        ${srcLinks(k.src)}
      </article>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Sinyal engine · aset makro</span><span class="card-sub">Skor 0–100</span></div>
        <div class="tbl-wrap"><table class="tbl">
          <thead><tr><th>Aset</th><th class="n">1 bln</th><th class="n">Prospek</th><th class="n">Risiko</th></tr></thead>
          <tbody>${snap.map(({ a, R }) => {
            const s = scoreLabel(R.s_total), k = riskLabel(R.s_risk);
            return `<tr><td class="ind"><a href="#analisis" data-pick="${a.id}">${esc(shortName(a))}</a></td><td class="n">${deltaHTML(R.ret_1m)}</td>
              <td class="n"><b>${num(R.s_total, 0)}</b><small class="lbl ${s.tone}">${s.text}</small></td><td class="n"><b>${num(R.s_risk, 0)}</b><small class="lbl ${k.tone}">${k.text}</small></td></tr>`;
          }).join('')}</tbody></table></div>
        <div class="card-foot">Dihitung dari seri berjangkar oleh engine WASM. USD/IDR naik = rupiah melemah. Klik nama untuk analisis lengkap.</div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Kinerja relatif 2026 (31 Des 2025 = 100)</span><span class="card-sub">Seri berjangkar sumber</span></div>
        <div class="chart" id="rel-chart" style="--h: 340px" role="img" aria-label="Grafik kinerja relatif S&P 500, IHSG, emas, Brent, dan Bitcoin sepanjang 2026"></div>
        <div class="legend" id="rel-legend"></div>
      </div>
    </div>
  </section>

  <section class="section">
    ${sectionHead('02', 'Tema utama', 'Enam kekuatan yang menggerakkan pasar', 'Ringkasan berbasis sumber: apa yang terjadi, potensi yang terbuka, dan risiko yang perlu diwaspadai.')}
    <div class="themes">${D.THEMES.map((t) => `
      <article class="card theme">
        <div class="cluster" style="--rata: space-between"><span class="chip">${t.tag}</span><span class="chip ${t.level === 'sangat tinggi' ? 'lvl-sangat' : t.level === 'tinggi' ? 'lvl-tinggi' : 'lvl-sedang'}">⚑ Dampak ${t.level}</span></div>
        <h3 class="h2">${t.title}</h3>
        <p>${t.body}</p>
        <div class="pc"><div class="pro"><h4 class="up">Potensi</h4><ul>${t.pros.map((x) => `<li>${x}</li>`).join('')}</ul></div>
          <div class="con"><h4 class="down">Risiko</h4><ul>${t.cons.map((x) => `<li>${x}</li>`).join('')}</ul></div></div>
        ${srcLinks(t.src)}
      </article>`).join('')}
    </div>
  </section>

  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Prospek 2027 · target akhir tahun S&amp;P 500</span><span class="card-sub">Garis putus = ${num(D.TARGETS.current, 0)} (30 Nov)</span></div>
        ${targetBars()}
        <div class="card-foot">Rentang 7.800–9.000 menyiratkan +6% s.d. +23% dari level kini. Proyeksi bank bukan jaminan. ${srcLinks(['ceo_targets', 'cnbc_jpm', 'cnbc_gs', 'indmoney'])}</div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Peta risiko</span><span class="card-sub">Penilaian editorial dari riset, bukan model</span></div>
        ${riskMap()}
      </div>
    </div>
  </section>

  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Kalender katalis</span></div>
        <ul class="timeline">${D.CALENDAR.map((c) => `<li class="${c.date < '2026-12-01' ? 'past' : ''}"><time datetime="${c.date}">${dateShort(c.date)}</time><div>${c.label} ${srcLinks([c.src])}</div></li>`).join('')}</ul>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Cara membaca data</span></div>
        <div class="stack" style="--gap: var(--s3)">
          <div class="callout"><strong>Berjangkar sumber.</strong> S&amp;P 500, IHSG, emas, Brent, Bitcoin, dan USD/IDR melewati titik harga yang dikutip dari media dan lembaga resmi; jalur harian di antaranya disintesis (Brownian bridge). Titik jangkar ditandai di grafik.</div>
          <div class="callout"><strong>Arketipe sintetis.</strong> Dua belas "saham" adalah profil sektor tipikal — bukan emiten nyata — yang digerakkan faktor pasar di atas. Gunakan untuk belajar membaca metrik.</div>
          <div class="callout"><strong>Data nyata Anda.</strong> Impor CSV (mis. ekspor Yahoo Finance) untuk menganalisis saham sungguhan dengan engine yang sama.</div>
          <button class="btn" type="button" data-open="import">Impor CSV</button>
        </div>
      </div>
    </div>
    <p class="disclaimer">Konten ini bersifat edukatif dan informatif, bukan rekomendasi membeli atau menjual efek. Penulis bukan penasihat keuangan berlisensi. Angka pasar dapat berubah setelah ${D.AS_OF_LABEL}; verifikasi ke sumber resmi sebelum mengambil keputusan.</p>
  </section>`;

  // kolase morph (mengikuti bagian aplikasi yang terakhir dibuka)
  const prev = state.prevSection;
  mountCollage($('#collage'), {
    start: 'pasar', from: prev && prev !== 'pasar' ? prev : null,
    onCta: () => $('#kpi-sec').scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth', block: 'start' }),
  });
  // sparkline
  $$('[data-spark]', page).forEach((h) => {
    const a = asset(h.dataset.spark);
    const i0 = Math.max(0, a.dates.findIndex((d) => d >= '2025-12-31'));
    const vals = a.c.slice(i0);
    const up = vals[vals.length - 1] >= vals[0];
    sparkline(h, vals, a.id === 'USDIDR' ? (up ? T.down : T.up) : (up ? T.up : T.down));
  });
  // relatif
  const ids = ['SPX', 'IHSG', 'XAU', 'BRENT', 'BTC'];
  const base = asset('SPX').dates.filter((d) => d >= '2025-12-31');
  const series = ids.map((id, k) => {
    const a = asset(id);
    const m = new Map(a.dates.map((d, i) => [d, a.c[i]]));
    const b0 = m.get(base.find((d) => m.has(d)));
    return { name: shortName(a), color: T.c[k], values: Float64Array.from(base, (d) => (m.has(d) ? (m.get(d) / b0) * 100 : NaN)), width: 1.7 };
  });
  lineChart($('#rel-chart'), { x: base, series, yFmt: (v) => num(v, 0), refs: [{ y: 100, color: 'rgba(239,226,201,0.35)' }] });
  $('#rel-legend').innerHTML = series.map((s) => {
    const last = s.values[s.values.length - 1];
    return `<span><i class="sw" style="background:${s.color}"></i>${s.name} <b class="${tone(last - 100)}">${arrow(last - 100)} ${pct(last / 100 - 1, 1, true)}</b></span>`;
  }).join('');
}

function targetBars() {
  const lo = 6500, hi = 9300, x = (v) => ((v - lo) / (hi - lo)) * 100;
  return `<div class="bars" role="list">${D.TARGETS.items.map((t) => `
    <div class="bar-row" role="listitem"><div class="lbl">${t.who}${t.note ? `<small>${t.note}</small>` : ''}</div>
      <div class="bar-track"><div class="bar-fill" style="inline-size:${x(t.v)}%"></div>
        <div class="bar-ref" style="inset-inline-start:${x(D.TARGETS.current)}%"></div>
        <div class="bar-val" style="inset-inline-start:${Math.min(x(t.v), 72)}%">${num(t.v, 0)} · ${pct(t.v / D.TARGETS.current - 1, 0, true)}</div></div></div>`).join('')}
  </div>`;
}

function riskMap() {
  const P_ = ['Rendah', 'Sedang', 'Tinggi'], I_ = ['Sedang', 'Tinggi', 'Sangat tinggi'];
  const heat = (p, i) => `rgba(229,87,77,${0.05 + 0.07 * (p + i)})`;
  let html = '<div class="riskmap">';
  for (let p = 2; p >= 0; p--) {
    html += `<div class="ylab">${P_[p]}</div>`;
    for (let i = 0; i < 3; i++) {
      const items = D.RISKS.filter((r) => r.p === p && r.i === i);
      html += `<div class="cell" style="background:${heat(p, i)}">${items.map((r) => `<div class="rm">${r.name}</div>`).join('')}</div>`;
    }
  }
  html += '<div></div>' + I_.map((x) => `<div class="xlab">${x}</div>`).join('') + '</div>';
  return `${html}<div class="legend" style="margin-top:var(--s2)"><span>↑ Probabilitas</span><span>→ Dampak terhadap pasar</span></div>`;
}

// ================================================================ ANALISIS
function rangeStart(a, range) {
  const n = a.c.length;
  if (range === '1m') return Math.max(0, n - 21);
  if (range === '3m') return Math.max(0, n - 63);
  if (range === '6m') return Math.max(0, n - 126);
  if (range === 'ytd') { const i = a.dates.findIndex((d) => d >= '2026-01-01'); return i < 0 ? 0 : i; }
  return 0;
}

function assetHeader(a, R) {
  return `<div class="asset-head">
    <div class="stack" style="--gap: var(--s2)">
      <div class="cluster">${kindChip(a)}${a.provenance === 'synthetic' ? '' : `<span class="chip">${esc(a.kind)}</span>`}<span class="chip">${a.ccy}</span>${a.sector ? `<span class="chip">${esc(a.sector)}</span>` : ''}</div>
      <h1 class="display" style="font-size: clamp(2rem, 1.4rem + 2vw, 3rem)">${esc(a.name)}</h1>
    </div>
    <div class="stack px-block" style="--gap: 6px">
      <span class="px">${P(a, R.last)}</span>
      <span>${deltaHTML(R.chg_1d, 2, `· ${dateLong(a.dates[a.dates.length - 1])}`)}</span>
    </div>
  </div>
  <p class="provenance">${esc(a.provenanceText || '')}${a.estNote ? ` ${esc(a.estNote)}` : ''}${a.blurb ? ` — ${esc(a.blurb)}` : ''}</p>`;
}

function renderAnalisis(page) {
  const a = asset(), { report: R, series: S, ms } = analysis(a.id);
  const sc = scoreLabel(R.s_total), rk = riskLabel(R.s_risk);
  const { pros, cons } = prospects(R, a);
  const C = state.chart;
  const seg = (name, cur, opts) => `<div class="seg" role="group" aria-label="${name}">${opts.map(([v, l]) => `<button type="button" data-${name}="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
  page.innerHTML = `
  <section class="section">
    <div class="eyebrow"><span class="idx">02</span><span>Analisis aset</span></div>
    ${assetHeader(a, R)}
    <div class="card">
      <div class="toolbar">
        ${seg('range', C.range, [['1m', '1B'], ['3m', '3B'], ['6m', '6B'], ['ytd', 'YTD'], ['all', 'Semua']])}
        ${seg('mode', C.mode, [['candle', 'Candle'], ['line', 'Garis']])}
        <div class="cluster">
          ${[['sma20', 'SMA 20', T.c[1]], ['sma50', 'SMA 50', T.c[0]], ['sma200', 'SMA 200', T.c[4]], ['bb', 'Bollinger', T.cream]].map(([k, l, c]) => `<label class="toggle" style="--sw:${c}"><input type="checkbox" data-ov="${k}" ${C.ov[k] ? 'checked' : ''}>${l}</label>`).join('')}
        </div>
        ${seg('lower', C.lower, [['rsi', 'RSI'], ['macd', 'MACD'], ['stoch', 'Stokastik'], ['adx', 'ADX']])}
      </div>
      <div class="chart tall" id="px-chart" role="img" aria-label="Grafik harga ${esc(a.name)} dengan indikator teknikal"></div>
      <div class="legend" id="px-legend"></div>
    </div>
  </section>

  <section class="section">
    <div class="grid" style="--min: 380px">
      <div class="card">
        <div class="card-head"><span class="card-title">Skor Prospek</span><span class="card-sub">Statistik harga · bukan rekomendasi</span></div>
        <div class="score-wrap">
          ${gauge(R.s_total, sc)}
          <div class="stack" style="--gap: 10px">${[
            ['Tren', R.s_trend, '25%'], ['Momentum', R.s_momentum, '20%'], ['Kualitas imbal hasil', R.s_quality, '20%'],
            ['Ketahanan', R.s_resilience, '15%'], ['Rezim volatilitas', R.s_volreg, '10%'], ['Rezim HMM', R.s_regime, '10%'],
          ].map(([l, v, w]) => meter(l, v, w)).join('')}</div>
        </div>
        <div class="card-foot">Skor Risiko <b>${num(R.s_risk, 0)}/100</b> · <span class="${rk.tone}">${rk.text}</span>. Bobot komponen tertera; rumus lengkap di Metodologi.</div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Potensi &amp; risiko</span><span class="card-sub">Diturunkan dari angka + konteks makro</span></div>
        <div class="pc">
          <div class="pro"><h4 class="up">Potensi</h4><ul>${(pros.length ? pros : ['Belum ada sinyal positif yang menonjol.']).map((x) => `<li>${x}</li>`).join('')}</ul></div>
          <div class="con"><h4 class="down">Risiko</h4><ul>${(cons.length ? cons : ['Tidak ada sinyal risiko yang menonjol.']).map((x) => `<li>${x}</li>`).join('')}</ul></div>
        </div>
      </div>
    </div>
  </section>

  <section class="section">
    <div class="card">
      <div class="card-head"><span class="card-title">Ringkasan analitik</span><span class="card-sub">Engine: ${num(ms, 1)} ms · ${num(R.n_obs, 0)} observasi</span></div>
      <div class="narr">${narrative(R, a).map((p) => `<section><h4>${p.h}</h4><div><p>${p.t}</p>${p.themes ? `<p style="margin-top:6px"><a class="src" href="#pasar">Lihat tema di halaman Pasar →</a></p>` : ''}</div></section>`).join('')}</div>
    </div>
  </section>

  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Sinyal teknikal</span></div>
        <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Indikator</th><th class="n">Nilai</th><th>Bacaan</th></tr></thead>
          <tbody>${signals(R, a).map((s) => `<tr><td class="ind">${s.ind}</td><td class="n ${s.tone}">${s.val}</td><td class="read">${s.read}</td></tr>`).join('')}</tbody></table></div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Statistik kinerja</span></div>
        <dl class="kv">${[
          ['1 minggu', pct(R.ret_1w, 1, true)], ['1 bulan', pct(R.ret_1m, 1, true)], ['3 bulan', pct(R.ret_3m, 1, true)], ['6 bulan', pct(R.ret_6m, 1, true)],
          ['Sepanjang data', pct(R.ret_all, 1, true)], ['CAGR', pct(R.cagr, 1, true)], ['Volatilitas', pct(R.vol_ann, 1)], ['Sharpe', num(R.sharpe, 2)],
          ['Sortino', num(R.sortino, 2)], ['Calmar', num(R.calmar, 2)], ['Omega', num(R.omega, 2)], ['Hari naik', pct(R.win_rate, 0)],
          ['Hari terbaik', pct(R.best_d, 2, true)], ['Hari terburuk', pct(R.worst_d, 2, true)], ['Hurst', num(R.hurst, 2)], ['Autokorelasi lag-1', num(R.acf1, 3)],
        ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
        <div class="card-foot">Hurst &gt; 0,5 mengindikasikan persistensi tren; &lt; 0,5 kecenderungan berbalik arah. rf = ${pct(ccy(a).rf, 1)} (${a.ccy}).</div>
      </div>
    </div>
  </section>

  ${a.fundamentals ? valuationCard(a, R) : `<section class="section"><div class="empty">Valuasi per saham tidak berlaku untuk ${a.kind.toLowerCase()} ${esc(a.name)}. Pilih arketipe saham atau impor CSV dengan data fundamental untuk membuka modul valuasi DCF · DDM · Graham.</div></section>`}`;

  drawPriceChart(a, S);
  bindAnalisis(a);
  if (a.fundamentals) runValuation(a);
}

function gauge(v, sc) {
  const r = 62, c = 2 * Math.PI * r, f = Math.max(0, Math.min(100, v)) / 100;
  const col = sc.tone === 'up' ? 'var(--up)' : sc.tone === 'down' ? 'var(--down)' : 'var(--c1)';
  return `<div class="gauge" role="img" aria-label="Skor prospek ${num(v, 0)} dari 100, ${sc.text}">
    <svg viewBox="0 0 150 150"><circle cx="75" cy="75" r="${r}" fill="none" stroke="rgba(239,226,201,0.08)" stroke-width="9"/>
    <circle cx="75" cy="75" r="${r}" fill="none" stroke="${col}" stroke-width="9" stroke-linecap="round" stroke-dasharray="${c * f} ${c}"/></svg>
    <div class="g-num"><b>${num(v, 0)}</b><span>${sc.text}</span></div></div>`;
}
function meter(label, v, w) {
  const col = v >= 57 ? 'var(--up)' : v < 43 ? 'var(--down)' : 'var(--c1)';
  return `<div class="meter"><span class="m-l">${label} <span class="subtle">· ${w}</span></span>
    <div class="m-track"><div class="m-fill" style="inline-size:${Math.max(2, v)}%; background:${col}"></div><div class="m-mid"></div></div><b>${num(v, 0)}</b></div>`;
}

function drawPriceChart(a, S) {
  const C = state.chart, n = a.c.length;
  const i0 = rangeStart(a, C.range);
  const ovDefs = [['sma20', 'SMA 20', T.c[1]], ['sma50', 'SMA 50', T.c[0]], ['sma200', 'SMA 200', T.c[4]]];
  const overlays = ovDefs.filter(([k]) => C.ov[k]).map(([k, name, color]) => ({ name, values: S[k], color, width: 1.4 }));
  const lowers = {
    rsi: { type: 'rsi', a: S.rsi, label: 'RSI 14', names: ['RSI'], colors: [T.c[1]] },
    macd: { type: 'macd', a: S.macd, b: S.macd_sig, hist: S.macd_hist, label: 'MACD 12·26·9', names: ['MACD', 'Sinyal'], colors: [T.cream, T.c[0]] },
    stoch: { type: 'stoch', a: S.stoch_k, b: S.stoch_d, label: 'Stokastik 14·3', names: ['%K', '%D'], colors: [T.cream, T.c[0]] },
    adx: { type: 'adx', a: S.adx, b: S.pdi, c: S.mdi, label: 'ADX 14 · DMI', names: ['ADX', '+DI', '−DI'], colors: [T.cream, T.up, T.down] },
  };
  const anchors = a.anchorsMeta?.map((m) => ({ i: m.i, status: m.status, srcLabel: D.SOURCES[m.src]?.p || '' }));
  priceChart($('#px-chart'), {
    dates: a.dates, o: a.o, h: a.h, l: a.l, c: a.c, v: a.v, vLabel: a.provenance === 'synthetic' ? 'Volume (sintetis)' : 'Volume',
    i0, i1: n, mode: C.mode, overlays, band: C.ov.bb ? { up: S.bb_up, lo: S.bb_lo } : null, lower: lowers[C.lower], anchors, dec: a.dec,
  });
  const leg = overlays.map((o) => `<span><i class="sw" style="background:${o.color}"></i>${o.name}</span>`);
  if (C.ov.bb) leg.push('<span><i class="sw" style="background:rgba(239,226,201,.45)"></i>Bollinger 20·2</span>');
  leg.push(`<span><i class="sw" style="background:${T.up}"></i>Candle naik (berongga)</span><span><i class="sw" style="background:${T.down}"></i>Candle turun (terisi)</span>`);
  if (anchors) leg.push(`<span><i class="ring" style="border-color:${T.cream}"></i>Jangkar terverifikasi</span><span><i class="ring" style="border-color:${T.warm}"></i>Turunan</span><span><i class="ring" style="border-color:${T.orange}; border-style:dashed"></i>Estimasi</span>`);
  $('#px-legend').innerHTML = leg.join('');
}

function bindAnalisis(a) {
  const page = $('#page');
  const redraw = () => drawPriceChart(a, analysis(a.id).series);
  page.querySelectorAll('[data-range],[data-mode],[data-lower]').forEach((b) => b.addEventListener('click', () => {
    const k = b.dataset.range ? 'range' : b.dataset.mode ? 'mode' : 'lower';
    state.chart[k] = b.dataset[k];
    b.parentElement.querySelectorAll('button').forEach((x) => x.setAttribute('aria-pressed', x === b));
    redraw();
  }));
  page.querySelectorAll('[data-ov]').forEach((c) => c.addEventListener('change', () => { state.chart.ov[c.dataset.ov] = c.checked; redraw(); }));
}

// ----------------------------------------------------------------- valuasi
function valuationCard(a, R) {
  const f = a.fundamentals, cc = ccy(a);
  const v = state.val.get(a.id) || {
    eps: +f.eps.toPrecision(4), bvps: +f.bvps.toPrecision(4), dps: +f.dps.toPrecision(4), g1: +(f.g * 100).toFixed(1),
    years: 5, gTerm: +(cc.gTerm * 100).toFixed(1), r: +(cc.r * 100).toFixed(1), fcf: 80, bond: +(cc.bond * 100).toFixed(2),
  };
  state.val.set(a.id, v);
  const fld = (k, l, step = 'any', hint = '') => `<label class="field"><span>${l}</span><input type="number" step="${step}" inputmode="decimal" data-val="${k}" value="${v[k]}" ${hint ? `title="${hint}"` : ''}></label>`;
  return `<section class="section">
    ${sectionHead('·', 'Valuasi fundamental', null, null)}
    <div class="card">
      <div class="card-head"><span class="card-title">DCF dua tahap · Gordon DDM · Graham · reverse DCF</span><span class="card-sub">Harga kini ${P(a, R.last)}</span></div>
      ${a.provenance === 'synthetic' ? '<div class="callout">Fundamental arketipe diturunkan dari rasio sektor tipikal (P/E, P/B, imbal hasil dividen) pada harga sintetis terakhir — untuk latihan. Ubah angka sesuai laporan keuangan emiten nyata.</div>' : ''}
      <div class="form-grid">
        ${fld('eps', `EPS (${cc.label}/saham)`)}${fld('bvps', 'Nilai buku/saham')}${fld('dps', 'Dividen/saham')}
        ${fld('g1', 'Pertumbuhan tahap 1 (%)', '0.1')}${fld('years', 'Lama tahap 1 (tahun)', '1')}${fld('gTerm', 'Pertumbuhan terminal (%)', '0.1')}
        ${fld('r', 'Biaya ekuitas r (%)', '0.1')}${fld('fcf', 'Konversi laba → FCF (%)', '1')}${fld('bond', 'Imbal hasil obligasi 10 th (%)', '0.01', 'Asumsi — sesuaikan dengan data terbaru')}
      </div>
      <div id="val-out"></div>
    </div>
  </section>`;
}

function runValuation(a) {
  const v = state.val.get(a.id), R = analysis(a.id).report;
  const out = state.E.valuation({
    price: R.last, eps: v.eps, bvps: v.bvps, dps: v.dps, g1: v.g1 / 100, years: Math.max(1, Math.round(v.years)),
    gTerm: v.gTerm / 100, r: v.r / 100, fcfConv: v.fcf / 100, bondY: v.bond / 100,
  });
  const stat = (l, val, sub = '') => `<div class="stat"><span>${l}</span><b>${val}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const mos = (x) => (ok(x) ? `<span class="${x >= 0 ? 'up' : 'down'}">${arrow(x)} MoS ${pct(x, 0, true)}</span>` : '');
  const g = out.grid, half = Math.floor(g / 2);
  const rows = out.sens.map((row, i) => `<tr><th class="n">${pct(v.r / 100 + (i - half) * out.rStep, 1)}</th>${row.map((x, j) => {
    const rel = ok(x) ? x / R.last - 1 : NaN;
    const bg = ok(rel) ? divergingColor(Math.max(-1, Math.min(1, rel / 0.6))) : 'transparent';
    return `<td class="n cell ${i === half && j === half ? 'cur' : ''}" style="background:${bg}; color:${bg === 'transparent' ? 'inherit' : inkOn(bg)}" title="${ok(rel) ? `${pct(rel, 0, true)} vs harga` : 'r ≤ g'}">${ok(x) ? P(a, x) : '—'}</td>`;
  }).join('')}</tr>`).join('');
  $('#val-out').innerHTML = `
    <div class="statrow" style="margin-top: var(--s2)">
      ${stat('Nilai DCF', P(a, out.dcf), mos(out.mos_dcf))}
      ${stat('Gordon DDM', P(a, out.ddm))}
      ${stat('Graham Number', P(a, out.graham))}
      ${stat('Nilai gabungan', P(a, out.blend), mos(out.mos_blend))}
      ${stat('Pertumbuhan tersirat', pct(out.implied_g, 1, true), 'reverse DCF dari harga kini')}
      ${stat('P/E · P/B', `${num(out.pe, 1)}× · ${num(out.pb, 2)}×`, `PEG ${num(out.peg, 2)}`)}
      ${stat('Earnings yield', pct(out.earn_yield, 1), `premi vs obligasi ${pct(out.erp, 1, true)}`)}
      ${stat('ROE · g berkelanjutan', `${pct(out.roe, 1)} · ${pct(out.sust_g, 1)}`, `porsi nilai terminal ${pct(out.term_share, 0)}`)}
    </div>
    <div class="stack" style="--gap: var(--s2); margin-top: var(--s4)">
      <span class="card-title">Sensitivitas DCF · baris = biaya ekuitas, kolom = pertumbuhan terminal</span>
      <div class="tbl-wrap"><table class="tbl sens"><thead><tr><th class="n">r \\ g</th>${out.sens[0].map((_, j) => `<th class="n">${pct(v.gTerm / 100 + (j - half) * out.gStep, 1)}</th>`).join('')}</tr></thead><tbody>${rows}</tbody></table></div>
      <div class="legend"><span><i class="sw" style="background:${divergingColor(0.8)}"></i>Nilai di atas harga</span><span><i class="sw" style="background:${divergingColor(0)}"></i>Setara harga</span><span><i class="sw" style="background:${divergingColor(-0.8)}"></i>Di bawah harga</span><span>Bingkai = asumsi aktif</span></div>
    </div>
    <div class="card-foot">Nilai gabungan = rata-rata berbobot DCF 50%, DDM 25% (hanya bila rasio pembayaran dividen ≥ 25%), Graham 25%. Margin of safety (MoS) = (nilai − harga) / nilai. ${out.term_share > 0.75 ? 'Lebih dari 75% nilai berasal dari nilai terminal — hasil sangat peka terhadap asumsi jangka panjang. ' : ''}Model valuasi hanya sebaik asumsinya.</div>`;
  const onIn = debounce(() => {
    $$('[data-val]').forEach((i) => { const x = parseFloat(i.value); if (Number.isFinite(x)) v[i.dataset.val] = x; });
    runValuation(a);
  }, 220);
  $$('[data-val]').forEach((i) => { i.oninput = onIn; });
}

// ================================================================== RISIKO
function renderRisiko(page) {
  const a = asset(), { report: R, series: S } = analysis(a.id);
  const rk = riskLabel(R.s_risk);
  const st = (l, v, sub = '') => `<div class="stat"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  const stress = D.STRESS.filter((s) => state.U.has(s.factor)).map((s) => {
    const b = betaTo(a, s.factor);
    const impact = ok(b.beta) ? b.beta * s.shock : NaN;
    return { ...s, b, impact };
  });
  page.innerHTML = `
  <section class="section">
    ${sectionHead('03', 'Laboratorium risiko', `Risiko ${esc(a.name)}`, `Distribusi return, drawdown, volatilitas kondisional GARCH(1,1), rezim pasar HMM, dan uji tekanan berbasis skenario terkini. Skor Risiko <b>${num(R.s_risk, 0)}/100</b> — <span class="${rk.tone}">${rk.text}</span>.`)}
    <div class="statrow">
      ${st('Volatilitas tahunan', pct(R.vol_ann, 1), `21 hari: ${pct(R.vol_21d, 1)}`)}
      ${st('VaR 95% · 1 hari', pct(R.var95_h, 2), `parametrik ${pct(R.var95_p, 2)}`)}
      ${st('CVaR 95% · 1 hari', pct(R.cvar95_h, 2), `99%: ${pct(R.cvar99_h, 2)}`)}
      ${st('Drawdown maksimum', pct(R.mdd, 1), `kini ${pct(R.cur_dd, 1)}`)}
      ${st('Beta', num(R.beta, 2), a.benchName ? `vs ${esc(a.benchName)}` : 'tanpa benchmark')}
      ${st('Vol GARCH esok', pct(R.g_vol_now, 1), `jangka panjang ${pct(R.g_lr_vol, 1)}`)}
    </div>
  </section>
  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Distribusi return harian</span><span class="card-sub">vs kurva normal acuan</span></div>
        <div class="chart" id="hist-chart" style="--h: 300px" role="img" aria-label="Histogram return harian dengan garis VaR dan CVaR"></div>
        <div class="legend"><span><i class="sw" style="background:rgba(239,226,201,.5)"></i>Frekuensi</span><span><i class="sw" style="background:${T.down}"></i>Ekor ≤ VaR 95%</span><span><i class="sw" style="background:${T.c[0]}"></i>Normal (μ, σ sama)</span></div>
        <div class="card-foot">Skewness ${num(R.skew, 2)} · kurtosis berlebih ${num(R.kurt, 2)} · Jarque–Bera ${num(R.jb, 1)} (p ${R.jb_p < 0.001 ? '< 0,001' : num(R.jb_p, 3)}). Cornish–Fisher VaR 95%: ${pct(R.var95_cf, 2)}.</div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Drawdown (underwater)</span><span class="card-sub">Jarak dari puncak sebelumnya</span></div>
        <div class="chart" id="dd-chart" style="--h: 300px" role="img" aria-label="Grafik drawdown"></div>
        <div class="card-foot">Maks ${pct(R.mdd, 1)} · periode di bawah puncak terpanjang ${num(R.mdd_days, 0)} hari bursa · Ulcer Index ${num(R.ulcer, 1)}.</div>
      </div>
    </div>
  </section>
  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card">
        <div class="card-head"><span class="card-title">Volatilitas kondisional GARCH(1,1)</span><span class="card-sub">Riwayat + prakiraan 60 hari</span></div>
        <div class="chart" id="garch-chart" style="--h: 280px" role="img" aria-label="Volatilitas GARCH dan EWMA beserta prakiraan"></div>
        <div class="legend"><span><i class="sw" style="background:${T.cream}"></i>GARCH(1,1)</span><span><i class="sw" style="background:${T.c[1]}"></i>EWMA λ 0,94</span><span><i class="sw" style="background:${T.c[0]}"></i>Prakiraan</span></div>
        <dl class="kv">${[['ω', num(R.g_omega * 1e6, 3) + '·10⁻⁶'], ['α (reaksi)', num(R.g_alpha, 3)], ['β (persistensi)', num(R.g_beta, 3)], ['α + β', num(R.g_persist, 3)], ['Half-life', `${num(R.g_halflife, 0)} hari`], ['Log-likelihood', num(R.g_ll, 1)]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Rezim pasar · HMM Gaussian 2-state</span><span class="card-sub">Baum–Welch, peluang terhaluskan</span></div>
        <div class="chart" id="hmm-chart" style="--h: 280px" role="img" aria-label="Probabilitas rezim tenang dari model HMM"></div>
        <div class="legend"><span><i class="sw" style="background:${T.up}"></i>P(rezim tenang/naik)</span><span><i class="sw" style="background:rgba(239,226,201,.35)"></i>Harga (skala ternormalisasi)</span></div>
        <dl class="kv">${[['Rezim tenang: drift', pct(R.h_bull_mu, 0, true)], ['Rezim tenang: vol', pct(R.h_bull_vol, 0)], ['Rezim bergejolak: drift', pct(R.h_bear_mu, 0, true)], ['Rezim bergejolak: vol', pct(R.h_bear_vol, 0)], ['Durasi tenang', `${num(R.h_dur_bull, 0)} hari`], ['Durasi bergejolak', `${num(R.h_dur_bear, 0)} hari`]].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
      </div>
    </div>
  </section>
  <section class="section">
    <div class="card">
      <div class="card-head"><span class="card-title">Uji tekanan skenario</span><span class="card-sub">Pendekatan satu faktor: dampak ≈ β × guncangan faktor</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Skenario</th><th class="n">β ke faktor</th><th class="n">Korelasi</th><th class="n">Guncangan</th><th class="n">Estimasi dampak</th><th class="n">Harga tersirat</th></tr></thead>
      <tbody>${stress.map((s) => `<tr><td class="ind">${s.name}</td><td class="n">${num(s.b.beta, 2)}</td><td class="n">${num(s.b.corr, 2)}</td><td class="n">${pct(s.shock, 0, true)}</td>
        <td class="n ${Math.abs(s.b.corr) < 0.3 ? 'subtle' : tone(s.impact)}">${ok(s.impact) ? `${arrow(s.impact)} ${pct(s.impact, 1, true)}` : '—'}${Math.abs(s.b.corr) < 0.3 ? '<small class="lbl">hubungan lemah</small>' : ''}</td><td class="n">${ok(s.impact) ? P(a, R.last * (1 + s.impact)) : '—'}</td></tr>`).join('')}</tbody></table></div>
      <div class="card-foot">β dihitung dari return harian berpasangan pada tanggal bersama. Korelasi rendah (|ρ| &lt; 0,3) berarti estimasi kurang andal. Tidak menangkap efek nonlinier, likuiditas, maupun lompatan korelasi saat krisis.</div>
    </div>
  </section>
  <section class="section">
    <div class="card">
      <div class="card-head"><span class="card-title">Metrik risiko lengkap</span></div>
      <dl class="kv">${[
        ['VaR 99% · 1 hari', pct(R.var99_h, 2)], ['CVaR 99% · 1 hari', pct(R.cvar99_h, 2)], ['Rasio ekor (P95/|P5|)', num(R.tail_ratio, 2)], ['Rata-rata harian', pct(R.mean_d, 3, true)],
        ['Simpangan harian', pct(R.sd_d, 2)], ['Vol 63 hari', pct(R.vol_63d, 1)], ['Vol EWMA', pct(R.ewma_vol, 1)], ['Alpha tahunan', pct(R.alpha_ann, 1, true)],
        ['R² ke benchmark', num(R.r2, 2)], ['Tracking error', pct(R.te, 1)], ['Information ratio', num(R.ir, 2)], ['Up / down capture', `${pct(R.up_cap, 0)} / ${pct(R.down_cap, 0)}`],
        ['Intensitas lompatan', `${num(R.j_lambda, 1)}/thn`], ['Ukuran lompatan rata-rata', pct(R.j_mu, 1, true)], ['Vol difusi (tanpa lompatan)', pct(R.j_diff_vol, 1)], ['Jumlah lompatan terdeteksi', num(R.j_count, 0)],
      ].map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
    </div>
  </section>`;

  // histogram
  const rets = S.ret.filter(ok);
  const sorted = [...rets].sort((x, y) => x - y);
  const lo = sorted[Math.floor(sorted.length * 0.003)], hi = sorted[Math.ceil(sorted.length * 0.997) - 1];
  const H = state.E.histogram(Float64Array.from(rets), 40, lo, hi);
  histChart($('#hist-chart'), {
    ...H, tailBelow: -R.var95_h, xFmt: (v) => pct(v, 1),
    markers: [{ x: -R.var95_h, label: `VaR95 ${pct(-R.var95_h, 1)}`, color: T.down }, { x: -R.cvar95_h, label: `CVaR ${pct(-R.cvar95_h, 1)}`, color: T.orange }, { x: 0, label: '0', color: 'rgba(239,226,201,0.4)' }],
  });
  lineChart($('#dd-chart'), { x: a.dates, series: [{ name: 'Drawdown', values: S.drawdown, color: T.down, area: true, base: 0, width: 1.4, fmt: (v) => pct(v, 1) }], yFmt: (v) => pct(v, 0), floor0: true });
  // GARCH + prakiraan
  const fc = state.E.garchForecast(R, 60);
  const n = a.dates.length, tail = Math.min(n, 260), x0 = n - tail;
  const xs = [...a.dates.slice(x0), ...Array.from({ length: 60 }, (_, k) => `+${k + 1}`)];
  const gv = Float64Array.from(xs, (_, i) => (i < tail ? S.garch_vol[x0 + i] : NaN));
  const ev = Float64Array.from(xs, (_, i) => (i < tail ? S.ewma_vol[x0 + i] : NaN));
  const fv = Float64Array.from(xs, (_, i) => (i === tail - 1 ? S.garch_vol[n - 1] : i >= tail ? fc[i - tail] : NaN));
  lineChart($('#garch-chart'), {
    x: xs, dates: false, xTicks: [{ i: 0, label: dateShort(a.dates[x0]) }, { i: tail - 1, label: 'Kini' }, { i: xs.length - 1, label: '+60h' }],
    xFmt: (i) => (i < tail ? dateShort(xs[i]) : `Prakiraan hari ke-${i - tail + 1}`),
    series: [{ name: 'GARCH', values: gv, color: T.cream, width: 1.5 }, { name: 'EWMA', values: ev, color: T.c[1], width: 1.2 }, { name: 'Prakiraan', values: fv, color: T.c[0], width: 2, dash: [5, 4] }],
    refs: [{ y: R.g_lr_vol, label: `Jangka panjang ${pct(R.g_lr_vol, 0)}`, color: 'rgba(239,226,201,0.35)' }],
    yFmt: (v) => pct(v, 0), floor0: true,
    shade: [{ i0: tail - 1, i1: xs.length - 1, color: 'rgba(198,143,58,0.05)' }],
  });
  // HMM
  const pmin = Math.min(...a.c), pmax = Math.max(...a.c);
  const norm = Float64Array.from(a.c, (v) => (v - pmin) / (pmax - pmin || 1));
  lineChart($('#hmm-chart'), {
    x: a.dates, domain: [0, 1], ticks: [0, 0.5, 1],
    series: [{ name: 'Harga (norm.)', values: norm, color: 'rgba(239,226,201,0.4)', width: 1.2, noTip: true },
      { name: 'P(tenang)', values: S.hmm_bull, color: T.up, area: true, base: 0, areaAlpha: 0.22, width: 1.5, fmt: (v) => pct(v, 0) }],
    yFmt: (v) => pct(v, 0),
  });
}

// ================================================================ SIMULASI
function renderSimulasi(page) {
  const a = asset(), { report: R } = analysis(a.id), M = state.mc;
  const opt = (v, l, cur) => `<option value="${v}" ${String(cur) === String(v) ? 'selected' : ''}>${l}</option>`;
  page.innerHTML = `
  <section class="section">
    ${sectionHead('04', 'Simulasi Monte Carlo', `Ribuan masa depan untuk ${esc(a.name)}`, 'Empat model stokastik dijalankan oleh engine C++20: GBM, GARCH(1,1) dengan volatilitas berkelompok, bootstrap blok stasioner dari return historis, dan Merton jump-diffusion. Hasilnya adalah distribusi kemungkinan — bukan ramalan.')}
    <div class="card">
      <div class="form-grid" id="mc-form">
        <label class="field"><span>Model</span><select data-mc="model">${opt('gbm', 'GBM (log-normal)', M.model)}${opt('garch', 'GARCH(1,1)', M.model)}${opt('bootstrap', 'Bootstrap historis', M.model)}${opt('jump', 'Jump-diffusion', M.model)}</select></label>
        <label class="field"><span>Horizon</span><select data-mc="horizon">${opt(21, '1 bulan (21 hari)', M.horizon)}${opt(63, '3 bulan (63 hari)', M.horizon)}${opt(126, '6 bulan (126 hari)', M.horizon)}${opt(252, '1 tahun (252 hari)', M.horizon)}</select></label>
        <label class="field"><span>Jumlah jalur</span><select data-mc="paths">${opt(2000, '2.000', M.paths)}${opt(5000, '5.000', M.paths)}${opt(10000, '10.000', M.paths)}${opt(20000, '20.000', M.paths)}</select></label>
        <label class="field"><span>Asumsi drift</span><select data-mc="drift">${opt('zero', 'Netral (0%)', M.drift)}${opt('hist', `Historis (${pct(Math.max(-0.5, Math.min(0.5, R.mean_d * 252)), 0, true)}/thn, dibatasi ±50%)`, M.drift)}${opt('custom', 'Kustom…', M.drift)}</select></label>
        <label class="field" ${M.drift === 'custom' ? '' : 'hidden'} id="mc-custom"><span>Drift kustom (%/thn)</span><input type="number" step="0.5" data-mc="custom" value="${M.custom}"></label>
        <label class="field"><span>Target naik (%)</span><input type="number" step="1" min="0" data-mc="target" value="${M.target}"></label>
        <label class="field"><span>Batas rugi (%)</span><input type="number" step="1" min="0" max="95" data-mc="stop" value="${M.stop}"></label>
        <label class="field"><span>Seed acak</span><input type="number" step="1" min="1" data-mc="seed" value="${M.seed}"></label>
      </div>
      <div class="card-foot" id="mc-params"></div>
    </div>
  </section>
  <section class="section">
    <div class="card">
      <div class="card-head"><span class="card-title">Kerucut kemungkinan harga</span><span class="card-sub" id="mc-time"></span></div>
      <div class="chart tall" id="fan-chart" role="img" aria-label="Fan chart hasil simulasi Monte Carlo"></div>
      <div class="legend"><span><i class="sw" style="background:${T.cream}"></i>Median</span><span><i class="sw" style="background:${T.c[0]}"></i>Rata-rata</span><span><i class="sw" style="background:rgba(239,226,201,.32)"></i>P25–P75</span><span><i class="sw" style="background:rgba(239,226,201,.16)"></i>P5–P95</span><span><i class="sw" style="background:rgba(91,159,227,.6)"></i>Contoh jalur</span></div>
    </div>
  </section>
  <section class="section">
    <div class="grid" style="--min: 420px">
      <div class="card"><div class="card-head"><span class="card-title">Statistik di akhir horizon</span></div><div class="statrow" id="mc-stats"></div></div>
      <div class="card"><div class="card-head"><span class="card-title">Distribusi harga akhir</span></div>
        <div class="chart" id="mc-hist" style="--h: 260px" role="img" aria-label="Histogram harga akhir simulasi"></div>
        <div class="card-foot" id="mc-read"></div></div>
    </div>
  </section>`;
  const run = () => runMC(a, R);
  const upd = debounce(() => {
    $$('[data-mc]').forEach((el) => { const k = el.dataset.mc; M[k] = el.tagName === 'SELECT' && ['model', 'drift'].includes(k) ? el.value : parseFloat(el.value); });
    $('#mc-custom').hidden = M.drift !== 'custom';
    run();
  }, 200);
  $$('[data-mc]').forEach((el) => el.addEventListener(el.tagName === 'SELECT' ? 'change' : 'input', upd));
  run();
}

function runMC(a, R) {
  const M = state.mc, S = analysis(a.id).series;
  const sigma = R.vol_ann / Math.sqrt(252);
  let mu = 0;
  if (M.drift === 'hist') mu = Math.max(-0.5, Math.min(0.5, R.mean_d * 252)) / 252;
  if (M.drift === 'custom') mu = (ok(M.custom) ? M.custom : 0) / 100 / 252;
  const hist = Float64Array.from(S.ret.filter(ok), (r) => Math.log(1 + r));
  const isJump = M.model === 'jump';
  const params = {
    model: MC_MODELS[M.model], S0: R.last, mu_d: mu, sigma_d: isJump && ok(R.j_diff_vol) ? R.j_diff_vol / Math.sqrt(252) : sigma,
    g_omega: R.g_omega, g_alpha: R.g_alpha, g_beta: R.g_beta, var0: R.g_var_next, hist,
    j_lambda_d: (R.j_lambda || 0) / 252, j_mu: R.j_mu || 0, j_sigma: R.j_sigma || 0,
    horizon: Math.round(M.horizon), paths: Math.round(M.paths), seed: Math.max(1, Math.round(M.seed || 1)),
    target: M.target > 0 ? R.last * (1 + M.target / 100) : 0, stop: M.stop > 0 ? R.last * (1 - Math.min(95, M.stop) / 100) : 0, samples: 36, bins: 44,
  };
  const t0 = performance.now();
  const mc = state.E.monteCarlo(params);
  const ms = performance.now() - t0;
  $('#mc-time').textContent = `${num(params.paths, 0)} jalur × ${params.horizon} hari · ${num(ms, 0)} ms di WASM`;
  const descr = {
    gbm: `GBM: μ ${pct(mu * 252, 1, true)}/thn, σ ${pct(R.vol_ann, 1)}.`,
    garch: `GARCH: ω ${num(R.g_omega * 1e6, 2)}·10⁻⁶, α ${num(R.g_alpha, 3)}, β ${num(R.g_beta, 3)}, σ awal ${pct(R.g_vol_now, 1)}/thn; drift ${pct(mu * 252, 1, true)}.`,
    bootstrap: `Bootstrap blok stasioner (rata-rata 5 hari) dari ${num(hist.length, 0)} return historis yang didemean; drift ${pct(mu * 252, 1, true)}.`,
    jump: R.j_count > 0 ? `Jump-diffusion: λ ${num(R.j_lambda, 1)} lompatan/thn (μJ ${pct(R.j_mu, 1, true)}, σJ ${pct(R.j_sigma, 1)}), σ difusi ${pct(R.j_diff_vol, 1)}.` : `Jump-diffusion: tidak ada lompatan > 3σ (MAD) terdeteksi pada data ini — model setara GBM dengan σ ${pct(R.j_diff_vol, 1)}.`,
  };
  $('#mc-params').textContent = `Parameter dari engine: ${descr[M.model]}`;
  fanChart($('#fan-chart'), { bands: mc.bands, mean: mc.mean, samples: mc.samples, S0: R.last, target: params.target, stop: params.stop, dec: a.dec });
  const s = mc.stats;
  const st = (l, v, sub = '') => `<div class="stat"><span>${l}</span><b>${v}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
  $('#mc-stats').innerHTML = [
    st('Median', P(a, s.median), pct(s.median / R.last - 1, 1, true)),
    st('Rentang P5–P95', `${P(a, s.p05)} – ${P(a, s.p95)}`),
    st('Peluang rugi', pct(s.prob_loss, 1), `turun ≥20%: ${pct(s.prob_loss20, 1)}`),
    st('Peluang naik ≥10%', pct(s.prob_gain10, 1)),
    st(`Sentuh target +${num(M.target, 0)}%`, pct(s.prob_target, 1), `lebih dulu dari batas rugi: ${pct(s.prob_target_first, 1)}`),
    st(`Sentuh batas −${num(M.stop, 0)}%`, pct(s.prob_stop, 1)),
    st('VaR 95% horizon', pct(s.var95, 1), `CVaR ${pct(s.cvar95, 1)}`),
    st('Rata-rata drawdown jalur', pct(s.avg_maxdd, 1)),
  ].join('');
  const binsN = mc.hist.length;
  histChart($('#mc-hist'), { counts: mc.hist, lo: s.hist_lo, hi: s.hist_hi, xFmt: (v) => P(a, v), countLabel: 'Jalur', color: T.c[1],
    markers: [{ x: R.last, label: 'Kini', color: T.cream }, { x: s.p05, label: 'P5', color: T.down }], tailBelow: s.p05 - (s.hist_hi - s.hist_lo) / binsN / 2 });
  const skewNote = s.mean > s.median ? 'Rata-rata di atas median — distribusi miring kanan khas log-normal: sebagian kecil jalur naik sangat tinggi.' : 'Median di atas rata-rata — ekor kiri lebih berat.';
  $('#mc-read').textContent = `${skewNote} Dengan horizon ${params.horizon} hari, 90% jalur berakhir antara ${P(a, s.p05)} dan ${P(a, s.p95)}.`;
}

// ============================================================== PORTOFOLIO
function renderPortofolio(page) {
  const F = state.pf;
  const all = [...state.U.values()];
  page.innerHTML = `
  <section class="section">
    ${sectionHead('05', 'Konstruksi portofolio', 'Frontier efisien &amp; alokasi optimal', 'Engine menghitung kovarians (opsional shrinkage Ledoit–Wolf), lalu mencari portofolio long-only: bobot setara, varians minimum, Sharpe maksimum, dan paritas risiko (kontribusi risiko setara). Pilih 2–8 aset.')}
    <div class="card">
      <div class="asset-chips" id="pf-chips">${all.map((a) => `<label class="toggle"><input type="checkbox" data-pf="${a.id}" ${F.ids.includes(a.id) ? 'checked' : ''}>${esc(shortName(a))}</label>`).join('')}</div>
      <div class="cluster" style="--gap: var(--s3)">
        <label class="field" style="flex-direction:row; align-items:center; gap:8px"><span>Suku bunga bebas risiko (%)</span><input type="number" step="0.25" id="pf-rf" value="${F.rf}" style="inline-size:90px"></label>
        <label class="toggle"><input type="checkbox" id="pf-shrink" ${F.shrink ? 'checked' : ''}>Shrinkage Ledoit–Wolf</label>
        <label class="toggle"><input type="checkbox" id="pf-usd" ${F.usd ? 'checked' : ''}>Konversi aset IDR ke USD</label>
      </div>
      <p class="form-error" id="pf-err" hidden></p>
    </div>
  </section>
  <section class="section" id="pf-out"></section>`;
  const recompute = debounce(() => {
    F.ids = $$('[data-pf]').filter((c) => c.checked).map((c) => c.dataset.pf);
    F.rf = parseFloat($('#pf-rf').value) || 0; F.shrink = $('#pf-shrink').checked; F.usd = $('#pf-usd').checked;
    runPortfolio();
  }, 200);
  $$('[data-pf]').forEach((c) => c.addEventListener('change', () => {
    const n = $$('[data-pf]').filter((x) => x.checked).length;
    if (n > 8) { c.checked = false; flashErr('Maksimal 8 aset agar warna & grafik tetap terbaca.'); return; }
    recompute();
  }));
  ['#pf-rf', '#pf-shrink', '#pf-usd'].forEach((s) => $(s).addEventListener(s === '#pf-rf' ? 'input' : 'change', recompute));
  runPortfolio();
}
function flashErr(msg) { const e = $('#pf-err'); e.textContent = msg; e.hidden = false; setTimeout(() => { e.hidden = true; }, 3500); }

function runPortfolio() {
  const F = state.pf, out = $('#pf-out');
  disposeCharts();
  if (F.ids.length < 2) { out.innerHTML = '<div class="empty">Pilih minimal dua aset.</div>'; return; }
  const fx = state.U.get('USDIDR');
  const list = F.ids.map((id) => {
    const a = asset(id);
    if (F.usd && a.ccy === 'IDR' && a.kind !== 'Valas') {
      const r = alignTo(a, fx);
      return { ...a, c: Float64Array.from(a.c, (v, i) => v / r[i]), dates: a.dates, conv: true };
    }
    return a;
  }).map((a) => {  // buang tanggal tanpa kurs
    const keep = a.dates.map((_, i) => ok(a.c[i]));
    return { ...a, dates: a.dates.filter((_, i) => keep[i]), c: Float64Array.from(a.c.filter((_, i) => keep[i])) };
  });
  const { dates, prices } = commonDates(list);
  if (dates.length < 60) { out.innerHTML = '<div class="empty">Tanggal bersama kurang dari 60 hari — pilih aset dengan periode data yang tumpang tindih.</div>'; return; }
  const rows = prices.map((p) => Float64Array.from({ length: p.length - 1 }, (_, i) => p[i + 1] / p[i] - 1));
  const t0 = performance.now();
  const Pf = state.E.portfolio(rows, { rf: F.rf / 100, shrink: F.shrink, nRandom: 2500, nFrontier: 40, seed: 11 });
  const ms = performance.now() - t0;
  const names = list.map((a) => shortName(a) + (a.conv ? ' (US$)' : ''));
  const cols = list.map((_, i) => T.c[i % 8]);
  const pcol = [T.warm, T.c[1], T.c[0], T.c[3]];
  out.innerHTML = `
    <div class="grid" style="--min: 440px">
      <div class="card">
        <div class="card-head"><span class="card-title">Frontier efisien long-only</span><span class="card-sub">${num(dates.length, 0)} hari bersama · ${num(ms, 0)} ms</span></div>
        <div class="chart" id="pf-frontier" style="--h: 380px" role="img" aria-label="Frontier efisien dan portofolio acak"></div>
        <div class="legend">${Pf.portfolios.map((p, i) => `<span><i class="ring" style="border-color:${pcol[i]}; background:${pcol[i]}"></i>${p.name}</span>`).join('')}<span><i class="sw" style="background:${T.cream}"></i>Frontier</span><span><i class="sw" style="background:#338ced"></i>Portofolio acak (warna = Sharpe)</span></div>
      </div>
      <div class="card">
        <div class="card-head"><span class="card-title">Matriks korelasi</span><span class="card-sub">Return harian ${F.shrink ? '(Ledoit–Wolf)' : '(sampel)'}</span></div>
        ${heatmap(names, Pf.corr)}
        <div class="legend"><span><i class="sw" style="background:${divergingColor(-1)}"></i>−1</span><span><i class="sw" style="background:${divergingColor(0)}"></i>0</span><span><i class="sw" style="background:${divergingColor(1)}"></i>+1</span></div>
      </div>
    </div>
    <div class="card">
      <div class="card-head"><span class="card-title">Perbandingan portofolio</span><span class="card-sub">rf = ${pct(F.rf / 100, 2)} · tahunan</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Portofolio</th><th class="n">Return/thn</th><th class="n">Volatilitas</th><th class="n">Sharpe</th><th class="n">Rasio diversifikasi</th><th style="min-inline-size:200px">Bobot</th></tr></thead>
        <tbody>${Pf.portfolios.map((p, k) => `<tr><td class="ind"><i class="ring" style="display:inline-block;inline-size:9px;block-size:9px;border-radius:50%;background:${pcol[k]};margin-inline-end:8px"></i>${p.name}</td>
          <td class="n ${tone(p.ret)}">${pct(p.ret, 1, true)}</td><td class="n">${pct(p.vol, 1)}</td><td class="n">${num(p.sharpe, 2)}</td><td class="n">${num(p.dr, 2)}</td>
          <td><div class="wbar" role="img" aria-label="Bobot ${p.name}">${p.w.map((w, i) => (w > 0.002 ? `<i style="inline-size:${w * 100}%; background:${cols[i]}" title="${esc(names[i])} ${pct(w, 1)}"></i>` : '')).join('')}</div></td></tr>`).join('')}</tbody></table></div>
      <div class="legend">${names.map((nm, i) => `<span><i class="sw" style="background:${cols[i]}"></i>${esc(nm)}</span>`).join('')}</div>
    </div>
    <div class="card">
      <div class="card-head"><span class="card-title">Bobot &amp; kontribusi risiko per aset</span></div>
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Aset</th><th class="n">Return/thn</th><th class="n">Vol</th>${Pf.portfolios.map((p) => `<th class="n">${p.name.split(' ').map((w) => w[0]).join('')} bobot</th><th class="n">RC</th>`).join('')}</tr></thead>
        <tbody>${names.map((nm, i) => `<tr><td class="ind"><i class="sw" style="display:inline-block;inline-size:10px;block-size:10px;border-radius:2px;background:${cols[i]};margin-inline-end:8px"></i>${esc(nm)}</td><td class="n ${tone(Pf.mu[i])}">${pct(Pf.mu[i], 1, true)}</td><td class="n">${pct(Pf.vol[i], 1)}</td>
          ${Pf.portfolios.map((p) => `<td class="n">${pct(p.w[i], 1)}</td><td class="n subtle">${pct(p.rc[i], 1)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>
      <div class="card-foot">BS = Bobot Setara · VM = Varians Minimum · SM = Sharpe Maksimum · PR = Paritas Risiko. RC = kontribusi risiko (porsi varians portofolio). Return/thn = rata-rata aritmetika return harian × 252. Return historis ${dateShort(dates[0])} – ${dateShort(dates[dates.length - 1])} sangat dipengaruhi kejadian 2026 dan bukan prediksi; ${F.usd ? 'aset IDR dikonversi ke US$ memakai seri USD/IDR' : 'return dihitung dalam mata uang lokal tiap aset'}. Hasil optimasi mean-variance peka terhadap estimasi return.</div>
    </div>`;
  const ms_ = Pf.portfolios[2];
  frontierChart($('#pf-frontier'), {
    cloud: Pf.cloud, frontier: Pf.frontier, rf: F.rf / 100,
    points: Pf.portfolios.map((p, i) => ({ vol: p.vol, ret: p.ret, label: p.name, color: pcol[i], key: ['ew', 'mv', 'ms', 'rp'][i] })),
    assets: names.map((nm, i) => ({ vol: Pf.vol[i], ret: Pf.mu[i], label: nm })),
  });
  void ms_;
}

function heatmap(names, M) {
  const k = names.length;
  const ab = (s) => (s.length > 9 ? `${s.slice(0, 8)}…` : s);
  let h = `<div class="scroll-x"><div class="heat" style="grid-template-columns: minmax(84px, auto) repeat(${k}, minmax(44px, 1fr)); min-inline-size:${84 + k * 46}px" role="table" aria-label="Matriks korelasi">`;
  h += `<div></div>${names.map((n) => `<div class="ht" title="${esc(n)}">${esc(ab(n))}</div>`).join('')}`;
  for (let i = 0; i < k; i++) {
    h += `<div class="hl" title="${esc(names[i])}">${esc(names[i])}</div>`;
    for (let j = 0; j < k; j++) h += `<div class="hc" style="background:${divergingColor(M[i][j])}; color:${inkOn(divergingColor(M[i][j]))}" title="${esc(names[i])} × ${esc(names[j])}: ${num(M[i][j], 2)}">${num(M[i][j], 2)}</div>`;
  }
  return `${h}</div></div>`;
}

// =========================================================== metodologi
function methodHTML() {
  const anc = D.ANCHORED.map((d) => `<h3>${esc(d.name)}</h3><div class="tbl-wrap"><table class="tbl"><thead><tr><th>Tanggal</th><th class="n">Nilai</th><th>Status</th><th>Sumber</th></tr></thead><tbody>${d.anchors.map(([dt, v, s, src]) => `<tr><td>${dateShort(dt)}</td><td class="n">${num(v, d.dec)}</td><td>${{ v: 'Terverifikasi', d: 'Turunan', e: 'Estimasi' }[s]}</td><td><a class="src" href="${D.SOURCES[src].u}" target="_blank" rel="noopener">${esc(D.SOURCES[src].p)}</a></td></tr>`).join('')}</tbody></table></div>${d.estNote ? `<p>${esc(d.estNote)}</p>` : ''}`).join('');
  return `
  <h3>Tentang</h3>
  <p><strong>MXM Market Lab</strong> menggabungkan ringkasan kondisi pasar per ${D.AS_OF_LABEL} dengan engine analitik yang ditulis dalam <strong>C++20 freestanding</strong> (tanpa pustaka standar) dan dikompilasi ke <strong>WebAssembly</strong> dengan clang + wasm-ld. Seluruh perhitungan berjalan di perangkat Anda; tidak ada data yang dikirim ke server.</p>
  <h3>Engine C++20 → WASM</h3>
  <ul>
    <li><strong>Matematika:</strong> exp/log presisi ganda tanpa libm, CDF normal (Hart/West, ~1e−15), invers normal (Acklam + koreksi Halley), xoshiro256** + polar Marsaglia, Gamma Marsaglia–Tsang.</li>
    <li><strong>Indikator:</strong> SMA, EMA, RSI Wilder, MACD, Bollinger, ATR, Stokastik, ADX/DMI, OBV — konvensi TA-Lib.</li>
    <li><strong>Risiko:</strong> volatilitas, Sharpe, Sortino, Calmar, Omega, Ulcer, drawdown, VaR/CVaR historis, VaR parametrik & Cornish–Fisher, skewness/kurtosis, Jarque–Bera, Hurst (R/S), beta/alpha/R², tracking error, information ratio, up/down capture.</li>
    <li><strong>Model:</strong> GARCH(1,1) MLE dengan variance targeting (Nelder–Mead multi-start), EWMA RiskMetrics, HMM Gaussian 2-rezim (Baum–Welch berskala), deteksi lompatan berbasis MAD.</li>
    <li><strong>Simulasi:</strong> Monte Carlo GBM, GARCH, bootstrap blok stasioner Politis–Romano, Merton jump-diffusion; kuantil per langkah, peluang sentuh target/batas rugi.</li>
    <li><strong>Portofolio:</strong> kovarians sampel/Ledoit–Wolf, varians minimum & frontier (FISTA + proyeksi simplex), Sharpe maksimum (gradien terproyeksi), paritas risiko (coordinate descent), awan Dirichlet.</li>
    <li><strong>Valuasi:</strong> DCF dua tahap, Gordon DDM, Graham Number, reverse DCF (bisection), matriks sensitivitas.</li>
  </ul>
  <p>Keluaran engine diuji silang terhadap NumPy/SciPy (indikator, VaR, Jarque–Bera, beta, MLE GARCH, optimasi SLSQP) — lihat <code>tools/verify_numerics.py</code>.</p>
  <h3>Skor Prospek & Skor Risiko</h3>
  <p>Skor Prospek (0–100) = 25% Tren (jarak ke SMA-200, posisi SMA-50/200, kemiringan SMA-50, arah DMI berbobot ADX) + 20% Momentum (6 bulan tanpa minggu terakhir, 3 bulan, RSI dengan penalti jenuh beli, MACD/ATR) + 20% Kualitas (Sharpe & Sortino) + 15% Ketahanan (MDD, drawdown kini, CVaR) + 10% Rezim volatilitas (GARCH kini vs jangka panjang) + 10% Rezim HMM. Tiap komponen dipetakan halus dengan 50 + 50·tanh(x/skala). Skor Risiko (0–100) memadukan volatilitas, CVaR, MDD, kurtosis, dan rasio volatilitas GARCH. Skor adalah ringkasan statistik masa lalu, <strong>bukan</strong> sinyal beli/jual.</p>
  <h3>Data berjangkar</h3>
  <p>Seri harian dibangun dengan Brownian bridge heteroskedastik (inovasi GARCH-like) yang dipaksa melewati titik jangkar berikut. Status: <em>Terverifikasi</em> = dikutip langsung; <em>Turunan</em> = dihitung dari angka terverifikasi (mis. return bulanan); <em>Estimasi</em> = perkiraan, ditandai oranye putus-putus di grafik. Data OHLC intrahari dan volume arketipe adalah sintetis.</p>
  ${anc}
  <h3>Arketipe sintetis</h3>
  <p>Dua belas arketipe (bank, energi, konsumer, properti, AI, cloud, utilitas, tambang emas, dst.) adalah profil tipikal — bukan emiten nyata. Return = α + β·return faktor nyata (IHSG, S&amp;P 500, Brent, atau emas) + komponen idiosinkratik GARCH + lompatan Poisson. Fundamental diturunkan dari rasio sektor tipikal pada harga sintetis terakhir.</p>
  <h3>Batasan</h3>
  <ul><li>Jalur harian antarjangkar tidak mencerminkan pergerakan aktual hari demi hari.</li><li>Model statistik berasumsi masa lalu informatif bagi masa depan — asumsi yang sering gagal saat rezim berubah.</li><li>Uji tekanan memakai pendekatan linear satu faktor.</li><li>Konteks pasar dapat berubah cepat setelah ${D.AS_OF_LABEL}.</li></ul>
  <h3>Sumber</h3>
  <ul>${Object.values(D.SOURCES).map((s) => `<li><a class="src" href="${s.u}" target="_blank" rel="noopener">${esc(s.t)}</a> — ${esc(s.p)}</li>`).join('')}</ul>
  <h3>Penafian</h3>
  <p>Aplikasi ini untuk edukasi dan riset. Bukan nasihat investasi, hukum, atau pajak. Keputusan investasi sepenuhnya tanggung jawab Anda; pertimbangkan berkonsultasi dengan penasihat keuangan berlisensi.</p>`;
}

// ================================================================== impor
function bindDialogs() {
  const imp = $('#dlg-import'), met = $('#dlg-method');
  document.addEventListener('click', (e) => {
    const o = e.target.closest('[data-open]');
    if (o) { e.preventDefault(); if (o.dataset.open === 'import') { $('#imp-error').hidden = true; imp.showModal(); } else { $('#method-body').innerHTML = methodHTML(); met.showModal(); } }
    const pick = e.target.closest('[data-pick]');
    if (pick) { selectAsset(pick.dataset.pick); }
  });
  [imp, met].forEach((d) => d.addEventListener('click', (e) => { if (e.target === d) d.close(); }));
  $('#imp-sample').addEventListener('click', () => {
    $('#imp-text').value = sampleCSV(asset('A-BANKSW'));
    if (!$('#imp-name').value) $('#imp-name').value = 'Contoh bank';
    $('#imp-error').hidden = true;
  });
  $('#imp-file').addEventListener('change', async (e) => {
    const f = e.target.files?.[0];
    if (!f) return;
    $('#imp-text').value = await f.text();
    if (!$('#imp-name').value) $('#imp-name').value = f.name.replace(/\.[^.]+$/, '').slice(0, 40);
  });
  $('#import-form').addEventListener('submit', (e) => {
    if (e.submitter?.value !== 'ok') return;
    e.preventDefault();
    const err = $('#imp-error');
    try {
      const text = $('#imp-text').value;
      if (!text.trim()) throw new Error('Pilih file atau tempel isi CSV terlebih dahulu.');
      const d = parseCSV(text);
      const name = $('#imp-name').value.trim() || `Impor ${state.imports + 1}`;
      const cur = $('#imp-ccy').value, bench = $('#imp-bench').value || null;
      const last = d.c[d.c.length - 1];
      const fv = (id) => { const x = parseFloat($(id).value); return Number.isFinite(x) ? x : null; };
      const eps = fv('#imp-eps'), bvps = fv('#imp-bvps'), dps = fv('#imp-dps'), g = fv('#imp-g');
      const id = `CSV-${++state.imports}`;
      const a = {
        id, name, kind: 'Impor CSV', ccy: cur, dec: last >= 1000 || cur === 'IDR' ? (last >= 100 ? 0 : 2) : 2, bench, region: cur === 'IDR' ? 'ID' : 'AS',
        ...d, provenance: 'import', macro: cur === 'IDR' ? ['msci', 'idr'] : ['fed', 'ai'],
        provenanceText: `Data impor pengguna: ${d.c.length} hari bursa (${dateShort(d.dates[0])} – ${dateShort(d.dates[d.dates.length - 1])}). Diproses lokal di browser.`,
        fundamentals: eps != null ? { eps, bvps: bvps ?? NaN, dps: dps ?? 0, g: (g ?? 8) / 100 } : null,
      };
      state.U.set(id, a);
      populateSelect();
      imp.close();
      $('#import-form').reset();
      selectAsset(id, 'analisis');
    } catch (ex) {
      err.textContent = ex.message; err.hidden = false;
    }
  });
}

// ================================================================== pilih aset
function populateSelect() {
  const sel = $('#asset-select');
  const groups = [
    ['Indeks, komoditas & valas (berjangkar sumber)', (a) => a.provenance === 'anchored'],
    ['Arketipe sintetis · Indonesia', (a) => a.provenance === 'synthetic' && a.ccy === 'IDR'],
    ['Arketipe sintetis · Amerika Serikat', (a) => a.provenance === 'synthetic' && a.ccy === 'USD'],
    ['Data impor CSV', (a) => a.provenance === 'import'],
  ];
  const all = [...state.U.values()];
  sel.innerHTML = groups.map(([label, f]) => {
    const items = all.filter(f);
    return items.length ? `<optgroup label="${label}">${items.map((a) => `<option value="${a.id}" ${a.id === state.sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</optgroup>` : '';
  }).join('');
}

function selectAsset(id, goto) {
  if (!state.U.has(id)) return;
  state.sel = id;
  store.set('sel', state.U.get(id).provenance === 'import' ? 'IHSG' : id);
  $('#asset-select').value = id;
  if (goto && location.hash !== `#${goto}`) location.hash = goto;
  else if (state.section === 'pasar') location.hash = 'analisis';
  else render();
}

// ==================================================================== init
async function init() {
  readTheme();
  const splash = $('#splash');
  try {
    const t0 = performance.now();
    state.E = await Engine.load(new URL('../wasm/mxm_market.wasm', import.meta.url));
    $('#splash-text').textContent = 'Menyusun seri pasar & arketipe…';
    state.U = buildUniverse(state.E);
    if (!state.U.has(state.sel)) state.sel = 'IHSG';
    console.info(`[MXM] engine v${state.E.versionString} siap dalam ${(performance.now() - t0).toFixed(0)} ms`);
  } catch (e) {
    splash.classList.add('err');
    $('#splash-text').textContent = `Engine WebAssembly gagal dimuat: ${e.message}. Jalankan lewat server HTTP (mis. "python3 -m http.server" di folder web) — membuka file langsung (file://) diblokir oleh browser.`;
    console.error(e);
    return;
  }
  populateSelect();
  $('#asset-select').addEventListener('change', (e) => selectAsset(e.target.value));
  bindDialogs();
  window.addEventListener('hashchange', route);
  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(readTheme, 300); });
  route();
  requestAnimationFrame(() => splash.classList.add('gone'));
}

init();
