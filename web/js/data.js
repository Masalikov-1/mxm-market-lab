// MXM Market Lab — data konteks pasar kontemporer (per 30 November 2026).
// Semua angka bersumber dari publikasi yang tercantum di SOURCES. Setiap titik
// jangkar seri harga diberi status: 'v' terverifikasi, 'd' diturunkan dari angka
// terverifikasi (mis. return bulanan), 'e' estimasi (ditandai jelas di UI).

export const AS_OF = '2026-11-30';
export const AS_OF_LABEL = '30 November 2026';

export const SOURCES = {
  cnbc_close: { t: 'Stock market news for Nov. 30, 2026', p: 'CNBC', u: 'https://www.cnbc.com/2026/11/29/stock-market-today-live-updates.html' },
  investrade: { t: 'Market Review: November 30, 2026', p: 'Investrade', u: 'https://investrade.com/market-review-november-30-2026/' },
  smw_digest: { t: 'Market Digest — Monday, November 30, 2026', p: 'StockMarketWatch', u: 'https://stockmarketwatch.com/digest/2026-11-30' },
  sa_nov: { t: "A Year's Worth Of S&P 500 Drama In November", p: 'Seeking Alpha', u: 'https://seekingalpha.com/article/4973207-a-years-worth-of-s-and-p-500-drama-in-november-eyeing-new-december-trends' },
  tni_monthly: { t: 'S&P 500 Monthly Returns', p: 'Trading N Investment', u: 'https://tradingninvestment.com/sp-500-monthly-returns/' },
  spdji_nov25: { t: 'Market Attributes: U.S. Equities, November 2025', p: 'S&P Dow Jones Indices', u: 'https://www.spglobal.com/spdji/en/documents/commentary/market-attributes-us-equities-202511.pdf' },
  benzinga_low: { t: 'Why JPMorgan, Goldman Sachs, and BofA Are Bullish for 2027', p: 'Benzinga', u: 'https://www.benzinga.com/markets/equities/26/11/63690594/why-jpmorgan-goldman-sachs-and-bank-of-america-are-bullish-on-the-sp-500-for-2027' },
  yahoo_fedhike: { t: 'Fed raises interest rates by a quarter point, first hike in 3 years', p: 'Yahoo Finance', u: 'https://finance.yahoo.com/economy/policy/article/fed-raises-interest-rates-by-a-quarter-point-in-unanimous-decision-marking-first-hike-in-3-years-171212149.html' },
  rateprob: { t: 'Fed Rate Odds: FOMC Meeting Probabilities', p: 'RateProbability', u: 'https://rateprobability.com/fed' },
  forbes_fed: { t: 'Fed Rate Hike Expected December 9 As Inflation Stays High', p: 'Forbes', u: 'https://www.forbes.com/sites/simonmoore/2026/11/30/fed-rate-hike-on-december-9-firmly-expected/' },
  chartinglens: { t: 'Fed Rate Hikes in December 2026: Why', p: 'ChartingLens', u: 'https://chartinglens.com/blog/fed-rate-hike-december-2026' },
  investing_fed: { t: 'Fed Rate Hike December 2026: What It Means for Stocks', p: 'Investing.com', u: 'https://www.investing.com/analysis/fed-rate-hike-december-2026-what-it-means-for-stocks-ai-and-bitcoin-into-2027-200692511' },
  bls_oct: { t: 'The Employment Situation — October 2026', p: 'U.S. BLS', u: 'https://www.bls.gov/news.release/empsit.nr0.htm' },
  cnbc_ust: { t: 'Treasury yields mixed on final November trading day', p: 'CNBC', u: 'https://www.cnbc.com/amp/2026/11/30/us-treasurys-bonds-yields.html' },
  fin_cal: { t: 'FOMC Rate Decision — 9 December 2026', p: 'FinanceCalendar', u: 'https://www.financecalendar.com/event/fomc-rate-decision-december-2026/' },
  rallies_dec: { t: 'Stocks end rough November on a positive note', p: 'Rallies.ai', u: 'https://rallies.ai/news/stocks-end-rough-november-on-a-positive-note-2a1368fab1895e4a' },
  macrotrends_brent: { t: 'Brent Crude Oil Prices (1987–2026)', p: 'Macrotrends', u: 'https://www.macrotrends.net/2480/brent-crude-oil-prices-10-year-daily-chart' },
  fred_brent: { t: 'Crude Oil Prices: Brent – Europe (DCOILBRENTEU)', p: 'FRED, St. Louis Fed', u: 'https://fred.stlouisfed.org/series/DCOILBRENTEU' },
  investing_brent: { t: 'Brent Oil Futures Historical Data', p: 'Investing.com', u: 'https://www.investing.com/commodities/brent-oil-historical-data' },
  youhodler: { t: 'Bitcoin Price Prediction for November 2026 (harga acuan 27 Nov)', p: 'YouHodler', u: 'https://www.youhodler.com/blog/bitcoin-price-prediction-2026-2030' },
  yahoo_bz: { t: 'Brent Crude Oil (BZ=F) Historical Prices', p: 'Yahoo Finance', u: 'https://finance.yahoo.com/quote/BZ=F/history/' },
  globaloil: { t: 'Brent Crude Oil Price Today', p: 'GlobalOilShock', u: 'https://globaloilshock.com/en/glossary/brent/' },
  eia_steo: { t: 'Short-Term Energy Outlook: Global oil markets', p: 'U.S. EIA', u: 'https://www.eia.gov/outlooks/steo/report/global_oil.php' },
  un_hormuz: { t: 'Fragile Gulf calm tested as threats to Hormuz shipping mount', p: 'UN News', u: 'https://news.un.org/en/story/2026/11/1168804' },
  aj_hormuz: { t: "'No war, no peace': Can Iran break the deadlock with the US?", p: 'Al Jazeera', u: 'https://www.aljazeera.com/news/2026/11/12/no-war-no-peace-can-iran-break-the-deadlock-with-the-us' },
  kitco: { t: 'Gold Price Today', p: 'Kitco', u: 'https://www.kitco.com/charts/gold' },
  fortune_gold: { t: 'Current price of gold: November 30, 2026', p: 'Fortune', u: 'https://fortune.com/article/current-price-of-gold-11-30-2026/' },
  rio_gold: { t: 'Gold Rises 0.59% to US$3,676 as Silver Gains', p: 'Rio Times', u: 'https://www.riotimesonline.com/gold-silver-precious-metals-monday-november-30-2026' },
  wgc_dec25: { t: 'Gold Market Commentary: December 2025', p: 'World Gold Council', u: 'https://www.gold.org/goldhub/research/gold-market-commentary-december-2025' },
  bitfinex: { t: "Bitcoin's Weak November Leaves December Exposed", p: 'Bitfinex', u: 'https://blog.bitfinex.com/bitfinex-alpha/bitcoins-weak-november-leaves-december-exposed/' },
  eurasia_btc: { t: 'Bitcoin Ends Its Worst Month Since 2022 Below $60,000', p: 'Eurasia Business News', u: 'https://eurasiabusinessnews.com/2026/11/30/crypto-market-today-november-30-2026-bitcoin-ends-its-worst-month-since-2022-below-60000/' },
  piq_btc: { t: 'Bitcoin heads for worst month since June 2022', p: 'PiQ Markets', u: 'https://piqmarkets.com/story/bitcoin-heads-for-worst-month-since-june-2022-down-25-in-november' },
  cb_btc: { t: 'Bitcoin heads for first consecutive annual losses', p: 'Crypto Briefing', u: 'https://cryptobriefing.com/bitcoin-first-consecutive-annual-losses/' },
  oanda_btc: { t: 'Crypto market analysis: one year of Trump', p: 'OANDA', u: 'https://www.oanda.com/au-en/skills-and-insights/education/trading-asset-classes/cryptos/crypto-market-analysis-one-year-trump/' },
  rri_ihsg: { t: 'IHSG Naik 1,05 Persen ke Level 5.394', p: 'RRI', u: 'https://rri.co.id/keuangan/2941781/ihsg-naik-105-persen-ke-level-5394-pada-penutupan-perdagangan-akhir-november-2026' },
  infobank_25: { t: 'IHSG Ditutup Menguat ke 8.646 pada Akhir 2025', p: 'Infobank', u: 'https://infobanknews.com/ihsg-ditutup-menguat-ke-posisi-8-646-pada-akhir-perdagangan-2025/' },
  idx_ath: { t: 'Tutup Perdagangan 2025, IHSG Menguat ke 8.646', p: 'IDX Channel', u: 'https://www.idxchannel.com/market-news/tutup-perdagangan-di-2025-ihsg-menguat-ke-level-8646/all' },
  it_q1: { t: 'IHSG Anjlok 18,49%, Terburuk di Dunia di Kuartal I-2026', p: 'Investortrust', u: 'https://investortrust.id/market/98613/ihsg-anjlok-18-49-dan-terburuk-di-dunia-di-kuartal-i-2026-hingga-asing-kabur-rp32-85-triliun' },
  waspada_may: { t: 'IHSG Terpuruk Hampir 30 Persen Sepanjang 2026', p: 'Waspada', u: 'https://www.waspada.id/berita/ihsg-terpuruk-hampir-30-persen-sepanjang-2026-asing-catat-net-sell-rp53-9-t' },
  warta_oct: { t: 'IHSG Anjlok 16,7% Sepanjang Oktober 2026', p: 'Warta Ekonomi', u: 'https://wartaekonomi.co.id/read645902/ihsg-anjlok-167-sepanjang-oktober-2026-ini-penyebabnya' },
  it_msci: { t: 'Wacana MSCI Rontokkan IHSG, Net Sell Asing Rekor', p: 'Investortrust', u: 'https://investortrust.id/market/119594/wacana-msci-rontokkan-ihsg-hingga-12-net-sell-asing-pecahkan-rekor-sepanjang-sejarah' },
  republika_nov: { t: 'IHSG Anjlok, Isu MSCI Bayangi Pasar Saham', p: 'Republika', u: 'https://ekonomi.republika.co.id/berita/tnyjr6423/ihsg-anjlok-isu-msci-dan-kasus-penyadapan-bayangi-pasar-saham' },
  mk_msci: { t: 'MSCI Pertahankan Proposal Standalone Market Indonesia', p: 'Media Kompeten', u: 'https://www.mediakompeten.co.id/msci-proposal-standalone-market-indonesia' },
  ajaib_msci: { t: 'Saham Keluar MSCI November 2026 dan Arti Standalone Market', p: 'Ajaib', u: 'https://ajaib.co.id/belajar/saham/saham-keluar-msci-november-2026-dan-arti-standalone-market' },
  bisnis_msci: { t: 'MSCI Tegaskan Proposal Standalone Market Indonesia Masih Berlaku', p: 'Bisnis.com', u: 'https://market.bisnis.com/read/20261124/7/2023949/msci-tegaskan-proposal-standalone-market-indonesia-masih-berlaku' },
  bi_tkm: { t: 'Tinjauan Kebijakan Moneter November 2026', p: 'Bank Indonesia', u: 'https://www.bi.go.id/id/publikasi/laporan/Pages/TKM-November-2026.aspx' },
  kontan_idr: { t: 'Kurs Rupiah ke Posisi Terburuk Sepanjang Masa, Rp 18.268', p: 'Kontan', u: 'https://pusatdata.kontan.co.id/news/kurs-rupiah-melemah-ke-posisi-terburuk-sepanjang-masa-ditutup-rp-18268-hari-ini' },
  kontan_idr_apr: { t: 'Rupiah Anjlok ke Rekor Terlemah (30 April 2026)', p: 'Kontan', u: 'https://insight.kontan.co.id/news/rupiah-anjlok-ke-rekor-terlemah-waspada-pelemahan-lebih-dalam' },
  bisnis_idr_may: { t: 'Dolar Perkasa dan Rupiah Melemah (12 Mei 2026)', p: 'Bisnis.com', u: 'https://ekonomi.bisnis.com/read/20260513/9/1973370/dolar-perkasa-dan-rupiah-melemah-ini-penyebab-dan-dampaknya' },
  katadata_idr_may: { t: 'Rupiah Makin Loyo, Dolar AS Sempat Tembus Rp 17.800', p: 'Katadata', u: 'https://katadata.co.id/finansial/makro/6a151b8187f0d/rupiah-makin-loyo-dolar-as-sempat-tembus-rp-17800' },
  kabar_idr: { t: 'Rupiah Melemah ke 18.145, Dekati All Time Low', p: 'KabarBursa', u: 'https://www.kabarbursa.com/makro/rupiah-melemah-ke-18145-kembali-dekati-all-time-low' },
  headtopics_idr: { t: 'IHSG Tunjukkan Pola Pembalikan Arah (memuat kurs 30 Nov)', p: 'Headtopics', u: 'https://id.headtopics.com/news/ihsg-tunjukkan-pola-pembalikan-arah-menuju-level-5-700-90330664' },
  bps_gdp: { t: 'BPS: Pertumbuhan Ekonomi Kuartal III 2026 Capai 5,47 Persen', p: 'Fortune Indonesia', u: 'https://www.fortuneidn.com/news/pertumbuhan-ekonomi-kuartal-iii-2026-sebesar-5-47-persen-00-6cmtl-6jqkxz' },
  bps_inf: { t: 'Inflasi Oktober 2026 Melandai ke 0,22% (3,23% yoy)', p: 'Bisnis.com', u: 'https://ekonomi.bisnis.com/read/20261102/9/2017534/breaking-inflasi-oktober-2026-melandai-ke-022' },
  pmi_id: { t: 'Inflasi 3,23% dan PMI Manufaktur 54,0', p: 'KabarBursa', u: 'https://www.kabarbursa.com/makro/airlangga-sebut-inflasi-indonesia-capai-323-persen-harga-pangan-jadi-sorotan.md' },
  kontan_trade: { t: 'Inflasi Oktober 2026 & Neraca Dagang', p: 'Kontan', u: 'https://pusatdata.kontan.co.id/infografik/285/Inflasi-Oktober-2026-Mencapai-323-Secara-Tahunan' },
  cnbcid_ihsg: { t: 'IHSG Ditutup Menguat 1,05% ke 5.394', p: 'CNBC Indonesia', u: 'https://www.cnbcindonesia.com/market/20261130160447-17-789797/ihsg-ditutup-mengguat-105-ke-level-5394' },
  cnbc_jpm: { t: 'JPMorgan S&P 500 forecast: 8,200 by end of 2027', p: 'CNBC', u: 'https://www.cnbc.com/2026/11/25/jpmorgan-sp-500-8200-2027-ai.html' },
  ceo_targets: { t: "Wall Street's 2027 S&P 500 targets", p: 'CEO Economy', u: 'https://ceoeconomy.com/article/wall-street-2027-sp500-targets-goldman-jpmorgan-bofa-ubs' },
  indmoney: { t: 'S&P 500 Forecast 2027: JPMorgan vs Goldman Sachs', p: 'INDmoney', u: 'https://www.indmoney.com/blog/us-stocks/sp-500-forecast-2027' },
  cnbc_gs: { t: 'Goldman Sachs revealed its outlook for 2027', p: 'CNBC', u: 'https://www.cnbc.com/2026/11/17/goldman-sachs-revealed-its-outlook-for-2027-heres-how-much-it-sees-the-sp-500-gaining.html' },
  ts_gs: { t: 'Goldman Sachs reset S&P 500 price target for 2027', p: 'TheStreet', u: 'https://www.thestreet.com/investing/stocks/goldman-sachs-reset-sp-500-price-target-for-2027' },
  cnbc_nvda: { t: "Nvidia's 7-week losing streak is longest since 2008", p: 'CNBC', u: 'https://www.cnbc.com/2026/11/20/nvidias-7-week-losing-streak-is-longest-since-2008-financial-crisis.html' },
  admiral_nvda: { t: 'Why Is Nvidia Stock Down? NVDA Falls for a Seventh Week', p: 'Admiral Markets', u: 'https://admiralmarkets.com/analytics/traders-blog/why-is-nvidia-stock-down-november-2026' },
  yahoo_aicds: { t: "Jensen Huang's second coming offers little relief to AI credits", p: 'Yahoo Finance / Reuters', u: 'https://finance.yahoo.com/markets/stocks/articles/ai-credit-default-swap-spreads-050255426.html' },
  moodys_capex: { t: "Moody's sees the $1 trillion AI buildout pushing risk onto lenders", p: 'Startup Fortune', u: 'https://startupfortune.com/moodys-sees-the-1-trillion-ai-buildout-pushing-more-risk-onto-lenders/' },
  ms_aibonds: { t: 'Morgan Stanley favors hyperscaler bonds amid AI debt worries', p: 'CNBC', u: 'https://www.cnbc.com/2026/11/11/morgan-stanley-ai-bonds-hyperscalers-credit.html' },
};

