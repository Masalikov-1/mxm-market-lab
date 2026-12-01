# MXM Market Lab — Analisis Pasar & Saham

**Laboratorium analisis pasar dan saham** dengan engine **C++20** yang dikompilasi ke **WebAssembly** dan antarmuka bergaya *Elegant Premium*. Berisi ringkasan kondisi pasar kontemporer per **30 November 2026** (berbasis sumber), lalu alat analitik lengkap: teknikal, risiko, GARCH, rezim HMM, Monte Carlo, optimasi portofolio, dan valuasi fundamental — semuanya berjalan di browser, tanpa server.

![Halaman Pasar](docs/tangkapan-pasar.png)

> ⚠️ **Bukan nasihat investasi.** Konten bersifat edukatif. Konteks pasar berlaku per 30 November 2026 dan dapat berubah; verifikasi ke sumber resmi.

---

## Fitur

| Bagian | Isi |
| --- | --- |
| **Pasar** | Hero dengan **kolase kertas Renaisans** yang ber-morph mengikuti lima bagian aplikasi (ilustrasi vektor original, menghormati *reduced motion*); 14 indikator utama (S&P 500, Nasdaq, Dow, IHSG, USD/IDR, Brent, emas, Bitcoin, UST 10 th, Fed Funds, BI-Rate, VIX, PCE, ekonomi RI) dengan sumber; kinerja relatif 2026; 6 tema utama (Fed & inflasi energi, reset valuasi AI & kredit, krisis Hormuz, IHSG & MSCI, rupiah & BI, emas & kripto) lengkap dengan potensi/risiko; target S&P 500 2027 dari 7 bank; peta risiko; kalender katalis. |
| **Analisis** | Grafik candlestick/garis + SMA 20/50/200, Bollinger, volume; panel RSI/MACD/Stokastik/ADX; titik jangkar data bertanda; **Skor Prospek** 0–100 (6 komponen transparan) & Skor Risiko; potensi vs risiko; narasi analitik otomatis berbahasa Indonesia; tabel sinyal teknikal; statistik kinerja; **valuasi** DCF dua tahap, Gordon DDM, Graham Number, reverse DCF, matriks sensitivitas. |
| **Risiko** | Histogram return + kurva normal + VaR/CVaR; drawdown; volatilitas kondisional **GARCH(1,1)** + prakiraan 60 hari + EWMA; rezim **HMM 2-state**; uji tekanan 8 skenario kontemporer (β × guncangan faktor); 16+ metrik risiko. |
| **Simulasi** | **Monte Carlo** 2.000–20.000 jalur: GBM, GARCH(1,1), bootstrap blok stasioner, Merton jump-diffusion; fan chart, peluang sentuh target/batas rugi, VaR horizon. |
| **Portofolio** | Kovarians sampel / **Ledoit–Wolf**; frontier efisien long-only; **varians minimum**, **Sharpe maksimum**, **paritas risiko**, bobot setara; kontribusi risiko; rasio diversifikasi; korelasi; konversi aset IDR → USD. |
| **Impor CSV** | Analisis saham **nyata** dari ekspor Yahoo Finance / Investing.com / Stooq / broker (opsional data fundamental untuk valuasi). Diproses lokal. |

---

## Arsitektur

```
 ┌──────────────────────────── browser ────────────────────────────┐
 │  index.html + css/app.css  (Elegant Premium, MXM)               │
 │  js/app.js ── routing, render 5 bagian, dialog impor/metodologi │
 │  js/charts.js ── pustaka grafik Canvas 2D (tanpa dependensi)    │
 │  js/collage.js ── kolase SVG + mesin morph antar-slide          │
 │  js/narrative.js ── narasi & sinyal berbahasa Indonesia         │
 │  js/market.js ── universe aset, kalender, CSV, penyelarasan     │
 │  js/data.js ── konteks pasar 30 Nov 2026 + titik jangkar+sumber │
 │  js/engine.js ── jembatan JS ⇄ WASM (skema field otomatis)      │
 │              │  Float64Array di linear memory                   │
 │              ▼                                                  │
 │  wasm/mxm_market.wasm  ◄── engine C++20 freestanding (≈110 KB)  │
 └─────────────────────────────────────────────────────────────────┘
```

