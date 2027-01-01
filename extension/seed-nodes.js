/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly, monosans ve speedx acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;
 * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM
 * proxy turleri elenir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 * Liste varsayilan olarak en fazla 120 proxy; ulke sinirlari 5 oncelikli / 3 diger.
 */
self.TUNEL_SEED_META = { generatedAt: '2027-01-01T11:33:43Z', count: 29, countries: 16 };
self.TUNEL_SEED = [
  { host: '198.199.86.11', port: 3128, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 110, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 245, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 303, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '23.27.164.61', port: 8080, countryCode: 'US', country: 'United States', city: 'Los Angeles', latencyMs: 815, isp: 'Ace Data Centers II', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 886, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '138.68.60.8', port: 8080, countryCode: 'US', country: 'United States', city: 'Santa Clara', latencyMs: 891, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '35.88.134.132', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 901, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '161.35.70.249', port: 3128, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1073, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '100.6.81.109', port: 8888, countryCode: 'NL', country: 'The Netherlands', city: 'Amsterdam', latencyMs: 2027, isp: 'Clouvider Limited', source: 'ps-elite' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2454, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '102.244.78.61', port: 8086, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3150, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8085, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3169, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8083, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3205, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 3807, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '121.241.64.115', port: 8080, countryCode: 'IN', country: 'India', city: 'Budhāna', latencyMs: 3970, isp: 'Tata Communications Limited', source: 'monosans' },
  { host: '116.80.77.57', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 4227, isp: 'InfoSphere', source: 'ps-all' },
  { host: '122.187.52.182', port: 8080, countryCode: 'IN', country: 'India', city: 'New Delhi', latencyMs: 4506, isp: 'BHARTI', source: 'ps-elite' },
  { host: '185.191.239.248', port: 3128, countryCode: 'CH', country: 'Switzerland', city: 'Wetzikon', latencyMs: 5419, isp: 'Geronimo Ramirez Computer Network', source: 'proxifly' },
  { host: '210.8.69.106', port: 808, countryCode: 'AU', country: 'Australia', city: 'Forest Lodge', latencyMs: 7053, isp: 'AAPT Limited', source: 'ps-elite' },
  { host: '116.80.63.194', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 7933, isp: 'InfoSphere', source: 'proxifly' },
  { host: '103.78.83.29', port: 8083, countryCode: 'ID', country: 'Indonesia', city: 'Jakarta', latencyMs: 7934, isp: 'MORATELINDO', source: 'proxifly' },
  { host: '103.84.228.73', port: 8080, countryCode: 'ID', country: 'Indonesia', city: 'Bandung', latencyMs: 8232, isp: 'STARNET', source: 'ps-ssl' },
  { host: '138.117.13.65', port: 999, countryCode: 'AR', country: 'Argentina', city: '28 de Noviembre', latencyMs: 9070, isp: 'Tamayo Magda Judith', source: 'monosans' },
  { host: '45.43.60.220', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 9734, isp: 'Zenlayer Inc', source: 'ps-all' },
  { host: '194.224.186.252', port: 8000, countryCode: 'ES', country: 'Spain', city: 'Terrassa', latencyMs: 10339, isp: 'TDENET (Red de servicios IP)', source: 'ps-all' },
  { host: '140.238.32.108', port: 3128, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 11048, isp: 'Oracle Corporation', source: 'ps-all' },
  { host: '117.203.165.37', port: 8080, countryCode: 'IN', country: 'India', city: 'Tezpur', latencyMs: 13442, isp: 'BSNL Internet', source: 'ps-ssl' },
  { host: '154.19.38.195', port: 1111, countryCode: 'ID', country: 'Indonesia', city: 'Tangerang', latencyMs: 13868, isp: 'PT Lintas Network Solusi', source: 'proxifly' },
  { host: '210.176.114.190', port: 8080, countryCode: 'HK', country: 'Hong Kong', city: 'Central', latencyMs: 14090, isp: 'Hong Kong Telecommunications (HKT) Limited Business Internet', source: 'proxifly' },
];