// --------------------------------------------------------------- KPI pasar
// spark: id seri di universe untuk sparkline; tone: arah warna delta.
export const KPIS = [
  { label: 'S&P 500', value: 7344.73, dec: 2, delta: -0.031, deltaLabel: 'November', note: 'YTD ≈ +7,2% · 3 bulan turun beruntun', spark: 'SPX', src: ['cnbc_close', 'investrade'] },
  { label: 'Nasdaq Composite', value: 24479.21, dec: 2, delta: -0.038, deltaLabel: 'November', note: 'Koreksi dipimpin saham AI', src: ['cnbc_close'] },
  { label: 'Dow Jones', value: 50823.73, dec: 2, delta: -0.018, deltaLabel: 'November', note: 'Sektor non-teknologi lebih tahan', src: ['cnbc_close'] },
  { label: 'IHSG', value: 5394.29, dec: 2, delta: 0.0667, deltaLabel: 'November', note: 'YTD −37,6% dari 8.646,94', spark: 'IHSG', src: ['rri_ihsg', 'warta_oct', 'infobank_25'] },
  { label: 'USD/IDR', value: 18385, dec: 0, delta: null, deltaLabel: '', note: 'Rekor terlemah; ±9% YTD (estimasi 30 Nov)', spark: 'USDIDR', est: true, src: ['kontan_idr', 'headtopics_idr'] },
  { label: 'Brent (US$/bbl)', value: 92.26, dec: 2, delta: -0.119, deltaLabel: 'sejak 2 Nov', note: 'Rata-rata 2026 ≈ $96; puncak $138 (7 Apr)', spark: 'BRENT', src: ['yahoo_bz', 'globaloil', 'macrotrends_brent'] },
  { label: 'Emas (US$/oz)', value: 3653.2, dec: 0, delta: -0.346, deltaLabel: 'dari ATH', note: 'ATH $5.589 (28 Jan 2026)', spark: 'XAU', src: ['smw_digest', 'kitco'] },
  { label: 'Bitcoin (US$)', value: 59269, dec: 0, delta: -0.236, deltaLabel: 'November', note: 'Bulan terburuk sejak Juni 2022', spark: 'BTC', src: ['eurasia_btc', 'bitfinex'] },
  { label: 'UST 10 tahun', value: 4.928, dec: 2, unit: '%', delta: null, note: '2 thn 4,73% · 30 thn 5,31%', src: ['cnbc_ust'] },
  { label: 'Fed Funds', valueText: '3,75–4,00%', delta: null, note: 'Kenaikan 25 bp 9 Des hampir pasti diperhitungkan', src: ['yahoo_fedhike', 'rateprob'] },
  { label: 'BI-Rate', value: 6.0, dec: 2, unit: '%', delta: null, note: '+25 bp pada RDG 17–18 Nov 2026', src: ['bi_tkm'] },
  { label: 'VIX', value: 21.96, dec: 2, delta: null, note: 'Volatilitas tersirat di atas rerata panjang', src: ['smw_digest'] },
  { label: 'Inflasi PCE AS', value: 3.8, dec: 1, unit: '%', delta: null, note: 'Inti 3,3% (Okt) — tertinggi sejak Nov 2023', src: ['forbes_fed', 'chartinglens'] },
  { label: 'Ekonomi RI', valueText: '5,47%', delta: null, note: 'PDB Q3 yoy · inflasi Okt 3,23% · PMI 54,0', src: ['bps_gdp', 'bps_inf', 'pmi_id'] },
];

