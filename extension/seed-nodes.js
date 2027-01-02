/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly ve monosans acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;
 * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM
 * proxy turleri elenir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 */
self.TUNEL_SEED_META = { generatedAt: '2027-01-02T13:46:18Z', count: 31, countries: 21 };
self.TUNEL_SEED = [
  { host: '212.115.103.58', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 638, isp: 'Datacamp Limited', source: 'ps-elite' },
  { host: '185.226.0.97', port: 8081, countryCode: 'MK', country: 'North Macedonia', city: 'Skopje', latencyMs: 927, isp: 'INTERSPACE DOOEL Skopje', source: 'ps-elite' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 1087, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '35.159.73.117', port: 3128, countryCode: 'DE', country: 'Germany', city: 'Frankfurt', latencyMs: 1153, isp: 'Amazon Technologies Inc.', source: 'proxifly' },
  { host: '34.105.252.3', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'London', latencyMs: 1168, isp: 'Google LLC', source: 'ps-ssl' },
  { host: '87.192.135.38', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Flörsheim', latencyMs: 1171, isp: 'IBIS', source: 'ps-elite' },
  { host: '209.97.150.167', port: 3128, countryCode: 'US', country: 'United States', city: 'Clifton', latencyMs: 1593, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '70.38.101.182', port: 40000, countryCode: 'CA', country: 'Canada', city: 'Montreal', latencyMs: 1598, isp: 'Cloudflare, Inc.', source: 'proxifly' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 1622, isp: 'OVH SAS', source: 'proxifly' },
  { host: '194.76.154.247', port: 443, countryCode: 'FR', country: 'France', city: 'Paris', latencyMs: 1701, isp: 'FBW NETWORKS SAS', source: 'ps-elite' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 1714, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 1818, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2577, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '139.162.78.109', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 3255, isp: 'Akamai Technologies, Inc.', source: 'proxifly' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 3482, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '185.238.238.137', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 3710, isp: 'Radio-net Lukasz Kuzminski', source: 'monosans' },
  { host: '43.153.138.172', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 4184, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'ps-elite' },
  { host: '185.207.128.237', port: 3129, countryCode: 'GE', country: 'Georgia', city: 'Tbilisi', latencyMs: 4424, isp: 'New Georgia LLC', source: 'ps-elite' },
  { host: '9.246.150.56', port: 8085, countryCode: 'YE', country: 'Yemen', city: 'Aden', latencyMs: 4464, isp: 'Space Exploration Technologies Corporation', source: 'ps-all' },
  { host: '103.213.131.123', port: 9090, countryCode: 'ID', country: 'Indonesia', city: 'Jakarta', latencyMs: 4625, isp: 'PT. MNC Kabel Mediacom', source: 'ps-ssl' },
  { host: '77.232.41.205', port: 80, countryCode: 'RU', country: 'Russia', city: 'Moscow', latencyMs: 4741, isp: 'Cloud assets LLC', source: 'ps-elite' },
  { host: '185.191.106.0', port: 8081, countryCode: 'IT', country: 'Italy', city: 'Milan', latencyMs: 4744, isp: 'Mywic Costumers', source: 'proxifly' },
  { host: '80.209.227.196', port: 8443, countryCode: 'LT', country: 'Lithuania', city: 'Vilnius', latencyMs: 4852, isp: 'UAB "Interneto vizija"', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8086, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 4967, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '49.207.7.77', port: 8080, countryCode: 'IN', country: 'India', city: 'Hyderabad', latencyMs: 4968, isp: 'Atria Convergence Technologies Pvt. Ltd.', source: 'ps-elite' },
  { host: '8.219.97.248', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 5329, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'ps-elite' },
  { host: '122.187.52.182', port: 8080, countryCode: 'IN', country: 'India', city: 'New Delhi', latencyMs: 5698, isp: 'BHARTI', source: 'ps-elite' },
  { host: '94.20.247.34', port: 8080, countryCode: 'AZ', country: 'Azerbaijan', city: 'Baku', latencyMs: 6319, isp: 'Delta Telecom', source: 'ps-elite' },
  { host: '100.6.81.109', port: 8888, countryCode: 'NL', country: 'The Netherlands', city: 'Amsterdam', latencyMs: 8004, isp: 'Clouvider Limited', source: 'ps-elite' },
  { host: '185.238.238.153', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 9191, isp: 'Radio-net Lukasz Kuzminski', source: 'proxifly' },
  { host: '45.169.98.252', port: 999, countryCode: 'CO', country: 'Colombia', city: 'Mocoa', latencyMs: 11731, isp: 'NET ISP', source: 'proxifly' },
];
