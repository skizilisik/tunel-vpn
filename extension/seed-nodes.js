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
self.TUNEL_SEED_META = { generatedAt: '2027-01-02T10:41:04Z', count: 51, countries: 23 };
self.TUNEL_SEED = [
  { host: '3.225.72.210', port: 8080, countryCode: 'US', country: 'United States', city: 'Ashburn', latencyMs: 346, isp: 'Amazon Technologies Inc.', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 360, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '198.199.86.11', port: 3128, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 367, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '70.38.101.182', port: 40000, countryCode: 'CA', country: 'Canada', city: 'Montreal', latencyMs: 430, isp: 'Cloudflare, Inc.', source: 'proxifly' },
  { host: '138.68.60.8', port: 8080, countryCode: 'US', country: 'United States', city: 'Santa Clara', latencyMs: 494, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 527, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 1139, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '194.76.154.247', port: 443, countryCode: 'FR', country: 'France', city: 'Paris', latencyMs: 1209, isp: 'FBW NETWORKS SAS', source: 'proxifly' },
  { host: '87.192.135.38', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Flörsheim', latencyMs: 1300, isp: 'IBIS', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1341, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '139.162.78.109', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 1391, isp: 'Akamai Technologies, Inc.', source: 'proxifly' },
  { host: '43.153.138.172', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 1418, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'proxifly' },
  { host: '185.226.0.97', port: 8081, countryCode: 'MK', country: 'North Macedonia', city: 'Skopje', latencyMs: 1602, isp: 'INTERSPACE DOOEL Skopje', source: 'ps-elite' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 1623, isp: 'OVH SAS', source: 'proxifly' },
  { host: '185.238.238.153', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 1786, isp: 'Radio-net Lukasz Kuzminski', source: 'proxifly' },
  { host: '153.56.246.168', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Istanbul', latencyMs: 1913, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '149.50.228.113', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 2082, isp: 'Veganet Teknolojileri VE Hizmetleri Limited Sirketi', source: 'ps-ssl' },
  { host: '198.98.51.187', port: 3128, countryCode: 'US', country: 'United States', city: 'New York', latencyMs: 2175, isp: 'FranTech Solutions', source: 'ps-ssl' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2222, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '187.188.133.47', port: 999, countryCode: 'MX', country: 'Mexico', city: 'Benito Juarez', latencyMs: 3030, isp: 'TOTAL PLAY TELECOMUNICACIONES, S.A.P.I. DE C.V.', source: 'ps-ssl' },
  { host: '122.187.52.182', port: 8080, countryCode: 'IN', country: 'India', city: 'New Delhi', latencyMs: 3056, isp: 'BHARTI', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8082, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3390, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8086, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3391, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8085, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3398, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '114.79.168.18', port: 8080, countryCode: 'IN', country: 'India', city: 'Navi Mumbai', latencyMs: 3507, isp: 'D-VoiS Broadband Private Limited', source: 'ps-elite' },
  { host: '116.80.58.42', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 3546, isp: 'InfoSphere', source: 'proxifly' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 3916, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '167.234.251.155', port: 8880, countryCode: 'BR', country: 'Brazil', city: 'São Paulo', latencyMs: 3954, isp: 'Oracle Corporation', source: 'ps-ssl' },
  { host: '103.96.107.73', port: 8080, countryCode: 'BD', country: 'Bangladesh', city: 'Dhaka', latencyMs: 4009, isp: 'Xplore Net BD', source: 'ps-elite' },
  { host: '94.20.247.34', port: 8080, countryCode: 'AZ', country: 'Azerbaijan', city: 'Baku', latencyMs: 4011, isp: 'Delta Telecom', source: 'ps-elite' },
  { host: '217.119.19.170', port: 8080, countryCode: 'RU', country: 'Russia', city: 'St Petersburg', latencyMs: 4225, isp: 'Smart Telecom Limited', source: 'ps-elite' },
  { host: '103.165.41.114', port: 3128, countryCode: 'ID', country: 'Indonesia', city: 'Surabaya', latencyMs: 4250, isp: 'PT iForte Global Internet', source: 'ps-ssl' },
  { host: '179.1.137.178', port: 999, countryCode: 'CO', country: 'Colombia', city: 'Tumaco', latencyMs: 4573, isp: 'IP TECHNOLOGIES', source: 'ps-ssl' },
  { host: '187.149.229.88', port: 999, countryCode: 'MX', country: 'Mexico', city: 'Mazatlán', latencyMs: 5566, isp: 'Uninet S.A. de C.V.', source: 'ps-ssl' },
  { host: '103.97.141.137', port: 8082, countryCode: 'ID', country: 'Indonesia', city: 'Cianjur', latencyMs: 5621, isp: 'PT Jembatan Data Pangrango', source: 'proxifly' },
  { host: '217.154.195.87', port: 8888, countryCode: 'DE', country: 'Germany', city: 'Berlin', latencyMs: 6225, isp: 'IONOS SE', source: 'ps-elite' },
  { host: '212.115.103.58', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 6836, isp: 'Datacamp Limited', source: 'ps-elite' },
  { host: '100.6.81.109', port: 8888, countryCode: 'NL', country: 'The Netherlands', city: 'Amsterdam', latencyMs: 7162, isp: 'Clouvider Limited', source: 'ps-elite' },
  { host: '185.238.238.165', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 7309, isp: 'Radio-net Lukasz Kuzminski', source: 'proxifly' },
  { host: '49.207.7.77', port: 8080, countryCode: 'IN', country: 'India', city: 'Hyderabad', latencyMs: 7611, isp: 'Atria Convergence Technologies Pvt. Ltd.', source: 'ps-elite' },
  { host: '191.44.71.42', port: 9999, countryCode: 'TR', country: 'Turkey', city: 'Adana', latencyMs: 7688, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '210.8.69.106', port: 808, countryCode: 'AU', country: 'Australia', city: 'Forest Lodge', latencyMs: 7746, isp: 'AAPT Limited', source: 'ps-elite' },
  { host: '223.25.106.206', port: 8181, countryCode: 'ID', country: 'Indonesia', city: 'Gunung Kendil', latencyMs: 8242, isp: 'SinergiNet', source: 'proxifly' },
  { host: '185.196.41.167', port: 3128, countryCode: 'NL', country: 'The Netherlands', city: 'Eygelshoven', latencyMs: 8463, isp: 'Anton Levin', source: 'ps-ssl' },
  { host: '89.43.133.131', port: 8080, countryCode: 'SY', country: 'Syria', city: 'Ḩīsh', latencyMs: 11649, isp: 'High Speed For Internet Services L.L.C', source: 'ps-ssl' },
  { host: '47.82.179.162', port: 1080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 12554, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '81.33.162.251', port: 8080, countryCode: 'ES', country: 'Spain', city: 'Las Rozas de Madrid', latencyMs: 12583, isp: 'Telefonica de Espana SAU', source: 'proxifly' },
  { host: '116.80.63.178', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 13562, isp: 'InfoSphere', source: 'ps-ssl' },
  { host: '116.80.63.194', port: 6000, countryCode: 'JP', country: 'Japan', city: 'Shinjuku', latencyMs: 13891, isp: 'InfoSphere', source: 'proxifly' },
  { host: '206.135.47.107', port: 999, countryCode: 'MX', country: 'Mexico', city: 'Los Ramírez', latencyMs: 15696, isp: 'GTT Americas', source: 'proxifly' },
  { host: '185.238.238.169', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 15911, isp: 'Radio-net Lukasz Kuzminski', source: 'proxifly' },
];