// ------------------------------------------------------------- Tema utama
export const THEMES = [
  {
    id: 'fed', tag: 'Kebijakan moneter', level: 'tinggi',
    title: 'Inflasi energi memaksa Fed kembali menaikkan suku bunga',
    body: 'Setelah tiga kali pemangkasan di 2025, The Fed menaikkan bunga 25 bp ke 3,75–4,00% pada 16 September 2026 — kenaikan pertama sejak Juli 2023. Inflasi PCE Oktober 3,8% dengan inti 3,3%, sehingga pasar berjangka memperhitungkan kenaikan berikutnya pada 9 Desember hampir penuh. Imbal hasil 10 tahun bertahan di sekitar 4,9% dan 30 tahun di atas 5,3%.',
    pros: ['Pasar tenaga kerja masih kuat: +165 ribu pekerjaan, pengangguran 4,1% (Okt).', 'Bila harga minyak terus surut, siklus kenaikan bisa pendek.'],
    cons: ['Kenaikan lanjutan di 2027 menekan valuasi dan memperkuat dolar.', 'Arus keluar dari pasar berkembang ikut menekan rupiah dan IHSG.'],
    src: ['yahoo_fedhike', 'forbes_fed', 'chartinglens', 'bls_oct', 'cnbc_ust', 'rateprob'],
  },
  {
    id: 'ai', tag: 'Teknologi & kredit', level: 'tinggi',
    title: 'Reset valuasi AI dan tekanan di pasar kredit',
    body: 'Nasdaq turun 3,8% di November. Nvidia sempat anjlok sekitar 46% dari puncak Oktober di tengah kekisruhan kepemimpinan dan laporan pemeriksaan akuntansi oleh SEC, sebelum melonjak 31,5% saat Jensen Huang dikembalikan sebagai CEO pada 23 November. Spread CDS sejumlah perusahaan infrastruktur AI mencapai rekor, sementara belanja modal hyperscaler diperkirakan melampaui US$1 triliun di 2027.',
    pros: ['Valuasi S&P 500 sudah turun jauh dari >23× laba ke depan — titik masuk menurut Goldman.', 'Laba S&P 500 tumbuh ~30–36% di 2026; perlambatan, bukan kontraksi, di 2027.'],
    cons: ['Belanja modal berbasis utang dan arus kas bebas negatif di beberapa hyperscaler.', 'Kekhawatiran pembiayaan sirkular & regulasi data center pasca pemilu sela AS.'],
    src: ['cnbc_nvda', 'admiral_nvda', 'yahoo_aicds', 'moodys_capex', 'ms_aibonds', 'ts_gs', 'cnbc_gs'],
  },
  {
    id: 'oil', tag: 'Geopolitik & energi', level: 'tinggi',
    title: 'Krisis Selat Hormuz menahan harga minyak tetap tinggi',
    body: 'Perang yang dimulai 28 Februari 2026 membuat Iran hampir menutup Selat Hormuz; lalu lintas kapal masih sekitar 65% di bawah kondisi sebelum konflik dan gencatan senjata Juni berakhir Agustus tanpa kesepakatan. Brent sempat menyentuh $138 (7 Apr), lalu turun ke ~$92 pada 30 November, namun masih ~40% di atas setahun lalu.',
    pros: ['Arus kas emiten energi & eksportir komoditas tetap kuat.', 'Pipa East-West Saudi dan transfer antar-kapal menambah pasokan.'],
    cons: ['Eskalasi baru (ranjau, serangan tanker) bisa memicu lonjakan harga dan inflasi.', 'EIA masih memperkirakan Brent rata-rata ~$100 pada Nov–Des.'],
    src: ['un_hormuz', 'aj_hormuz', 'macrotrends_brent', 'eia_steo', 'yahoo_bz'],
  },
  {
    id: 'msci', tag: 'Indonesia', level: 'sangat tinggi',
    title: 'IHSG di bawah bayang reklasifikasi MSCI',
    body: 'IHSG turun 18,49% di kuartal I (terburuk dunia) dan 16,7% di Oktober setelah MSCI mengusulkan pemindahan Indonesia dari Emerging Market ke Standalone Market (15 Okt), dengan sorotan pada transparansi kepemilikan dan dugaan perdagangan terkoordinasi. Konsultasi berlangsung hingga 30 April 2027; keputusan final paling lambat 30 Juni 2027. IHSG ditutup 5.394,29 pada 30 November — sekitar −37,6% sejak awal tahun.',
    pros: ['Rebound +6,7% di November dari level 5.057 di akhir Oktober.', 'MSCI menyebut konsultasi dapat mengidentifikasi langkah reformasi untuk membatalkan usulan.'],
    cons: ['Reklasifikasi memicu arus keluar dana pasif; jual bersih asing telah memecah rekor.', 'Likuiditas dan persepsi tata kelola menjadi diskon struktural.'],
    src: ['it_q1', 'warta_oct', 'it_msci', 'bisnis_msci', 'ajaib_msci', 'rri_ihsg'],
  },
  {
    id: 'idr', tag: 'Indonesia', level: 'tinggi',
    title: 'Rupiah rekor terlemah, BI menaikkan BI-Rate ke 6,00%',
    body: 'Rupiah ditutup di Rp18.268/US$ pada 16 November — terlemah sepanjang sejarah, sekitar 9% lebih lemah sejak awal tahun. BI menaikkan BI-Rate 25 bp ke 6,00% (18 Nov) untuk menstabilkan nilai tukar. Di sisi riil, ekonomi tumbuh 5,47% di Q3, inflasi 3,23% masih dalam sasaran, dan PMI manufaktur 54,0.',
    pros: ['Pertumbuhan riil dan aktivitas manufaktur masih solid.', 'Eksportir berbasis dolar memperoleh keuntungan kurs.'],
    cons: ['Inflasi impor & beban utang valas korporasi meningkat.', 'Surplus dagang Jan–Sep menyusut ke US$10,6 miliar dari US$33,5 miliar.'],
    src: ['kontan_idr', 'bi_tkm', 'bps_gdp', 'bps_inf', 'pmi_id', 'kontan_trade'],
  },
  {
    id: 'hedge', tag: 'Emas & kripto', level: 'sedang',
    title: 'Aset "lindung nilai" ikut terlikuidasi',
    body: 'Emas turun sekitar 35% dari rekor $5.589 (28 Jan) ke ~$3.650, tertekan imbal hasil riil tinggi dan ekspektasi kenaikan bunga. Bitcoin turun 23,6% di November ke $59.269 — bulan terburuk sejak Juni 2022 — dengan arus keluar ETF spot AS rekor sekitar US$5,8 miliar dan delapan pekan turun beruntun.',
    pros: ['Kondisi jenuh jual dan sentimen ekstrem sering mendahului pantulan.', 'Permintaan fisik mulai muncul di harga lebih rendah (perak memimpin pantulan).'],
    cons: ['Kenaikan bunga riil menaikkan biaya peluang aset tanpa imbal hasil.', 'Deleveraging kripto bisa berlanjut bila arus keluar ETF tidak berhenti.'],
    src: ['kitco', 'fortune_gold', 'rio_gold', 'eurasia_btc', 'piq_btc', 'bitfinex'],
  },
];

