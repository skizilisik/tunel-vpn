/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly ve monosans acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;
 * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM
 * proxy turleri elenir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 */
self.TUNEL_SEED_META = { generatedAt: '2026-12-30T17:48:11Z', count: 20, countries: 17 };
self.TUNEL_SEED = [
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 962, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '34.105.252.3', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'London', latencyMs: 983, isp: 'Google LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1015, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 1564, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 1882, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 2069, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '103.78.83.29', port: 8083, countryCode: 'ID', country: 'Indonesia', city: 'Jakarta', latencyMs: 2541, isp: 'MORATELINDO', source: 'proxifly' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2576, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '43.99.60.244', port: 8089, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 2718, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 3364, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '102.244.78.61', port: 8083, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4654, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '190.12.150.244', port: 999, countryCode: 'EC', country: 'Ecuador', city: 'Quininde', latencyMs: 4867, isp: 'Servitelconet Cia. Ltda.', source: 'proxifly' },
  { host: '103.161.17.223', port: 23754, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 5621, isp: 'BKSI', source: 'monosans' },
  { host: '190.235.208.63', port: 8081, countryCode: 'PE', country: 'Peru', city: 'Puerto Inca', latencyMs: 6115, isp: 'TDP-GRS', source: 'proxifly' },
  { host: '200.111.104.59', port: 3128, countryCode: 'CL', country: 'Chile', city: 'Santiago', latencyMs: 6413, isp: 'Entel Chile S.A.', source: 'monosans' },
  { host: '103.192.158.115', port: 46, countryCode: 'BD', country: 'Bangladesh', city: 'Dhaka', latencyMs: 6415, isp: 'City Online Ltd.', source: 'proxifly' },
  { host: '182.53.202.228', port: 8080, countryCode: 'TH', country: 'Thailand', city: 'Songkhla', latencyMs: 6670, isp: 'TOT Public Company Limited', source: 'ps-ssl' },
  { host: '210.8.69.106', port: 808, countryCode: 'AU', country: 'Australia', city: 'Forest Lodge', latencyMs: 10132, isp: 'AAPT Limited', source: 'ps-elite' },
  { host: '194.124.36.4', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Antakya', latencyMs: 10975, isp: 'High Speed Telekomunikasyon ve Hab. Hiz. Ltd. Sti.', source: 'proxifly' },
  { host: '116.80.43.203', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 14333, isp: 'InfoSphere', source: 'proxifly' },
];
