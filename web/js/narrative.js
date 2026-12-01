// MXM Market Lab — penyusun narasi analitik berbahasa Indonesia dari laporan engine.
// Semua kalimat diturunkan dari angka; tidak ada rekomendasi beli/jual.
import { THEMES } from './data.js';
import { dateLong, num, ok, pct, price } from './fmt.js';

export function scoreLabel(s) {
  if (!ok(s)) return { text: '—', tone: 'flat' };
  if (s >= 70) return { text: 'Kuat', tone: 'up' };
  if (s >= 57) return { text: 'Positif', tone: 'up' };
  if (s >= 43) return { text: 'Netral', tone: 'flat' };
  if (s >= 30) return { text: 'Lemah', tone: 'down' };
  return { text: 'Sangat lemah', tone: 'down' };
}
export function riskLabel(s) {
  if (!ok(s)) return { text: '—', tone: 'flat' };
  if (s >= 70) return { text: 'Sangat tinggi', tone: 'down' };
  if (s >= 55) return { text: 'Tinggi', tone: 'down' };
  if (s >= 40) return { text: 'Sedang', tone: 'flat' };
  if (s >= 25) return { text: 'Rendah', tone: 'up' };
  return { text: 'Sangat rendah', tone: 'up' };
}

const above = (x) => (x >= 0 ? 'di atas' : 'di bawah');

export function signals(R, a) {
  const P = (v) => price(v, a.dec);
  const rows = [];
  const add = (ind, val, read, tone) => rows.push({ ind, val, read, tone });
  if (ok(R.dist_sma200)) add('Harga vs SMA-200', pct(R.dist_sma200, 1, true), `Harga ${above(R.dist_sma200)} rata-rata 200 hari`, R.dist_sma200 >= 0 ? 'up' : 'down');
  else if (ok(R.dist_sma50)) add('Harga vs SMA-50', pct(R.dist_sma50, 1, true), `Harga ${above(R.dist_sma50)} rata-rata 50 hari`, R.dist_sma50 >= 0 ? 'up' : 'down');
  if (ok(R.golden)) add('SMA-50 / SMA-200', R.golden ? 'Golden cross' : 'Death cross', `Berlaku ${num(R.cross_age, 0)} hari bursa`, R.golden ? 'up' : 'down');
  if (ok(R.rsi)) {
    const r = R.rsi;
    const read = r > 70 ? 'Jenuh beli — rawan aksi ambil untung' : r < 30 ? 'Jenuh jual — peluang pantulan teknikal' : r >= 55 ? 'Momentum positif' : r <= 45 ? 'Momentum lemah' : 'Netral';
    add('RSI (14)', num(r, 1), read, r > 70 || r < 45 ? (r < 30 ? 'flat' : 'down') : r >= 55 ? 'up' : 'flat');
  }
  if (ok(R.macd_hist)) {
    const rising = ok(R.macd_hist_prev) ? R.macd_hist > R.macd_hist_prev : null;
    const read = `${R.macd_hist >= 0 ? 'Di atas' : 'Di bawah'} garis sinyal${rising == null ? '' : rising ? ', histogram membaik' : ', histogram memburuk'}`;
    add('MACD (12,26,9)', num(R.macd_hist, Math.abs(R.macd_hist) < 1 ? 3 : 2), read, R.macd_hist >= 0 ? 'up' : 'down');
  }
  if (ok(R.adx)) {
    const s = R.adx < 20 ? 'Tidak ada tren jelas' : R.adx < 25 ? 'Tren lemah' : R.adx < 40 ? 'Tren kuat' : 'Tren sangat kuat';
    const dir = R.pdi >= R.mdi ? 'arah naik (+DI dominan)' : 'arah turun (−DI dominan)';
    add('ADX (14)', num(R.adx, 1), `${s}, ${dir}`, R.adx < 20 ? 'flat' : R.pdi >= R.mdi ? 'up' : 'down');
  }
  if (ok(R.stoch_k)) add('Stokastik %K', num(R.stoch_k, 1), R.stoch_k > 80 ? 'Zona jenuh beli' : R.stoch_k < 20 ? 'Zona jenuh jual' : 'Zona tengah', R.stoch_k > 80 ? 'down' : R.stoch_k < 20 ? 'up' : 'flat');
  if (ok(R.bb_pctb)) add('Bollinger %B', num(R.bb_pctb, 2), R.bb_pctb > 1 ? 'Menembus pita atas' : R.bb_pctb < 0 ? 'Menembus pita bawah' : `Di dalam pita · lebar ${pct(R.bb_width, 1)}`, R.bb_pctb > 1 ? 'up' : R.bb_pctb < 0 ? 'down' : 'flat');
  if (ok(R.atr_pct)) add('ATR (14)', P(R.atr), `Rentang harian rata-rata ${pct(R.atr_pct, 2)}`, 'flat');
  if (ok(R.dist_hi)) add('Posisi 52 minggu', `${pct(R.dist_hi, 1, true)} / ${pct(R.dist_lo, 1, true)}`, `dari tertinggi ${P(R.hi_52w)} / terendah ${P(R.lo_52w)}`, R.dist_hi > -0.05 ? 'up' : R.dist_lo < 0.05 ? 'down' : 'flat');
  if (ok(R.obv_slope)) add('OBV (20 hari)', num(R.obv_slope, 2), R.obv_slope > 0.1 ? 'Volume mengonfirmasi kenaikan' : R.obv_slope < -0.1 ? 'Tekanan distribusi' : 'Volume netral', R.obv_slope > 0.1 ? 'up' : R.obv_slope < -0.1 ? 'down' : 'flat');
  return rows;
}

