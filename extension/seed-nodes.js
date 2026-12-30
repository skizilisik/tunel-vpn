/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly ve monosans acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;
 * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM
 * proxy turleri elenir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 */
self.TUNEL_SEED_META = { generatedAt: '2026-12-30T16:59:20Z', count: 13, countries: 12 };
self.TUNEL_SEED = [
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 966, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1160, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 1564, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 1645, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 1828, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2429, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 2990, isp: 'OVH SAS', source: 'proxifly' },
  { host: '110.227.211.253', port: 8080, countryCode: 'IN', country: 'India', city: 'Mumbai', latencyMs: 3131, isp: 'Bharti Airtel Limited', source: 'ps-elite' },
  { host: '43.99.60.244', port: 8089, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 3210, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '128.201.103.27', port: 8080, countryCode: 'BR', country: 'Brazil', city: 'Teófilo Otoni', latencyMs: 6707, isp: 'Conexao VIP Telecom', source: 'monosans' },
  { host: '103.79.183.109', port: 8080, countryCode: 'BD', country: 'Bangladesh', city: 'Khulna', latencyMs: 10608, isp: 'SPEEDNET', source: 'ps-elite' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 10616, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '210.8.69.106', port: 808, countryCode: 'AU', country: 'Australia', city: 'Forest Lodge', latencyMs: 16619, isp: 'AAPT Limited', source: 'proxifly' },
];