Engine ditulis **freestanding** (tanpa libc/libc++, tanpa Emscripten): cukup `clang` + `wasm-ld`. Memori dikelola oleh *bump arena* di atas linear memory; JS memanggil `mxm_reset()` per pekerjaan sehingga tidak ada kebocoran maupun fragmentasi. Skema laporan (110 field) dan seri (24 seri) diekspor sebagai string ber-NUL dari X-macro C++, jadi JavaScript tidak perlu menduplikasi urutan field.

```
engine/include/mxm/
  core.hpp         tipe, concepts C++20, Span, arena allocator
  math.hpp         exp/log tanpa libm, CDF normal (Hart/West), invers normal (Acklam+Halley)
  rng.hpp          xoshiro256**, normal polar, Poisson, Gamma (Marsaglia–Tsang)
  algo.hpp         introsort, kuantil, Nelder–Mead, proyeksi simplex, power iteration
  stats.hpp        momen, Jarque–Bera, kovarians/korelasi, autokorelasi, Hurst R/S
  indicators.hpp   SMA, EMA, RSI, MACD, Bollinger, ATR, Stokastik, ADX/DMI, OBV
  models.hpp       GARCH(1,1) MLE, EWMA, HMM Baum–Welch 2-rezim, deteksi lompatan
  analysis.hpp     laporan lengkap + Skor Prospek & Skor Risiko
  simulation.hpp   Monte Carlo 4 model, Brownian bridge berjangkar, model faktor
  portfolio.hpp    Ledoit–Wolf, FISTA min-var/frontier, max-Sharpe, risk parity (CCD)
  valuation.hpp    DCF dua tahap, DDM, Graham, reverse DCF, sensitivitas
engine/src/exports.cpp   antarmuka C ABI (export_name)
```

---

## Build

Kebutuhan: **clang ≥ 15** dengan target `wasm32` dan **wasm-ld** (paket `lld`). Node.js (opsional) untuk uji; Python 3 + NumPy/SciPy (opsional) untuk uji silang.

| Sistem | Pasang toolchain | Build |
| --- | --- | --- |
| Debian / Ubuntu | `sudo apt install clang lld make` | `make` |
| Android **Termux** | `pkg install clang lld make` | `make` atau `./build.sh` |
| macOS | `brew install llvm lld` lalu tambahkan `$(brew --prefix llvm)/bin` dan `$(brew --prefix lld)/bin` ke `PATH` | `make` |
| Windows 10/11 | `winget install LLVM.LLVM` | `powershell -ExecutionPolicy Bypass -File .\build.ps1` |

Hasil: `web/wasm/mxm_market.wasm`. **File WASM hasil build sudah disertakan**, jadi aplikasi bisa langsung dijalankan tanpa build.

```bash
make            # build WASM
make test       # 332 uji engine di Node.js
make verify     # uji silang terhadap NumPy/SciPy (85 pemeriksaan)
make serve      # http://localhost:8080
```

> Bila clang Anda tidak menemukan `wasm-ld` otomatis, Makefile mencari `wasm-ld`, `wasm-ld-18`, `wasm-ld-19`; atau set manual: `make WASM_LD=/path/ke/wasm-ld`.

### Menjalankan lokal

Browser memblokir pemuatan WASM dari `file://`, jadi gunakan server HTTP apa pun:

```bash
cd web && python3 -m http.server 8080
# buka http://localhost:8080
```

---

## Deploy ke GitHub Pages

**Cara 1 — GitHub Actions (disarankan; build + uji otomatis):**