export function prospects(R, a) {
  const pros = [], cons = [];
  if (R.rsi < 35) pros.push(`RSI ${num(R.rsi, 0)} di area jenuh jual — secara historis sering diikuti pantulan jangka pendek.`);
  if (R.dist_lo < 0.08) pros.push(`Harga hanya ${pct(R.dist_lo, 1)} di atas titik terendah 52 minggu; ruang turun relatif terbatas bila level itu bertahan.`);
  if (R.dist_sma200 > 0) pros.push(`Tren primer naik: harga ${pct(R.dist_sma200, 1)} di atas SMA-200.`);
  if (R.golden === 1) pros.push(`Golden cross aktif sejak ${num(R.cross_age, 0)} hari bursa.`);
  if (R.macd_hist > 0 && R.macd_hist > R.macd_hist_prev) pros.push('Momentum MACD menguat di atas garis sinyal.');
  if (R.h_bull_prob > 0.6) pros.push(`Model HMM memberi peluang ${pct(R.h_bull_prob, 0)} berada di rezim tenang/naik.`);
  if (R.sharpe > 0.8) pros.push(`Imbal hasil per unit risiko baik (Sharpe ${num(R.sharpe, 2)}).`);
  if (ok(R.g_vol_now) && R.g_vol_now < R.g_lr_vol * 0.9) pros.push('Volatilitas kondisional di bawah rata-rata jangka panjang — kondisi lebih tenang.');
  if (R.down_cap < 0.8 && R.n_bench > 60 && R.corr_b > 0.3) pros.push(`Defensif terhadap benchmark: down-capture ${pct(R.down_cap, 0)}.`);

  if (R.dist_sma200 < 0) cons.push(`Harga ${pct(-R.dist_sma200, 1)} di bawah SMA-200 — tren primer masih turun.`);
  if (R.golden === 0) cons.push(`Death cross berlaku ${num(R.cross_age, 0)} hari bursa.`);
  if (R.rsi > 70) cons.push(`RSI ${num(R.rsi, 0)} jenuh beli — risiko koreksi teknikal.`);
  if (ok(R.g_vol_now) && R.g_vol_now > R.g_lr_vol * 1.15) cons.push(`Volatilitas GARCH ${pct(R.g_vol_now, 0)} di atas norma ${pct(R.g_lr_vol, 0)}; persistensi ${num(R.g_persist, 2)}.`);
  if (R.kurt > 1.5) cons.push(`Ekor distribusi gemuk (kurtosis berlebih ${num(R.kurt, 1)}) — kerugian ekstrem lebih sering dari asumsi normal.`);
  if (R.mdd < -0.25) cons.push(`Drawdown maksimum ${pct(R.mdd, 1)}; posisi kini ${pct(R.cur_dd, 1)} dari puncak.`);
  if (R.beta > 1.3) cons.push(`Beta tinggi (${num(R.beta, 2)}) — gejolak pasar diperbesar.`);
  if (R.h_bull_prob < 0.35) cons.push(`HMM menempatkan aset di rezim bergejolak (peluang rezim tenang ${pct(R.h_bull_prob, 0)}).`);
  for (const id of a.macro || []) {
    const t = THEMES.find((x) => x.id === id);
    if (t) cons.push(`Makro — ${t.title.toLowerCase()}: ${t.cons[0].charAt(0).toLowerCase()}${t.cons[0].slice(1)}`);
  }
  for (const id of a.macro || []) {
    const t = THEMES.find((x) => x.id === id);
    if (t && pros.length < 6) pros.push(`Makro — ${t.pros[0].charAt(0).toLowerCase()}${t.pros[0].slice(1)}`);
  }
  return { pros: pros.slice(0, 6), cons: cons.slice(0, 7) };
}