// ---------------------------------------------------- Target S&P 500 2027
export const TARGETS = {
  current: 7344.73,
  items: [
    { who: 'Bank of America', v: 7800, note: 'bear 6.600 · bull 8.500', src: 'ceo_targets' },
    { who: 'JPMorgan', v: 8200, note: '"supercycle AI masih utuh"', src: 'cnbc_jpm' },
    { who: 'UBS Global Wealth Mgmt', v: 8200, src: 'ceo_targets' },
    { who: 'Goldman Sachs', v: 8700, note: 'laba 2027 melambat', src: 'cnbc_gs' },
    { who: 'Morgan Stanley', v: 8700, src: 'ceo_targets' },
    { who: 'UBS (riset)', v: 8900, src: 'ceo_targets' },
    { who: 'Deutsche Bank', v: 9000, src: 'indmoney' },
  ],
};

// ------------------------------------------- Peta risiko (penilaian editorial)
// p: 0 rendah · 1 sedang · 2 tinggi ; i: 0 sedang · 1 tinggi · 2 sangat tinggi
export const RISKS = [
  { name: 'Fed terus menaikkan bunga di 2027', p: 2, i: 1 },
  { name: 'Eskalasi Hormuz, Brent > $120', p: 1, i: 2 },
  { name: 'Indonesia jadi Standalone (MSCI)', p: 1, i: 2 },
  { name: 'Stres kredit infrastruktur AI', p: 1, i: 1 },
  { name: 'Rupiah menembus Rp19.000', p: 1, i: 1 },
  { name: 'Imbal hasil 30 thn AS > 5,5%', p: 1, i: 1 },
  { name: 'Deleveraging kripto berlanjut', p: 2, i: 0 },
  { name: 'Resesi AS di 2027', p: 0, i: 2 },
];