1. Buat repo kosong `mxm-market-lab` di akun **Masalikov-1** (public, tanpa README), lalu push. Folder ini sudah berupa repo git dengan remote `origin` terpasang:
   ```bash
   git push -u origin main
   ```
   (Bila memulai dari salinan tanpa `.git`: `git init -b main && git add . && git commit -m "MXM Market Lab" && git remote add origin https://github.com/Masalikov-1/mxm-market-lab.git && git push -u origin main`.)
2. Di GitHub: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Workflow `.github/workflows/deploy.yml` akan memasang clang+lld, mem-build WASM, menjalankan uji engine dan uji silang NumPy/SciPy, lalu menerbitkan folder `web/`.
4. Situs tersedia di `https://masalikov-1.github.io/mxm-market-lab/` (tab **Actions** menampilkan progres).

**Cara 2 — tanpa Actions (folder `web/` saja):** karena WASM sudah ter-build, Anda bisa menerbitkan isi `web/` ke cabang `gh-pages`:
```bash
git subtree push --prefix web origin gh-pages
```
lalu pilih **Settings → Pages → Source: Deploy from a branch → gh-pages / (root)**.

Semua path di aplikasi relatif, jadi berjalan di subpath `/<repo>/` tanpa konfigurasi tambahan. `web/.nojekyll` mencegah pemrosesan Jekyll.

---

## Data & metodologi

### Konteks pasar (per 30 November 2026)
Angka KPI, tema, target bank, dan kalender ada di `web/js/data.js`, masing-masing dengan **sumber** (CNBC, BLS, Bank Indonesia, BPS, EIA, UN News, Kitco, World Gold Council, Kontan, Bisnis.com, dsb.). Peta risiko adalah **penilaian editorial** berbasis riset tersebut, bukan keluaran model.

### Seri harga berjangkar
S&P 500, IHSG, emas, Brent, Bitcoin, dan USD/IDR dibangun dengan **Brownian bridge heteroskedastik** (inovasi GARCH-like + faktor risiko global bersama) yang dipaksa melewati **titik jangkar bersumber**. Setiap jangkar berstatus:

- **Terverifikasi** — dikutip langsung dari sumber,
- **Turunan** — dihitung dari angka terverifikasi (mis. level akhir bulan S&P 500 dari return bulanan),
- **Estimasi** — perkiraan (mis. beberapa titik Brent agar rata-rata 2026 ≈ US$96 sesuai Macrotrends), ditandai oranye putus-putus di grafik.

Jalur harian *di antara* jangkar adalah sintetis; daftar lengkap jangkar + tautan sumber ada di dialog **Metodologi** aplikasi.

### Arketipe sintetis
Dua belas "saham" (bank swasta, bank BUMN, batubara, konsumer, telko, properti, teknologi IDX, tambang emas, AI/semikonduktor, hyperscaler, utilitas AS, migas AS) **bukan emiten nyata**. Return = α + β·return faktor nyata (IHSG / S&P 500 / Brent / emas) + idiosinkratik GARCH + lompatan Poisson. Gunakan untuk belajar; untuk saham sungguhan, **impor CSV**.

### Skor Prospek (0–100)
`25% Tren + 20% Momentum + 20% Kualitas + 15% Ketahanan + 10% Rezim volatilitas + 10% Rezim HMM`, tiap komponen dipetakan halus `50 + 50·tanh(x/skala)`. Skor Risiko memadukan volatilitas, CVaR, MDD, kurtosis, dan rasio volatilitas GARCH. Rumus lengkap: `engine/include/mxm/analysis.hpp`.

### Memperbarui data
Edit `web/js/data.js`: ubah `AS_OF`, angka `KPIS`, `THEMES`, `TARGETS`, `CALENDAR`, dan tambahkan titik baru di `anchors` tiap seri (format `[tanggal, nilai, status, idSumber]`). Tidak perlu build ulang WASM.

---

## Format CSV impor