export function narrative(R, a) {
  const P = (v) => price(v, a.dec);
  const S = scoreLabel(R.s_total), K = riskLabel(R.s_risk);
  const paras = [];
  const last = a.dates[a.dates.length - 1];
  paras.push({
    h: 'Ringkasan',
    t: `${a.name} ditutup di ${P(R.last)} pada ${dateLong(last)} (${pct(R.chg_1d, 2, true)} sehari). Kinerja 1 bulan ${pct(R.ret_1m, 1, true)}, 3 bulan ${pct(R.ret_3m, 1, true)}, dan ${pct(R.ret_all, 1, true)} sepanjang data (${num(R.n_obs, 0)} hari bursa). Skor Prospek ${num(R.s_total, 0)}/100 (${S.text.toLowerCase()}) dengan Skor Risiko ${num(R.s_risk, 0)}/100 (${K.text.toLowerCase()}).`,
  });
  const trendBits = [];
  if (ok(R.sma200)) trendBits.push(`harga ${pct(Math.abs(R.dist_sma200), 1)} ${above(R.dist_sma200)} SMA-200 (${P(R.sma200)})`);
  if (ok(R.golden)) trendBits.push(`SMA-50 ${R.golden ? 'di atas' : 'di bawah'} SMA-200 sejak ${num(R.cross_age, 0)} hari bursa`);
  if (ok(R.sma50_slope)) trendBits.push(`kemiringan SMA-50 dalam 20 hari ${pct(R.sma50_slope, 1, true)}`);
  if (ok(R.adx)) trendBits.push(`ADX ${num(R.adx, 0)} (${R.adx >= 25 ? 'tren kuat' : R.adx >= 20 ? 'tren lemah' : 'tanpa tren jelas'}, ${R.pdi >= R.mdi ? '+DI' : '−DI'} dominan)`);
  paras.push({ h: 'Tren', t: `${trendBits.join('; ')}.`.replace(/^./, (c) => c.toUpperCase()) });
  paras.push({
    h: 'Momentum',
    t: `RSI ${num(R.rsi, 1)} dan stokastik %K ${num(R.stoch_k, 0)}. Histogram MACD ${R.macd_hist >= 0 ? 'positif' : 'negatif'} dan ${R.macd_hist > R.macd_hist_prev ? 'membaik' : 'memburuk'} dibanding hari sebelumnya. Bollinger %B ${num(R.bb_pctb, 2)} dengan lebar pita ${pct(R.bb_width, 1)} dari harga tengah.`,
  });
  const tails = R.jb_p < 0.05 ? `Uji Jarque–Bera menolak normalitas (p ${R.jb_p < 0.001 ? '< 0,001' : `= ${num(R.jb_p, 3)}`}); skewness ${num(R.skew, 2)}, kurtosis berlebih ${num(R.kurt, 2)}.` : 'Distribusi return tidak berbeda signifikan dari normal (Jarque–Bera).';
  paras.push({
    h: 'Risiko',
    t: `Volatilitas tahunan ${pct(R.vol_ann, 1)} (21 hari terakhir ${pct(R.vol_21d, 1)}). Pada keyakinan 95%, kerugian satu hari historis ${pct(R.var95_h, 2)} dan rata-rata kerugian di ekor (CVaR) ${pct(R.cvar95_h, 2)}; versi Cornish–Fisher ${pct(R.var95_cf, 2)}. Drawdown maksimum ${pct(R.mdd, 1)} dan posisi kini ${pct(R.cur_dd, 1)} dari puncak. ${tails}${ok(R.beta) ? ` Beta ${num(R.beta, 2)} terhadap ${a.benchName || 'benchmark'} (korelasi ${num(R.corr_b, 2)}).` : ''}`,
  });
  if (R.g_ok === 1 || R.h_ok === 1) {
    const g = R.g_ok === 1 ? `GARCH(1,1): α ${num(R.g_alpha, 3)}, β ${num(R.g_beta, 3)}, persistensi ${num(R.g_persist, 3)} (half-life ${num(R.g_halflife, 0)} hari). Volatilitas kondisional untuk esok ${pct(R.g_vol_now, 1)} vs jangka panjang ${pct(R.g_lr_vol, 1)} — ${R.g_vol_now > R.g_lr_vol ? 'di atas' : 'di bawah'} norma. ` : '';
    const h = R.h_ok === 1 ? `HMM 2-rezim: peluang rezim tenang ${pct(R.h_bull_prob, 0)}; rezim tenang ber-drift ${pct(R.h_bull_mu, 0, true)}/thn dengan vol ${pct(R.h_bull_vol, 0)}, rezim bergejolak ${pct(R.h_bear_mu, 0, true)}/thn dengan vol ${pct(R.h_bear_vol, 0)}. Durasi rata-rata rezim ${num(R.h_dur_bull, 0)} vs ${num(R.h_dur_bear, 0)} hari.` : '';
    paras.push({ h: 'Rezim & volatilitas', t: g + h });
  }
  const themes = (a.macro || []).map((id) => THEMES.find((t) => t.id === id)).filter(Boolean);
  if (themes.length) paras.push({ h: 'Konteks makro', t: themes.map((t) => `${t.title}.`).join(' '), themes });
  return paras;
}