export const CALENDAR = [
  { date: '2026-12-01', label: 'BPS merilis inflasi November (11.00 WIB)', src: 'cnbcid_ihsg' },
  { date: '2026-12-04', label: 'Laporan tenaga kerja AS bulan November', src: 'rallies_dec' },
  { date: '2026-12-09', label: 'Keputusan FOMC + proyeksi ekonomi & dot plot', src: 'fin_cal' },
  { date: '2027-04-30', label: 'Batas akhir konsultasi MSCI soal status Indonesia', src: 'ajaib_msci' },
  { date: '2027-06-30', label: 'Keputusan final MSCI (paling lambat)', src: 'bisnis_msci' },
];

// ------------------------------------------------------ Seri berjangkar
// [tanggal, nilai, status, sumber]
export const ANCHORED = [
  {
    id: 'SPX', rho: 0.85, name: 'S&P 500', kind: 'Indeks', ccy: 'USD', region: 'AS', dec: 2, vol: 0.011, ga: 0.09, gb: 0.88, seed: 101,
    bench: null,
    anchors: [
      ['2025-11-28', 6849.09, 'd', 'spdji_nov25'], ['2025-12-31', 6853.9, 'd', 'tni_monthly'],
      ['2026-01-30', 6949.8, 'd', 'tni_monthly'], ['2026-02-27', 6887.3, 'd', 'tni_monthly'],
      ['2026-03-31', 6536.0, 'd', 'tni_monthly'], ['2026-04-30', 7215.8, 'd', 'tni_monthly'],
      ['2026-05-29', 7583.8, 'd', 'tni_monthly'], ['2026-06-30', 7500.4, 'd', 'tni_monthly'],
      ['2026-07-31', 7492.9, 'd', 'tni_monthly'], ['2026-08-31', 7687.7, 'd', 'tni_monthly'],
      ['2026-09-30', 7649.3, 'd', 'tni_monthly'], ['2026-10-30', 7580.5, 'd', 'investrade'],
      ['2026-11-12', 7592.6, 'd', 'tni_monthly'], ['2026-11-20', 6886, 'e', 'benzinga_low'],
      ['2026-11-24', 7201.09, 'v', 'cnbc_jpm'], ['2026-11-27', 7297.49, 'd', 'cnbc_close'],
      ['2026-11-30', 7344.73, 'v', 'cnbc_close'],
    ],
    macro: ['fed', 'ai'],
  },
  {
    id: 'IHSG', rho: 0.4, name: 'IHSG', kind: 'Indeks', ccy: 'IDR', region: 'ID', dec: 2, vol: 0.016, ga: 0.10, gb: 0.86, seed: 102,
    bench: 'SPX',
    anchors: [
      ['2025-12-08', 8711, 'v', 'idx_ath'], ['2025-12-29', 8644.26, 'v', 'infobank_25'],
      ['2025-12-30', 8646.94, 'v', 'infobank_25'], ['2026-03-31', 7048, 'v', 'it_q1'],
      ['2026-05-29', 6127.38, 'v', 'waspada_may'], ['2026-09-30', 6071, 'd', 'warta_oct'],
      ['2026-10-16', 5185, 'v', 'it_msci'], ['2026-10-30', 5057.05, 'v', 'warta_oct'],
      ['2026-11-03', 4904.3, 'v', 'republika_nov'], ['2026-11-24', 5227.39, 'v', 'mk_msci'],
      ['2026-11-25', 5197.61, 'v', 'ajaib_msci'], ['2026-11-27', 5338.45, 'd', 'rri_ihsg'],
      ['2026-11-30', 5394.29, 'v', 'rri_ihsg'],
    ],
    macro: ['msci', 'idr', 'fed'],
  },
  {
    id: 'XAU', rho: 0.15, name: 'Emas (XAU/USD)', kind: 'Komoditas', ccy: 'USD', region: 'Global', dec: 2, vol: 0.017, ga: 0.08, gb: 0.9, seed: 103,
    bench: 'SPX',
    anchors: [
      ['2025-11-28', 4249, 'v', 'fortune_gold'], ['2025-12-31', 4368, 'v', 'wgc_dec25'],
      ['2026-01-28', 5589.38, 'v', 'kitco'], ['2026-09-02', 4408, 'd', 'rio_gold'],
      ['2026-10-30', 3907, 'v', 'fortune_gold'], ['2026-11-27', 3654, 'v', 'fortune_gold'],
      ['2026-11-30', 3653.2, 'v', 'smw_digest'],
    ],
    macro: ['hedge', 'fed'],
  },
  {
    id: 'BRENT', rho: 0.2, name: 'Minyak Brent', kind: 'Komoditas', ccy: 'USD', region: 'Global', dec: 2, vol: 0.026, ga: 0.12, gb: 0.85, seed: 104,
    bench: 'SPX',
    anchors: [
      ['2025-11-24', 64.83, 'v', 'macrotrends_brent'], ['2025-12-16', 59.93, 'v', 'macrotrends_brent'],
      ['2026-02-27', 70, 'e', 'macrotrends_brent'], ['2026-04-07', 138.21, 'v', 'macrotrends_brent'],
      ['2026-05-29', 112, 'e', 'macrotrends_brent'], ['2026-07-31', 96, 'e', 'macrotrends_brent'],
      ['2026-09-30', 97, 'e', 'macrotrends_brent'], ['2026-10-15', 103, 'e', 'eia_steo'],
      ['2026-11-02', 104.77, 'v', 'globaloil'], ['2026-11-04', 94.62, 'v', 'globaloil'],
      ['2026-11-18', 92.88, 'v', 'fred_brent'], ['2026-11-19', 95.17, 'v', 'fred_brent'],
      ['2026-11-20', 92.76, 'v', 'fred_brent'], ['2026-11-23', 91.2, 'v', 'fred_brent'],
      ['2026-11-24', 91.8, 'v', 'fred_brent'], ['2026-11-27', 91.1, 'e', 'investing_brent'],
      ['2026-11-30', 92.26, 'v', 'yahoo_bz'],
    ],
    estNote: 'Titik Feb–Okt diestimasi agar rata-rata 2026 ≈ $96 sesuai Macrotrends; titik 27 Nov diturunkan dari perubahan harian Investing.com. Sumber Brent memakai kontrak/patokan berbeda (spot vs berjangka), selisih kecil antar-sumber wajar.',
    macro: ['oil', 'fed'],
  },
  {
    id: 'BTC', rho: 0.5, name: 'Bitcoin (BTC/USD)', kind: 'Kripto', ccy: 'USD', region: 'Global', dec: 0, vol: 0.03, ga: 0.1, gb: 0.86, seed: 105,
    bench: 'SPX',
    anchors: [
      ['2025-12-31', 87500, 'v', 'cb_btc'], ['2026-01-20', 89410.5, 'v', 'oanda_btc'],
      ['2026-06-30', 59000, 'e', 'cb_btc'], ['2026-10-30', 77582, 'd', 'eurasia_btc'],
      ['2026-11-20', 55501, 'd', 'bitfinex'], ['2026-11-27', 60500, 'v', 'youhodler'],
      ['2026-11-30', 59269, 'v', 'eurasia_btc'],
    ],
    macro: ['hedge', 'fed'],
  },
  {
    id: 'USDIDR', rho: -0.35, name: 'USD/IDR', kind: 'Valas', ccy: 'IDR', region: 'ID', dec: 0, vol: 0.0045, ga: 0.1, gb: 0.85, seed: 106,
    bench: 'SPX',
    anchors: [
      ['2026-01-02', 16675, 'v', 'kabar_idr'], ['2026-04-30', 17346, 'v', 'kontan_idr_apr'],
      ['2026-05-12', 17500, 'v', 'bisnis_idr_may'], ['2026-05-26', 17790, 'v', 'katadata_idr_may'],
      ['2026-11-11', 18145, 'v', 'kabar_idr'], ['2026-11-12', 18239, 'v', 'kontan_idr'],
      ['2026-11-16', 18268, 'v', 'kontan_idr'], ['2026-11-17', 18245, 'v', 'bi_tkm'],
      ['2026-11-30', 18385, 'e', 'headtopics_idr'],
    ],
    macro: ['idr', 'fed'],
  },
];

