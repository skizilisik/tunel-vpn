/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly ve monosans acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;
 * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM
 * proxy turleri elenir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 */
self.TUNEL_SEED_META = { generatedAt: '2026-12-31T14:05:18Z', count: 26, countries: 19 };
self.TUNEL_SEED = [
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 1020, isp: 'OVH SAS', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 1021, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1050, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 1586, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 1828, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '158.220.93.104', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Portsmouth', latencyMs: 1888, isp: 'Contabo GmbH', source: 'proxifly' },
  { host: '185.191.239.248', port: 3128, countryCode: 'CH', country: 'Switzerland', city: 'Wetzikon', latencyMs: 2016, isp: 'Geronimo Ramirez Computer Network', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 2027, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2388, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '43.156.237.221', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2432, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'proxifly' },
  { host: '43.99.60.244', port: 8089, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 2508, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '122.187.52.182', port: 8080, countryCode: 'IN', country: 'India', city: 'New Delhi', latencyMs: 3786, isp: 'BHARTI', source: 'ps-elite' },
  { host: '149.248.54.195', port: 12136, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 3982, isp: 'The Constant Company', source: 'monosans' },
  { host: '139.162.78.109', port: 3128, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 4114, isp: 'Akamai Technologies, Inc.', source: 'proxifly' },
  { host: '138.252.253.3', port: 8080, countryCode: 'ID', country: 'Indonesia', city: 'Kandangan', latencyMs: 4155, isp: 'PT Adhifa Nasha Saqeena', source: 'ps-ssl' },
  { host: '102.244.78.61', port: 8082, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4479, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 4485, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '212.175.50.85', port: 8085, countryCode: 'TR', country: 'Turkey', city: 'Sanliurfa', latencyMs: 4690, isp: 'Turk Telekomunikasyon Anonim Sirketi', source: 'monosans' },
  { host: '103.161.17.223', port: 22803, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 4763, isp: 'BKSI', source: 'ps-elite' },
  { host: '200.111.104.59', port: 3128, countryCode: 'CL', country: 'Chile', city: 'Santiago', latencyMs: 5482, isp: 'Entel Chile S.A.', source: 'monosans' },
  { host: '122.179.153.215', port: 8080, countryCode: 'IN', country: 'India', city: 'Mumbai', latencyMs: 5860, isp: 'Bharti Airtel', source: 'ps-elite' },
  { host: '185.146.138.180', port: 8080, countryCode: 'SY', country: 'Syria', city: 'Al Ḩaffah', latencyMs: 7392, isp: 'Abdul Rahman Mustafa trading as Alfateh Company for Communications', source: 'proxifly' },
  { host: '91.92.34.185', port: 3128, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 11135, isp: 'Dedik Services Limited', source: 'ps-ssl' },
  { host: '197.248.79.145', port: 8080, countryCode: 'KE', country: 'Kenya', city: 'Nairobi', latencyMs: 13284, isp: 'Safaricom Limited', source: 'ps-ssl' },
  { host: '38.196.216.19', port: 999, countryCode: 'DO', country: 'Dominican Republic', city: 'Boca Chica', latencyMs: 13983, isp: 'Cogent Communications', source: 'proxifly' },
  { host: '194.105.85.19', port: 8080, countryCode: 'IT', country: 'Italy', city: 'Pagani', latencyMs: 17197, isp: 'Connectivia S.r.l', source: 'proxifly' },
];
