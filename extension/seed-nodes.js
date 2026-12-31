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
self.TUNEL_SEED_META = { generatedAt: '2026-12-31T11:22:23Z', count: 46, countries: 26 };
self.TUNEL_SEED = [
  { host: '138.68.60.8', port: 3128, countryCode: 'US', country: 'United States', city: 'Santa Clara', latencyMs: 125, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '35.90.138.84', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 336, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '35.89.11.142', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 344, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '18.246.33.93', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 346, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '35.92.232.222', port: 3128, countryCode: 'US', country: 'United States', city: 'Boardman', latencyMs: 347, isp: 'Amazon.com, Inc.', source: 'monosans' },
  { host: '159.203.61.169', port: 3128, countryCode: 'CA', country: 'Canada', city: 'Toronto', latencyMs: 856, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '139.162.78.109', port: 3128, countryCode: 'JP', country: 'Japan', city: 'Tokyo', latencyMs: 1248, isp: 'Akamai Technologies, Inc.', source: 'proxifly' },
  { host: '134.209.29.120', port: 3128, countryCode: 'GB', country: 'United Kingdom', city: 'Slough', latencyMs: 1496, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '161.35.70.249', port: 8080, countryCode: 'DE', country: 'Germany', city: 'Frankfurt am Main', latencyMs: 1656, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '128.199.202.122', port: 8080, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 1966, isp: 'DigitalOcean, LLC', source: 'proxifly' },
  { host: '141.94.22.37', port: 3128, countryCode: 'FR', country: 'France', city: 'Gravelines', latencyMs: 2079, isp: 'OVH SAS', source: 'proxifly' },
  { host: '185.191.239.248', port: 3128, countryCode: 'CH', country: 'Switzerland', city: 'Wetzikon', latencyMs: 2179, isp: 'Geronimo Ramirez Computer Network', source: 'proxifly' },
  { host: '103.161.17.223', port: 23579, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 2324, isp: 'BKSI', source: 'ps-elite' },
  { host: '49.0.26.95', port: 1080, countryCode: 'ID', country: 'Indonesia', city: 'Mojoagung', latencyMs: 2412, isp: 'SIMS Jabar Banten Medianet', source: 'ps-elite' },
  { host: '110.173.190.153', port: 8080, countryCode: 'IN', country: 'India', city: 'Noida', latencyMs: 2673, isp: 'PRIMENET', source: 'ps-elite' },
  { host: '194.224.186.253', port: 8000, countryCode: 'ES', country: 'Spain', city: 'Terrassa', latencyMs: 2910, isp: 'TDENET (Red de servicios IP)', source: 'proxifly' },
  { host: '43.156.236.238', port: 80, countryCode: 'SG', country: 'Singapore', city: 'Singapore', latencyMs: 2980, isp: 'Shenzhen Tencent Computer Systems Company Limited', source: 'proxifly' },
  { host: '126.209.53.120', port: 8082, countryCode: 'PH', country: 'Philippines', city: 'Manila', latencyMs: 3001, isp: 'Infinivan Incoporated', source: 'ps-ssl' },
  { host: '200.114.81.219', port: 8080, countryCode: 'AR', country: 'Argentina', city: 'Santa Rosa', latencyMs: 3010, isp: 'SIGOT ALEXIS RAUL (SPEED INTERNET)', source: 'monosans' },
  { host: '37.187.109.70', port: 10111, countryCode: 'FR', country: 'France', city: 'Roubaix', latencyMs: 3183, isp: 'OVH SAS', source: 'proxifly' },
  { host: '103.158.210.7', port: 8090, countryCode: 'ID', country: 'Indonesia', city: 'Babat', latencyMs: 3507, isp: 'DIGITNET', source: 'monosans' },
  { host: '213.136.94.22', port: 9213, countryCode: 'FR', country: 'France', city: 'Lauterbourg', latencyMs: 3610, isp: 'Contabo GmbH', source: 'proxifly' },
  { host: '38.76.251.238', port: 999, countryCode: 'DO', country: 'Dominican Republic', city: 'Santo Domingo Oeste', latencyMs: 3834, isp: 'Cogent Communications', source: 'ps-ssl' },
  { host: '102.244.78.61', port: 8085, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3843, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '103.161.17.223', port: 22402, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 3850, isp: 'BKSI', source: 'ps-elite' },
  { host: '102.244.78.61', port: 8086, countryCode: 'CM', country: 'Cameroon', city: 'Garoua', latencyMs: 3896, isp: 'Orange CAM INTERNET', source: 'ps-elite' },
  { host: '49.213.59.108', port: 8082, countryCode: 'ID', country: 'Indonesia', city: 'Bandaragung', latencyMs: 3897, isp: 'PT GUNUNG SUGIH BESAR NETWORK', source: 'proxifly' },
  { host: '103.161.17.223', port: 23206, countryCode: 'VN', country: 'Vietnam', city: 'Phúc Lai', latencyMs: 3925, isp: 'BKSI', source: 'ps-elite' },
  { host: '79.98.32.73', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Adana', latencyMs: 3977, isp: 'High Speed For Internet Services L.L.C', source: 'ps-ssl' },
  { host: '194.124.36.4', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Antakya', latencyMs: 4121, isp: 'High Speed Telekomunikasyon ve Hab. Hiz. Ltd. Sti.', source: 'proxifly' },
  { host: '164.77.99.83', port: 808, countryCode: 'CL', country: 'Chile', city: 'Las Condes', latencyMs: 4149, isp: 'Entel Chile S.A.', source: 'ps-elite' },
  { host: '212.125.21.189', port: 1453, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 4207, isp: 'TurkNet Iletisim Hizmetleri A.S.', source: 'proxifly' },
  { host: '77.108.53.117', port: 3128, countryCode: 'IT', country: 'Italy', city: 'Bene Vagienna', latencyMs: 4916, isp: 'BBBell s.r.l. - Telecommunication Services', source: 'proxifly' },
  { host: '153.56.247.168', port: 8080, countryCode: 'TR', country: 'Turkey', city: 'Kilis', latencyMs: 5766, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '129.205.200.212', port: 3128, countryCode: 'BW', country: 'Botswana', city: 'Gaborone', latencyMs: 5895, isp: 'BOTSWANA FIBRE NETWORKS (Proprietary) Limited', source: 'ps-ssl' },
  { host: '122.187.52.182', port: 8080, countryCode: 'IN', country: 'India', city: 'New Delhi', latencyMs: 5899, isp: 'BHARTI', source: 'ps-elite' },
  { host: '177.234.217.235', port: 999, countryCode: 'EC', country: 'Ecuador', city: 'Quito', latencyMs: 6228, isp: 'Ufinet Panama S.A.', source: 'ps-ssl' },
  { host: '45.238.56.249', port: 2010, countryCode: 'EC', country: 'Ecuador', city: 'Guayaquil', latencyMs: 6448, isp: 'Ufinet Panama S.A.', source: 'ps-ssl' },
  { host: '210.8.69.106', port: 808, countryCode: 'AU', country: 'Australia', city: 'Forest Lodge', latencyMs: 7046, isp: 'AAPT Limited', source: 'ps-all' },
  { host: '102.0.36.148', port: 8080, countryCode: 'KE', country: 'Kenya', city: 'Nairobi', latencyMs: 7859, isp: 'Airtel KE Mobile & Fixed Internet', source: 'ps-ssl' },
  { host: '193.33.157.24', port: 8080, countryCode: 'SY', country: 'Syria', city: 'Aleppo', latencyMs: 7917, isp: 'High Speed For Internet Services L.L.C', source: 'proxifly' },
  { host: '157.228.143.68', port: 8081, countryCode: 'FI', country: 'Finland', city: 'Helsinki', latencyMs: 9133, isp: 'Ihor Hosting LTD', source: 'ps-all' },
  { host: '194.105.85.19', port: 8080, countryCode: 'IT', country: 'Italy', city: 'Pagani', latencyMs: 12507, isp: 'Connectivia S.r.l', source: 'ps-ssl' },
  { host: '131.222.213.80', port: 8080, countryCode: 'TR', country: 'Türkiye', city: 'Istanbul', latencyMs: 12932, isp: 'E Sim international LLC', source: 'monosans' },
  { host: '190.96.1.172', port: 999, countryCode: 'CL', country: 'Chile', city: 'Santiago', latencyMs: 12998, isp: 'Manquehuenet', source: 'ps-ssl' },
  { host: '212.112.106.79', port: 3128, countryCode: 'KG', country: 'Kyrgyzstan', city: 'Bishkek', latencyMs: 14782, isp: 'AKNET Ltd.', source: 'ps-ssl' },
];