// --------------------------------------------- Arketipe saham (SINTETIS)
// Bukan saham nyata: profil sektor tipikal yang digerakkan faktor pasar nyata
// (IHSG, S&P 500, Brent, Emas) + komponen idiosinkratik GARCH + lompatan.
export const ARCHETYPES = [
  { id: 'A-BANKSW', name: 'Bank Swasta Besar', sector: 'Perbankan', ccy: 'IDR', factor: 'IHSG', S0: 9800, beta: 0.95, alpha: 0.02, idio: 0.17, jl: 1.5, jmu: -0.02, jsd: 0.03, seed: 201, baseVol: 9e7,
    fin: { pe: 13.5, pb: 2.8, dy: 0.035, g: 0.08 }, macro: ['msci', 'idr'],
    blurb: 'Bank dengan franchise dana murah kuat; sensitif pada arus asing dan BI-Rate.' },
  { id: 'A-BANKBUMN', name: 'Bank BUMN', sector: 'Perbankan', ccy: 'IDR', factor: 'IHSG', S0: 4600, beta: 1.15, alpha: -0.01, idio: 0.22, jl: 2, jmu: -0.025, jsd: 0.035, seed: 202, baseVol: 2e8,
    fin: { pe: 8.2, pb: 1.4, dy: 0.072, g: 0.06 }, macro: ['msci', 'idr'],
    blurb: 'Bank milik negara berdividen tinggi; beta tinggi terhadap sentimen asing.' },
  { id: 'A-COAL', name: 'Energi & Batubara', sector: 'Energi', ccy: 'IDR', factor: 'BRENT', S0: 2700, beta: 0.55, alpha: 0.0, idio: 0.30, jl: 3, jmu: 0.0, jsd: 0.05, seed: 203, baseVol: 1.5e8,
    fin: { pe: 5.5, pb: 1.1, dy: 0.11, g: -0.02 }, macro: ['oil', 'idr'],
    blurb: 'Produsen energi berdividen besar; digerakkan harga minyak (faktor Brent).' },
  { id: 'A-CONS', name: 'Konsumer Defensif', sector: 'Barang konsumen', ccy: 'IDR', factor: 'IHSG', S0: 6200, beta: 0.6, alpha: 0.03, idio: 0.19, jl: 1, jmu: -0.02, jsd: 0.03, seed: 204, baseVol: 4e7,
    fin: { pe: 15, pb: 2.5, dy: 0.04, g: 0.06 }, macro: ['idr'],
    blurb: 'Kebutuhan pokok; permintaan stabil, margin tertekan pelemahan rupiah.' },
  { id: 'A-TELCO', name: 'Telekomunikasi', sector: 'Infrastruktur', ccy: 'IDR', factor: 'IHSG', S0: 2900, beta: 0.75, alpha: 0.0, idio: 0.20, jl: 1, jmu: -0.02, jsd: 0.03, seed: 205, baseVol: 1.2e8,
    fin: { pe: 12, pb: 2.0, dy: 0.05, g: 0.04 }, macro: ['msci'],
    blurb: 'Arus kas stabil, belanja modal tinggi; sensitif suku bunga.' },
  { id: 'A-PROP', name: 'Properti', sector: 'Properti', ccy: 'IDR', factor: 'IHSG', S0: 1050, beta: 1.3, alpha: -0.03, idio: 0.32, jl: 2.5, jmu: -0.03, jsd: 0.05, seed: 206, baseVol: 2.5e8,
    fin: { pe: 9, pb: 0.6, dy: 0.02, g: 0.03 }, macro: ['idr', 'fed'],
    blurb: 'Pengembang properti; paling sensitif terhadap kenaikan bunga KPR.' },
  { id: 'A-TECHID', name: 'Teknologi Spekulatif IDX', sector: 'Teknologi', ccy: 'IDR', factor: 'IHSG', S0: 520, beta: 1.5, alpha: -0.05, idio: 0.55, jl: 5, jmu: -0.04, jsd: 0.09, seed: 207, baseVol: 6e8,
    fin: { pe: 60, pb: 4, dy: 0, g: 0.25 }, macro: ['msci'],
    blurb: 'Emiten teknologi bervaluasi tinggi; volatil dan rawan lompatan harga.' },
  { id: 'A-GOLDMIN', name: 'Tambang Emas', sector: 'Tambang', ccy: 'IDR', factor: 'XAU', S0: 1800, beta: 1.5, alpha: 0.0, idio: 0.30, jl: 2, jmu: -0.02, jsd: 0.05, seed: 208, baseVol: 3e8,
    fin: { pe: 18, pb: 2.5, dy: 0.015, g: 0.10 }, macro: ['hedge', 'idr'],
    blurb: 'Penambang emas; beta tinggi terhadap harga emas (faktor XAU).' },
  { id: 'A-AICHIP', name: 'Megacap AI / Semikonduktor', sector: 'Teknologi', ccy: 'USD', factor: 'SPX', S0: 180, beta: 1.8, alpha: 0.05, idio: 0.38, jl: 5, jmu: -0.035, jsd: 0.08, seed: 209, baseVol: 2.5e8,
    fin: { pe: 28, pb: 15, dy: 0.001, g: 0.25 }, macro: ['ai', 'fed'],
    blurb: 'Pemasok komputasi AI; pusat koreksi November dan sorotan kredit AI.' },
  { id: 'A-CLOUD', name: 'Hyperscaler Cloud', sector: 'Teknologi', ccy: 'USD', factor: 'SPX', S0: 410, beta: 1.2, alpha: 0.02, idio: 0.24, jl: 2, jmu: -0.03, jsd: 0.05, seed: 210, baseVol: 3e7,
    fin: { pe: 24, pb: 7, dy: 0.006, g: 0.14 }, macro: ['ai', 'fed'],
    blurb: 'Penyedia cloud raksasa; belanja modal AI besar, arus kas bebas menyempit.' },
  { id: 'A-UTIL', name: 'Utilitas AS', sector: 'Utilitas', ccy: 'USD', factor: 'SPX', S0: 78, beta: 0.45, alpha: 0.01, idio: 0.15, jl: 0.5, jmu: -0.02, jsd: 0.02, seed: 211, baseVol: 8e6,
    fin: { pe: 17, pb: 1.9, dy: 0.034, g: 0.05 }, macro: ['fed', 'ai'],
    blurb: 'Defensif; diuntungkan permintaan listrik data center, tertekan bunga tinggi.' },
  { id: 'A-OILUS', name: 'Energi Terintegrasi AS', sector: 'Energi', ccy: 'USD', factor: 'BRENT', S0: 112, beta: 0.5, alpha: 0.0, idio: 0.20, jl: 1, jmu: -0.02, jsd: 0.03, seed: 212, baseVol: 1.6e7,
    fin: { pe: 11, pb: 1.8, dy: 0.038, g: 0.03 }, macro: ['oil'],
    blurb: 'Hulu–hilir migas; arus kas mengikuti harga minyak (faktor Brent).' },
];

