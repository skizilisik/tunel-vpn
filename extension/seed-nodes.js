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
self.TUNEL_SEED_META = { generatedAt: '2026-12-31T01:49:38Z', count: 44, countries: 19 };
self.TUNEL_SEED = [
  { host: '158.220.93.104', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Portsmouth', latencyMs: 985, isp: 'Contabo GmbH', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 989, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 80, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1216, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 1572, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '34.105.252.3', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'London', latencyMs: 1599, isp: 'Google LLC', source: 'ps-ssl' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 1603, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 1852, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '213.136.94.22', port: 9213, countryCode: 'FR', country: 'France', city: 'Lauterbourg', latencyMs: 2126, isp: 'Contabo GmbH', source: 'proxifly' },
  { host: '138.68.60.8', port: 3128, countryCode: 'US', country: 'United States', city: 'Santa Clara', latencyMs: 2353, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '157.66.37.90', port: 8082, countryCode: 'ID', country: 'Indonesia', city: 'Bandaragung', latencyMs: 2457, isp: 'PT GUNUNG SUGIH BESAR NETWORK', source: 'monosans' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2478, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '35.88.96.20', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 2531, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '35.88.101.132', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 2540, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '43.99.60.244', port: 8089, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 2689, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '103.161.17.223', port: 22865, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 2941, isp: 'BKSI', source: 'monosans' },
  { host: '139.162.78.109', port: 3128, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 2964, isp: 'Akamai Technologies, Inc.', source: 'proxifly' },
  { host: '160.22.24.74', port: 8082, countryCode: 'ID', country: 'Indonesia', city: 'Kudus', latencyMs: 2969, isp: 'PT Giga Media Internet', source: 'monosans' },
  { host: '103.161.17.223', port: 22803, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 3094, isp: 'BKSI', source: 'monosans' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 3126, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '193.33.157.74', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Adana', latencyMs: 3137, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 3254, isp: 'OVH SAS', source: 'proxifly' },
  { host: '43.156.237.221', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 3613, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'proxifly' },
  { host: '103.161.17.223', port: 23751, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 3631, isp: 'BKSI', source: 'monosans' },
  { host: '8.219.97.248', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 3705, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '103.227.186.254', port: 6080, countryCode: 'ID', country: 'Indonesia', city: 'Wirodayan', latencyMs: 3716, isp: 'PT Master Star Network', source: 'monosans' },
  { host: '43.156.236.238', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 3779, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'proxifly' },
  { host: '34.96.238.40', port: 8080, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 4396, isp: 'Google LLC', source: 'ps-elite' },
  { host: '102.0.36.148', port: 8080, countryCode: 'KE', country: 'Kenya', city: 'Nairobi', latencyMs: 4482, isp: 'Airtel KE Mobile & Fixed Internet', source: 'monosans' },
  { host: '170.168.4.17', port: 10809, countryCode: 'FI', country: 'Finland', city: 'Porvoo', latencyMs: 4665, isp: 'Host Telecom LTD', source: 'monosans' },
  { host: '102.244.78.61', port: 8086, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4774, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8085, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4782, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8082, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4813, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.210.154.230', port: 8080, countryCode: 'KE', country: 'Kenya', city: 'Nairobi', latencyMs: 5335, isp: 'Tawala Networks', source: 'monosans' },
  { host: '202.160.174.83', port: 8080, countryCode: 'IN', country: 'India', city: 'Budhāna', latencyMs: 5858, isp: 'Tata Communications Limited', source: 'ps-elite' },
  { host: '200.59.191.27', port: 999, countryCode: 'VE', country: 'Venezuela', city: 'Santa Cruz de Mora', latencyMs: 7467, isp: 'Cogent Communications', source: 'proxifly' },
  { host: '116.80.48.76', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 7919, isp: 'InfoSphere', source: 'proxifly' },
  { host: '116.80.49.146', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 8269, isp: 'InfoSphere', source: 'proxifly' },
  { host: '131.222.213.76', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 9495, isp: 'E Sim international LLC', source: 'proxifly' },
  { host: '149.18.66.171', port: 3128, countryCode: 'NL', country: 'The Netherlands', city: 'Amsterdam', latencyMs: 9850, isp: 'YSZ TRADING CO., LIMITED', source: 'proxifly' },
  { host: '122.54.119.79', port: 8080, countryCode: 'PH', country: 'Philippines', city: 'Makati City', latencyMs: 10262, isp: 'Philippine Long Distance Telephone Co.', source: 'proxifly' },
  { host: '185.191.239.248', port: 3128, countryCode: 'CH', country: 'Switzerland', city: 'Wetzikon', latencyMs: 10693, isp: 'Geronimo Ramirez Computer Network', source: 'proxifly' },
  { host: '103.103.3.6', port: 8080, countryCode: 'IN', country: 'India', city: 'Asansol', latencyMs: 11767, isp: 'Mediatech Communication Pvt.ltd', source: 'proxifly' },
  { host: '78.189.185.136', port: 3310, countryCode: 'TR', country: 'Turkey', city: 'Ümraniye', latencyMs: 11886, isp: 'Turk Telekomunikasyon Anonim Sirketi', source: 'ps-elite' },
  { host: '190.97.239.40', port: 999, countryCode: 'VE', country: 'Venezuela', city: 'Timotes', latencyMs: 12601, isp: 'Viginet C.A', source: 'monosans' },
];
