/*
 * Tunel - hazir (ucretsiz) proxy listesi
 * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.
 * Kaynak: ProxyScrape, proxifly ve monosans acik ucretsiz proxy listeleri;
 * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanmistir.
 * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.
 */
self.TUNEL_SEED_META = { generatedAt: '2026-12-30T16:10:38Z', count: 36, countries: 29 };
self.TUNEL_SEED = [
  { host: '145.220.227.36', port: 1080, countryCode: 'NL', country: 'The Netherlands', city: 'Utrecht', latencyMs: 374, isp: 'SURFnet III d', source: 'proxifly' },
  { host: '145.220.227.23', port: 1081, countryCode: 'NL', country: 'The Netherlands', city: 'Utrecht', latencyMs: 388, isp: 'SURFnet III d', source: 'proxifly' },
  { host: '201.4.65.74', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Adana', latencyMs: 485, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '213.135.6.13', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Saarbrücken', latencyMs: 487, isp: 'intersaar GmbH', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 565, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 568, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '212.252.71.20', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Kilis', latencyMs: 569, isp: 'GUNEYDOGUTELEKOM', source: 'proxifly' },
  { host: '198.199.86.11', port: 8080, countryCode: 'US', country: 'United States', city: 'North Bergen', latencyMs: 790, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '185.238.238.169', port: 58080, countryCode: 'PL', country: 'Poland', city: 'Kończyce', latencyMs: 888, isp: 'Radio-net Lukasz Kuzminski', source: 'proxifly' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 909, isp: 'OVH SAS', source: 'proxifly' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 950, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '206.135.63.146', port: 999, countryCode: 'MX', country: 'Mexico', city: 'Huamantla', latencyMs: 1164, isp: 'GTT Americas', source: 'proxifly' },
  { host: '104.36.232.109', port: 8080, countryCode: 'US', country: 'United States', city: 'Kennewick', latencyMs: 1168, isp: 'Desert Winds Wireless', source: 'proxifly' },
  { host: '82.86.112.52', port: 999, countryCode: 'VE', country: 'Venezuela', city: 'Maracay', latencyMs: 1290, isp: '360net C.A.', source: 'proxifly' },
  { host: '165.22.99.36', port: 8005, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 1322, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '176.100.235.36', port: 8080, countryCode: 'ES', country: 'Spain', city: 'Yecla', latencyMs: 1357, isp: 'Fibraworld Telecom S.A.U.', source: 'monosans' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 1398, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '43.99.60.244', port: 8089, countryCode: 'HK', country: 'Hong Kong', city: 'Hong Kong', latencyMs: 1519, isp: 'Alibaba (US) Technology Co., Ltd.', source: 'proxifly' },
  { host: '103.165.41.114', port: 3128, countryCode: 'ID', country: 'Indonesia', city: 'Surabaya', latencyMs: 1583, isp: 'PT iForte Global Internet', source: 'proxifly' },
  { host: '200.24.154.198', port: 8080, countryCode: 'EC', country: 'Ecuador', city: 'Portoviejo', latencyMs: 1588, isp: 'Ufinet Panama S.A.', source: 'proxifly' },
  { host: '126.209.13.2', port: 8085, countryCode: 'PH', country: 'Philippines', city: 'Manila', latencyMs: 1601, isp: 'Infinivan Incorporated', source: 'proxifly' },
  { host: '52.66.75.162', port: 443, countryCode: 'IN', country: 'India', city: 'Mumbai', latencyMs: 1746, isp: 'Amazon.com, Inc.', source: 'proxifly' },
  { host: '158.220.93.104', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Portsmouth', latencyMs: 1752, isp: 'Contabo GmbH', source: 'proxifly' },
  { host: '195.226.213.254', port: 8888, countryCode: 'UA', country: 'Ukraine', city: 'Fontanka', latencyMs: 1773, isp: 'Private Enterprise KTV AIDA', source: 'ps-ssl' },
  { host: '49.0.190.114', port: 3128, countryCode: 'BO', country: 'Bolivia', city: 'Oruro', latencyMs: 1781, isp: 'Entel S.A. - EntelNet', source: 'monosans' },
  { host: '38.210.201.144', port: 999, countryCode: 'MX', country: 'Mexico', city: 'Aguascalientes', latencyMs: 2114, isp: 'Cogent Communications', source: 'proxifly' },
  { host: '38.225.36.95', port: 999, countryCode: 'PE', country: 'Peru', city: 'Lima', latencyMs: 2169, isp: 'ADN TELECOM S.A.C.', source: 'proxifly' },
  { host: '113.163.156.8', port: 3128, countryCode: 'VN', country: 'Vietnam', city: 'Ho Chi Minh City', latencyMs: 2307, isp: 'VietNam Post and Telecom Corporation', source: 'proxifly' },
  { host: '93.185.68.82', port: 8080, countryCode: 'KZ', country: 'Kazakhstan', city: 'Atyrau', latencyMs: 2316, isp: 'JSC "KazTransCom"', source: 'proxifly' },
  { host: '45.43.60.220', port: 8080, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 2600, isp: 'Zenlayer Inc', source: 'proxifly' },
  { host: '150.228.81.157', port: 8080, countryCode: 'QA', country: 'Qatar', city: 'Doha', latencyMs: 2619, isp: 'Starlink Dohaqat1', source: 'proxifly' },
  { host: '180.180.156.70', port: 80, countryCode: 'TH', country: 'Thailand', city: 'Khwaeng Thung Song Hong', latencyMs: 2725, isp: 'TOT Public Company Limited', source: 'monosans' },
  { host: '38.51.87.154', port: 3128, countryCode: 'AR', country: 'Argentina', city: 'Santiago del Estero', latencyMs: 3122, isp: 'Cogent Communications', source: 'monosans' },
  { host: '103.79.183.109', port: 8080, countryCode: 'BD', country: 'Bangladesh', city: 'Khulna', latencyMs: 3169, isp: 'SPEEDNET', source: 'ps-elite' },
  { host: '37.230.58.20', port: 999, countryCode: 'PY', country: 'Paraguay', city: 'Coronel Martínez', latencyMs: 3525, isp: 'Startelecom S.A.', source: 'proxifly' },
  { host: '38.57.65.195', port: 999, countryCode: 'DO', country: 'Dominican Republic', city: 'Santo Domingo Este', latencyMs: 4141, isp: 'FALCO TELECOM, S.R.L.', source: 'proxifly' },
];