// Asumsi pasar per mata uang (dapat diubah di UI)
export const CCY = {
  IDR: { rf: 0.06, r: 0.125, gTerm: 0.045, bond: 0.075, label: 'Rp' },
  USD: { rf: 0.04, r: 0.095, gTerm: 0.03, bond: 0.0493, label: 'US$' },
};

// Skenario uji tekanan berbasis konteks (guncangan faktor)
export const STRESS = [
  { id: 'fed50', name: 'Fed +50 bp lagi, S&P 500 −8%', factor: 'SPX', shock: -0.08, theme: 'fed' },
  { id: 'aicrash', name: 'Koreksi AI lanjutan, S&P 500 −15%', factor: 'SPX', shock: -0.15, theme: 'ai' },
  { id: 'hormuz', name: 'Eskalasi Hormuz, Brent +30%', factor: 'BRENT', shock: 0.30, theme: 'oil' },
  { id: 'oilpeace', name: 'Kesepakatan damai, Brent −25%', factor: 'BRENT', shock: -0.25, theme: 'oil' },
  { id: 'msci', name: 'MSCI: Standalone, IHSG −15%', factor: 'IHSG', shock: -0.15, theme: 'msci' },
  { id: 'msciok', name: 'MSCI batal, IHSG +12%', factor: 'IHSG', shock: 0.12, theme: 'msci' },
  { id: 'idr', name: 'Rupiah ke Rp19.500 (USD/IDR +6%)', factor: 'USDIDR', shock: 0.06, theme: 'idr' },
  { id: 'gold', name: 'Emas pulih +15%', factor: 'XAU', shock: 0.15, theme: 'hedge' },
];