```csv
Date,Open,High,Low,Close,Adj Close,Volume
2025-12-01,9450,9520,9400,9500,9500,12345600
```
- Wajib: `Date` dan `Close` (atau `Adj Close`, dipakai bila ada dan OHLC disesuaikan).
- Pemisah `,` `;` atau tab; `;` diasumsikan memakai koma desimal (format Indonesia).
- Tanggal `YYYY-MM-DD`, `DD/MM/YYYY`, atau `MM/DD/YYYY` (dideteksi otomatis).
- Minimal 60 hari; ≥ 252 hari disarankan agar SMA-200 & statistik 52 minggu bermakna.
- Contoh: `web/data/contoh_arketipe_bank.csv`.

---

## API engine (ringkas)

| Ekspor WASM | Fungsi |
| --- | --- |
| `mxm_analyze(o,h,l,c,v,n,bench,rf,ppy,report,series)` | Laporan 110 field + 24 seri indikator/model |
| `mxm_montecarlo(model,S0,μ,σ,ω,α,β,var0,hist,…,bands,mean,samples,hist,stats)` | Simulasi 4 model + statistik |
| `mxm_portfolio(R,k,T,rf,ppy,shrink,nr,nf,seed,out)` | Kovarians, 4 portofolio, frontier, awan acak |
| `mxm_valuation(price,eps,bvps,dps,g1,years,gT,r,conv,bond,out,sens,…)` | DCF, DDM, Graham, reverse DCF, sensitivitas |
| `mxm_garch_forecast`, `mxm_histogram`, `mxm_beta` | Utilitas risiko |
| `mxm_bridge`, `mxm_ohlcv`, `mxm_factor` | Generator seri berjangkar & arketipe |
| `mxm_report_schema`, `mxm_series_schema`, `mxm_valuation_schema` | Nama field (string ber-NUL) |
| `mxm_reset`, `mxm_alloc`, `mxm_heap_used`, `mxm_version` | Memori & versi |

Contoh pemakaian dari JavaScript (browser atau Node):

```js
import { Engine } from './js/engine.js';
const E = await Engine.load('wasm/mxm_market.wasm');
const { report, series } = E.analyze({ o, h, l, c, v }, benchmarkClose, 0.06);
console.log(report.s_total, report.var95_h, report.g_vol_now, series.rsi);
```

---

## Pengujian

- `tests/engine.test.mjs` — 332 pemeriksaan: presisi exp/log/CDF/invers normal, ketepatan titik jangkar, kewarasan analisis 18 aset, estimasi volatilitas GBM, beta=1 terhadap diri sendiri, median & mean Monte Carlo, sifat portofolio (jumlah bobot, long-only, MinVar terendah, MaxSharpe tertinggi, risk parity setara), valuasi vs perhitungan manual, round-trip CSV.
- `tools/verify_numerics.py` — uji silang independen terhadap **NumPy/SciPy**: SMA, EMA, RSI, MACD, Bollinger, ATR, ADX, volatilitas, Sharpe, Sortino, skewness, kurtosis, Jarque–Bera, VaR/CVaR, drawdown, beta, korelasi, log-likelihood & optimalitas MLE GARCH, serta varians minimum & Sharpe maksimum vs SLSQP.

---

## Batasan

- Jalur harian antarjangkar tidak mencerminkan pergerakan aktual hari demi hari; statistik 52 minggu & korelasi seri berjangkar ikut dipengaruhi jalur sintetis.
- Model statistik mengasumsikan masa lalu informatif bagi masa depan.
- Uji tekanan memakai pendekatan linear satu faktor.
- Optimasi mean-variance sangat peka terhadap estimasi return.
- Fonta (Cormorant Garamond, Inter) dimuat dari Google Fonts; tanpa internet, fonta sistem dipakai.

## Lisensi

MIT — lihat `LICENSE`. Merek dan logo MXM milik pemiliknya.
