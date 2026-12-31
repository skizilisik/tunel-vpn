'use strict';

/*
 * Tünel — Kişisel Proxy
 * Service worker (Manifest V3)
 *
 * Görevleri:
 *  - chrome.proxy ile Chrome trafiğini seçili HTTPS/SOCKS/HTTP proxy sunucusuna yönlendirmek
 *  - Proxy kimlik doğrulamasını (407) webRequest.onAuthRequired ile sessizce yanıtlamak
 *  - WebRTC sızıntısını engellemek ve bağlantı kesilince eski ayarı geri yüklemek
 *  - Bağlantıyı test etmek (çıkış IP / konum / gecikme) ve izlemek (watchdog + yedek sunucu)
 *  - Hazır ücretsiz proxy'leri otomatik yüklemek ve "Sunucuları Yenile" ile yeniden taramak
 *  - Tüm ayarları yalnızca chrome.storage.local içinde tutmak
 */

/* Ülke adları ve hazır proxy listesi (service worker'da importScripts senkron çalışır) */
if (typeof importScripts === 'function') {
  try {
    importScripts('countries.js', 'seed-nodes.js');
  } catch (_) {
    /* dosya yoksa ilgili bölümler boş listeyle çalışır */
  }
}

const DEFAULT_SETTINGS = {
  bypassList: ['localhost', '127.0.0.1', '<local>'],
  blockWebrtc: true,
  autoFailover: true,
  autoUpdateSeed: true,
  checkAppUpdates: true
};

const STORAGE_DEFAULTS = {
  nodes: [],
  selectedNodeId: null,
  connected: false,
  settings: DEFAULT_SETTINGS,
  prevWebrtcPolicy: null,
  lastExit: null,
  lastError: null,
  seededAt: null,
  seedVersion: null,
  autoUpdatedAt: null,
  autoOrigin: null,
  updateInfo: null,
  scan: null
};

const IP_CHECK_URL = 'https://api.ipify.org?format=json';
const IP_INFO_URL = 'https://ipwho.is/';
/* Proxy'nin HTTPS trafiğini kendi sertifikasıyla kesip kesmediğini (MITM) anlamak için
 * sertifika doğrulaması açık olan büyük sitelere istek atılır. Bu adresler CORS'a
 * takılmasın diye mode:'no-cors' kullanılır; sertifika geçersizse istek doğrudan reddedilir. */
const TLS_CHECK_URLS = [
  'https://www.google.com/generate_204',
  'https://www.cloudflare.com/cdn-cgi/trace'
];
const PROBE_TIMEOUT_MS = 7000;
const DETAILS_TIMEOUT_MS = 8000;
const WATCHDOG_ALARM = 'tunel-watchdog';
const ALLOWED_SCHEMES = ['https', 'http', 'socks5', 'socks4'];

/* Otomatik (ücretsiz) proxy davranışı */
const AUTO_PROBE_TIMEOUT_MS = 5000;        // alternatif otomatik proxy denemesi için zaman aşımı
const AUTO_CONNECT_FALLBACKS = 3;          // elle bağlanırken denenecek en fazla ek otomatik proxy
const WATCHDOG_FAILOVER_ATTEMPTS = 4;      // watchdog'un deneyeceği en fazla yedek sunucu
const WATCHDOG_PROBE_TIMEOUT_MS = 5000;
const SCAN_PROBE_TIMEOUT_MS = 4500;
const SCAN_MAX_CANDIDATES = 48;            // taranacak en fazla aday
const SCAN_MAX_RESULTS = 48;               // kaydedilecek en fazla çalışan proxy
const SCAN_MAX_PER_COUNTRY = 4;            // ülke başına en fazla proxy (çeşitlilik için)
const SCAN_STALE_MS = 45000;               // bu süredir güncellenmeyen "running" tarama ölü sayılır

/* GitHub üzerinden otomatik güncelleme (hazır proxy listesi ve sürüm denetimi) */
const GITHUB_REPO = 'skizilisik/tunel-vpn';
const GITHUB_RAW_BASE = 'https://raw.githubusercontent.com/' + GITHUB_REPO + '/main';
const REMOTE_SEED_URL = GITHUB_RAW_BASE + '/extension/seed-nodes.json';
const REMOTE_MANIFEST_URL = GITHUB_RAW_BASE + '/extension/manifest.json';
const GITHUB_LATEST_RELEASE_URL = 'https://api.github.com/repos/' + GITHUB_REPO + '/releases/latest';
const GITHUB_RELEASES_URL = 'https://github.com/' + GITHUB_REPO + '/releases';
const UPDATE_ALARM = 'tunel-update-check';
const UPDATE_INTERVAL_MIN = 360;           // 6 saatte bir
const UPDATE_STARTUP_THROTTLE_MS = 6 * 60 * 60 * 1000;
const REMOTE_SEED_MIN_VALID = 8;            // uzaktan gelen liste bundan azsa hatalı sayılır
const SCAN_SOURCES = [
  {
    name: 'ps-elite',
    url: 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=5000&ssl=yes&anonymity=elite',
    bonus: 1000,
    requireSsl: true
  },
  {
    name: 'ps-ssl',
    url: 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=5000&ssl=yes',
    bonus: 500,
    requireSsl: true
  },
  {
    name: 'ps-all',
    url: 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=6000',
    bonus: 50,
    requireSsl: false
  },
  {
    name: 'proxifly',
    url: 'https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/all/data.json',
    bonus: 250,
    requireSsl: false,
    parse(data) {
      const arr = Array.isArray(data) ? data : (data.proxies || []);
      return arr
        .filter((p) => p && p.protocol === 'http' && p.ip && p.port)
        .map((p) => ({
          ip: p.ip,
          port: p.port,
          ssl: !!p.https,
          anonymity: p.anonymity || '',
          cc: p.geolocation && p.geolocation.country ? String(p.geolocation.country) : '',
          score: Number(p.score) || 0
        }));
    }
  },
  {
    name: 'monosans',
    url: 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies.json',
    bonus: 220,
    requireSsl: false,
    parse(data) {
      const arr = Array.isArray(data) ? data : (data.proxies || []);
      return arr
        .filter((p) => p && p.protocol === 'http' && p.host && p.port)
        .map((p) => ({
          ip: p.host,
          port: p.port,
          ssl: false,
          anonymity: '',
          cc: p.geolocation && p.geolocation.country && p.geolocation.country.iso_code
            ? String(p.geolocation.country.iso_code)
            : '',
          score: Number(p.timeout) > 0 ? Math.max(0, 1000 - Number(p.timeout) * 1000) : 0
        }));
    }
  }
];
/* Taranan listelerde önce bu ülkelerin adayları denenir */
const SCAN_PRIORITY_COUNTRIES = [
  'TR', 'DE', 'NL', 'GB', 'FR', 'US', 'CA', 'CH', 'AT', 'SE', 'PL', 'ES',
  'IT', 'BE', 'NO', 'DK', 'FI', 'CZ', 'RO', 'UA', 'JP', 'SG', 'AU', 'HK',
  'KR', 'IN', 'BR', 'MX', 'AR', 'ZA', 'AE', 'IL', 'PT', 'IE', 'GR', 'RU', 'KZ'
];

let probeInFlight = false;
let scanRunning = false;
let scanAbort = false;
let connectInFlight = false;
let seedTask = null;
let opSeq = 0;

/* ------------------------------------------------------------------ */
/* Yardımcılar                                                         */
/* ------------------------------------------------------------------ */

function newId() {
  try {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
  } catch (_) {
    /* yoksay */
  }
  return 'n-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 10);
}

function normalizeScheme(value) {
  const s = String(value || '').toLowerCase();
  return ALLOWED_SCHEMES.includes(s) ? s : 'https';
}

function countryName(code, fallback) {
  if (typeof tunelCountryName === 'function') return tunelCountryName(code, fallback);
  return String(fallback || code || '').trim();
}

function autoNodeName(countryCode, country, city, fallbackHost) {
  const name = countryName(countryCode, country);
  const c = String(city || '').trim();
  if (!name && !c) return String(fallbackHost || 'Proxy').slice(0, 80);
  return (name && c ? name + ' — ' + c : (name || c)).slice(0, 80);
}

function autoNodeId(host, port) {
  return 'auto-' + String(host).replace(/[^a-zA-Z0-9.-]/g, '_') + '-' + Number(port);
}

function latencyOf(node) {
  return node && typeof node.latencyMs === 'number' && isFinite(node.latencyMs) ? node.latencyMs : 1e9;
}

function byLatency(a, b) {
  return latencyOf(a) - latencyOf(b);
}

/**
 * Kullanıcının yapıştırdığı adresi ayrıştırır:
 *   "https://vpn.ornek.com:8443/yol?x=1"  ->  { host: "vpn.ornek.com", port: 8443 }
 *   "kullanici:sifre@vpn.ornek.com"       ->  { host: "vpn.ornek.com", port: null }
 *   "vpn.ornek.com"                       ->  { host: "vpn.ornek.com", port: null }
 * Port adresin içinde yoksa port null döner (formdaki/verideki port kullanılır).
 */
function parseHostInput(value) {
  let host = String(value || '').trim();
  host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
  host = host.replace(/[/?#].*$/, '');
  if (host.includes('@')) host = host.slice(host.lastIndexOf('@') + 1);

  let port = null;
  const m = /^([^:]+):(\d{1,5})$/.exec(host);
  if (m) {
    const p = Number(m[2]);
    if (Number.isInteger(p) && p >= 1 && p <= 65535) {
      host = m[1];
      port = p;
    }
  }
  return { host, port };
}

function isValidPort(port) {
  return Number.isInteger(port) && port >= 1 && port <= 65535;
}

function normalizeNode(input, forceNewId) {
  if (!input || typeof input !== 'object') return null;

  // Kullanıcı "https://ornek.com:8443/" gibi yapıştırdıysa temizle
  const parsed = parseHostInput(input.host);
  const host = parsed.host;

  // Adresin içinde geçerli bir port varsa (ör. "ornek.com:8443") o kullanılır
  const port = isValidPort(parsed.port) ? parsed.port : Number(input.port);
  const name = String(input.name || '').trim() || host;

  if (!host || /[\s/:?#@]/.test(host)) return null;
  if (!isValidPort(port)) return null;

  const username = String(input.username || '').trim();
  const password = username ? String(input.password || '') : '';

  let id;
  if (!forceNewId && typeof input.id === 'string' && input.id.trim()) {
    id = input.id.trim();
  } else {
    id = newId();
  }

  const node = {
    id,
    name: name.slice(0, 80),
    host,
    port,
    scheme: normalizeScheme(input.scheme),
    username: username.slice(0, 120),
    password: password.slice(0, 256)
  };

  // Otomatik (ücretsiz liste) proxy meta verileri
  if (input.auto === true) {
    node.auto = true;
    const cc = String(input.countryCode || '').trim().toUpperCase();
    node.countryCode = /^[A-Z]{2}$/.test(cc) ? cc : '';
    node.country = String(input.country || '').trim().slice(0, 60);
    node.city = String(input.city || '').trim().slice(0, 60);
    node.isp = String(input.isp || '').trim().slice(0, 80);
    node.source = String(input.source || '').trim().slice(0, 40);
    const lat = Number(input.latencyMs);
    node.latencyMs = Number.isFinite(lat) && lat >= 0 && lat < 60000 ? Math.round(lat) : null;
  }

  return node;
}

function normalizeSettings(input) {
  const s = input && typeof input === 'object' ? input : {};
  const rawBypass = Array.isArray(s.bypassList) ? s.bypassList : DEFAULT_SETTINGS.bypassList;
  const bypassList = [...new Set(
    rawBypass.map((x) => String(x || '').trim()).filter(Boolean)
  )].slice(0, 200);

  return {
    bypassList,
    blockWebrtc: s.blockWebrtc !== false,
    autoFailover: s.autoFailover !== false,
    autoUpdateSeed: s.autoUpdateSeed !== false,
    checkAppUpdates: s.checkAppUpdates !== false
  };
}

async function getState() {
  const raw = await chrome.storage.local.get(STORAGE_DEFAULTS);
  let scan = raw.scan && typeof raw.scan === 'object' ? raw.scan : null;
  if (scan && scan.running && Date.now() - Number(scan.updatedAt || 0) > SCAN_STALE_MS) {
    scan = null; // service worker yarıda kalmış; tarama ölü sayılır
  }
  return {
    nodes: Array.isArray(raw.nodes) ? raw.nodes : [],
    selectedNodeId: raw.selectedNodeId || null,
    connected: !!raw.connected,
    settings: { ...DEFAULT_SETTINGS, ...(raw.settings && typeof raw.settings === 'object' ? raw.settings : {}) },
    prevWebrtcPolicy: raw.prevWebrtcPolicy ?? null,
    lastExit: raw.lastExit || null,
    lastError: raw.lastError || null,
    seedVersion: raw.seedVersion || null,
    seededAt: raw.seededAt || null,
    autoUpdatedAt: raw.autoUpdatedAt || null,
    autoOrigin: raw.autoOrigin || null,
    updateInfo: raw.updateInfo && typeof raw.updateInfo === 'object' ? raw.updateInfo : null,
    scan
  };
}

async function setState(patch) {
  await chrome.storage.local.set(patch);
}

/* ------------------------------------------------------------------ */
/* Chrome API sarmalayıcıları (callback -> Promise)                    */
/* ------------------------------------------------------------------ */

function proxySet(details) {
  return new Promise((resolve, reject) => {
    chrome.proxy.settings.set(details, () => {
      const err = chrome.runtime.lastError;
      if (err) reject(new Error(err.message));
      else resolve();
    });
  });
}

function proxyClear(details) {
  return new Promise((resolve, reject) => {
    chrome.proxy.settings.clear(details, () => {
      const err = chrome.runtime.lastError;
      if (err) reject(new Error(err.message));
      else resolve();
    });
  });
}

function webrtcGet() {
  return new Promise((resolve, reject) => {
    chrome.privacy.network.webRTCIPHandlingPolicy.get({}, (details) => {
      const err = chrome.runtime.lastError;
      if (err) reject(new Error(err.message));
      else resolve(details);
    });
  });
}

function webrtcSet(value) {
  return new Promise((resolve, reject) => {
    chrome.privacy.network.webRTCIPHandlingPolicy.set({ value, scope: 'regular' }, () => {
      const err = chrome.runtime.lastError;
      if (err) reject(new Error(err.message));
      else resolve();
    });
  });
}

async function safeClearProxy() {
  try {
    await proxyClear({ scope: 'regular' });
  } catch (_) {
    /* yoksay */
  }
}

async function setBadge(mode) {
  let text = '';
  let color = '#64748b';
  let title = 'Tünel — Bağlı değil';

  if (mode === 'connected') {
    text = 'ON';
    color = '#059669';
    title = 'Tünel — Bağlı';
  } else if (mode === 'error') {
    text = '!';
    color = '#dc2626';
    title = 'Tünel — Bağlantı sorunu';
  } else if (mode === 'connecting') {
    text = '…';
    color = '#d97706';
    title = 'Tünel — Bağlanıyor';
  }

  try {
    await chrome.action.setBadgeText({ text });
    await chrome.action.setBadgeBackgroundColor({ color });
    await chrome.action.setTitle({ title });
  } catch (_) {
    /* yoksay */
  }
}

/* ------------------------------------------------------------------ */
/* Proxy + WebRTC uygulama                                             */
/* ------------------------------------------------------------------ */

async function applyProxy(node, settings) {
  const bypassList = (Array.isArray(settings.bypassList) ? settings.bypassList : [])
    .map((x) => String(x || '').trim())
    .filter(Boolean);

  const scheme = normalizeScheme(node.scheme);
  await proxySet({
    value: {
      mode: 'fixed_servers',
      rules: {
        singleProxy: { scheme, host: String(node.host), port: Number(node.port) },
        bypassList
      }
    },
    scope: 'regular'
  });
}

/**
 * WebRTC'yi yalnızca proxy üzerinden UDP'ye izin verecek şekilde ayarlar.
 * İlk çağrıda mevcut politikayı yedekler; bağlantı kesilince geri yüklenir.
 */
async function enableWebrtcBlock(state) {
  let savedNow = false;
  try {
    if (!state.prevWebrtcPolicy) {
      const current = await webrtcGet();
      const prev = (current && current.value) || 'default';
      await setState({ prevWebrtcPolicy: prev });
      state.prevWebrtcPolicy = prev;
      savedNow = true;
    }
    await webrtcSet('disable_non_proxied_udp');
    return true;
  } catch (_) {
    if (savedNow) {
      await setState({ prevWebrtcPolicy: null });
      state.prevWebrtcPolicy = null;
    }
    return false;
  }
}

async function restoreWebrtc(state) {
  if (!state.prevWebrtcPolicy) return;
  try {
    await webrtcSet(state.prevWebrtcPolicy);
  } catch (_) {
    /* yoksay */
  }
  await setState({ prevWebrtcPolicy: null });
  state.prevWebrtcPolicy = null;
}

/* ------------------------------------------------------------------ */
/* Ağ testleri                                                         */
/* ------------------------------------------------------------------ */

async function fetchJson(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function friendlyNetworkError(err) {
  if (err && err.name === 'AbortError') {
    return 'Zaman aşımı. Sunucu yanıt vermiyor veya ağ bağlantınız yok.';
  }
  return 'Sunucuya ulaşılamadı. Adres, port, kullanıcı adı/şifre ve güvenlik duvarı ayarlarını kontrol edin.';
}

async function probeExit(timeoutMs) {
  const started = Date.now();
  const data = await fetchJson(IP_CHECK_URL, timeoutMs || PROBE_TIMEOUT_MS);
  if (!data || !data.ip) throw new Error('IP adresi alınamadı');
  return { ip: String(data.ip), ms: Date.now() - started };
}

async function tlsCheckOne(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const sep = url.indexOf('?') === -1 ? '?' : '&';
  try {
    const res = await fetch(url + sep + '_tunel=' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), {
      method: 'GET',
      mode: 'no-cors',
      cache: 'no-store',
      credentials: 'omit',
      redirect: 'follow',
      signal: controller.signal
    });
    return !!(res && (res.type === 'opaque' || res.ok || res.status === 204 || res.status === 200));
  } catch (_) {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

/** Proxy üzerinden büyük bir HTTPS sitesine sertifika doğrulamasıyla ulaşılabiliyor mu?
 *  Araya girip kendi (güvenilmeyen) sertifikasını sunan proxy'lerde fetch hata verir. */
async function checkTlsIntegrity(timeoutMs) {
  const t = timeoutMs || PROBE_TIMEOUT_MS;
  const results = await Promise.all(TLS_CHECK_URLS.map((u) => tlsCheckOne(u, t)));
  return results.some(Boolean);
}

async function probeExitSafe(timeoutMs) {
  const t = timeoutMs || PROBE_TIMEOUT_MS;
  try {
    const data = await probeExit(t);
    const tlsOk = await checkTlsIntegrity(t);
    if (!tlsOk) {
      return {
        ok: false,
        tlsError: true,
        error: 'Bu proxy HTTPS trafiğine müdahale ediyor (güvenilmeyen sertifika). Güvenli olmadığı için kullanılmadı.'
      };
    }
    return { ok: true, ip: data.ip, ms: data.ms };
  } catch (err) {
    return { ok: false, error: friendlyNetworkError(err) };
  }
}

async function probeDetails() {
  const started = Date.now();
  const data = await fetchJson(IP_INFO_URL, DETAILS_TIMEOUT_MS);
  if (!data || data.success === false || !data.ip) {
    throw new Error((data && data.message) || 'Konum bilgisi alınamadı');
  }
  return {
    ip: String(data.ip),
    country: data.country ? String(data.country) : '',
    countryCode: data.country_code ? String(data.country_code) : '',
    city: data.city ? String(data.city) : '',
    isp: data.connection && (data.connection.isp || data.connection.org)
      ? String(data.connection.isp || data.connection.org)
      : '',
    latencyMs: Date.now() - started,
    checkedAt: Date.now()
  };
}

async function runTest() {
  const started = Date.now();
  try {
    return { ok: true, exit: await probeDetails() };
  } catch (_) {
    // Konum servisi çalışmıyorsa en azından IP'yi ipify üzerinden al
    try {
      const { ip } = await probeExit();
      return {
        ok: true,
        exit: {
          ip,
          country: '',
          countryCode: '',
          city: '',
          isp: '',
          latencyMs: Date.now() - started,
          checkedAt: Date.now()
        }
      };
    } catch (err) {
      return { ok: false, error: friendlyNetworkError(err) };
    }
  }
}

/* ------------------------------------------------------------------ */
/* Proxy kimlik doğrulaması                                            */
/* ------------------------------------------------------------------ */

async function handleAuthRequired(details) {
  if (!details || !details.isProxy) return {};
  const challenger = details.challenger || {};
  const host = String(challenger.host || '').toLowerCase();
  const port = Number(challenger.port || 0);
  if (!host) return {};

  const state = await getState();
  const matches = (n) =>
    String(n.host || '').toLowerCase() === host && (!port || Number(n.port) === port);

  const current = state.nodes.find((n) => n.id === state.selectedNodeId);
  const node = (current && matches(current)) ? current : state.nodes.find(matches);
  if (!node || !node.username) return {};

  return {
    authCredentials: {
      username: String(node.username),
      password: String(node.password || '')
    }
  };
}

/* ------------------------------------------------------------------ */
/* Hazır (ücretsiz) proxy listesi: yükleme, tarama                     */
/* ------------------------------------------------------------------ */

function buildSeedNodes() {
  const seed = Array.isArray(self.TUNEL_SEED) ? self.TUNEL_SEED : [];
  return nodesFromSeedList(seed).sort(byLatency);
}

/**
 * Hazır proxy listesini düğümlere ekler.
 *  - force=false: yalnızca kullanıcı hiç sunucu eklememişse ve daha önce tohumlanmadıysa
 *  - force=true : mevcut otomatik düğümleri yenileriyle değiştirir, elle eklenenlere dokunmaz
 */
function applySeed(force) {
  if (force) return doApplySeed(true);
  if (seedTask) return seedTask;
  seedTask = doApplySeed(false).then(
    (result) => { seedTask = null; return result; },
    (err) => { seedTask = null; throw err; }
  );
  return seedTask;
}

/**
 * Service worker her uyandığında (kurulum/güncelleme olayı gelmemiş olabilir):
 *  - kullanıcının hiç sunucusu yoksa ve daha önce tohumlama yapılmadıysa hazır listeyi yükler,
 *  - eklentiyle birlikte yeni bir tohum listesi geldiyse (seedVersion değiştiyse) eski hazır
 *    proxy'leri yenileriyle değiştirir; elle eklenen sunuculara ve kullanıcının kendi
 *    taramasıyla bulduğu listeye (autoOrigin='scan') dokunmaz.
 */
async function syncSeedOnBoot() {
  try {
    const raw = await chrome.storage.local.get({ nodes: [], seededAt: null, seedVersion: null, autoOrigin: null });
    const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
    const cur = (self.TUNEL_SEED_META && self.TUNEL_SEED_META.generatedAt) || null;
    if (!raw.seededAt && nodes.length === 0) {
      await applySeed(false);
      return;
    }
    if (!cur) return;
    const hasAuto = nodes.some((n) => n.auto);
    if (!hasAuto) {
      // Yalnızca elle eklenen sunucular var: hazır proxy'leri zorla ekleme, sürümü işaretle
      if (raw.seedVersion !== cur) await chrome.storage.local.set({ seedVersion: cur });
      return;
    }
    if (raw.autoOrigin === 'scan') {
      // Kullanıcı eklenti içinden tarama yapmış: onun listesi korunur, sürüm yalnızca işaretlenir
      if (raw.seedVersion !== cur) await chrome.storage.local.set({ seedVersion: cur });
      return;
    }
    // GitHub'dan gelen uzak liste daha yeniyse (sürüm zaman damgası) yerleşik tohumla DÜŞÜRME.
    // Yalnızca yerleşik tohumun sürümü kayıtlı sürümden daha yeniyse (eklenti güncellemesi) tazele.
    if (raw.seedVersion && cur <= raw.seedVersion) return;
    await applySeed(true);
  } catch (_) {
    /* yoksay */
  }
}

async function doApplySeed(force) {
  const raw = await chrome.storage.local.get({ nodes: [], selectedNodeId: null, seededAt: null });
  const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  if (!force && (raw.seededAt || nodes.length > 0)) {
    return { ok: true, seeded: 0, state: await getState() };
  }

  const seedNodes = buildSeedNodes();
  if (!seedNodes.length) return { ok: false, seeded: 0, error: 'Hazır sunucu listesi boş.' };

  const manual = nodes.filter((n) => !n.auto);
  const manualKeys = new Set(manual.map((n) => n.host.toLowerCase() + ':' + n.port));
  const autos = seedNodes.filter((n) => !manualKeys.has(n.host.toLowerCase() + ':' + n.port));
  const merged = [...manual, ...autos];

  let selectedNodeId = merged.some((n) => n.id === raw.selectedNodeId) ? raw.selectedNodeId : null;
  if (!selectedNodeId) {
    const best = autos.slice().sort(byLatency)[0] || manual[0] || null;
    selectedNodeId = best ? best.id : null;
  }

  const now = Date.now();
  await setState({
    nodes: merged,
    selectedNodeId,
    seededAt: raw.seededAt || now,
    autoUpdatedAt: now,
    autoOrigin: 'seed',
    seedVersion: (self.TUNEL_SEED_META && self.TUNEL_SEED_META.generatedAt) || null
  });
  return { ok: true, seeded: autos.length, state: await getState() };
}

async function isScanActive() {
  if (scanRunning) return true;
  const raw = await chrome.storage.local.get({ scan: null });
  const s = raw.scan;
  return !!(s && s.running && Date.now() - Number(s.updatedAt || 0) < SCAN_STALE_MS);
}

async function setScan(patch) {
  const cur = (await chrome.storage.local.get({ scan: null })).scan || {};
  const next = { ...cur, ...patch, updatedAt: Date.now() };
  await chrome.storage.local.set({ scan: next });
  return next;
}

async function mapLimit(items, limit, fn) {
  let idx = 0;
  const workers = [];
  const count = Math.min(limit, items.length);
  for (let w = 0; w < count; w++) {
    workers.push((async () => {
      while (idx < items.length) {
        const i = idx++;
        await fn(items[i], i);
      }
    })());
  }
  await Promise.all(workers);
}

function scanCountryBonus(cc) {
  const i = SCAN_PRIORITY_COUNTRIES.indexOf(String(cc || '').toUpperCase());
  if (i < 0) return 0;
  return i < 12 ? 300 : 120;
}

/** Taranacak adayları toplar: mevcut otomatik düğümler + genel listeler (ülke öncelikli). */
async function fetchScanCandidates() {
  const state = await getState();
  const seen = new Set();
  const candidates = [];

  function add(host, port, cc, source, score) {
    const h = String(host || '').trim();
    const p = Number(port);
    if (!h || /[\s/:?#@]/.test(h) || !isValidPort(p)) return;
    const key = h.toLowerCase() + ':' + p;
    if (seen.has(key)) return;
    seen.add(key);
    candidates.push({ host: h, port: p, listedCC: String(cc || '').toUpperCase(), source, score });
  }

  // 1) Eldeki otomatik proxy'ler yeniden denenir (çalışıyorlarsa listede kalsınlar)
  for (const n of state.nodes) {
    if (n.auto) add(n.host, n.port, n.countryCode, 'retest', 900 + scanCountryBonus(n.countryCode));
  }

  // 2) Genel listeler paralel indirilir; biri başarısız olursa diğerleriyle devam edilir
  const fetched = await Promise.all(SCAN_SOURCES.map(async (src) => {
    try {
      return { src, data: await fetchJson(src.url, 12000) };
    } catch (_) {
      return null;
    }
  }));

  for (const item of fetched) {
    if (!item || !item.data) continue;
    const src = item.src;
    let entries = [];
    if (typeof src.parse === 'function') {
      entries = src.parse(item.data);
    } else {
      entries = (Array.isArray(item.data.proxies) ? item.data.proxies : [])
        .filter((p) => p && p.ip && p.port)
        .map((p) => ({
          ip: p.ip,
          port: p.port,
          ssl: !!p.ssl,
          anonymity: p.anonymity || '',
          cc: p.ip_data && p.ip_data.countryCode ? String(p.ip_data.countryCode) : '',
          uptime: Number(p.uptime) || 0,
          hosting: p.ip_data && p.ip_data.hosting === true ? -150 : 0,
          score: 0
        }));
    }
    for (const p of entries) {
      if (!p || !p.ip || !p.port) continue;
      if (src.requireSsl && !p.ssl) continue;
      const cc = String(p.cc || '').toUpperCase();
      const score = src.bonus + (p.uptime || 0) + (p.hosting || 0) + (p.score || 0) + (p.anonymity === 'elite' ? 100 : 0) + scanCountryBonus(cc);
      add(p.ip, p.port, cc, src.name, score);
    }
  }

  // 3) Elle eklenen sunucular taranmaz
  const manualKeys = new Set(
    state.nodes.filter((n) => !n.auto).map((n) => n.host.toLowerCase() + ':' + n.port)
  );
  return candidates
    .filter((c) => !manualKeys.has(c.host.toLowerCase() + ':' + c.port))
    .sort((a, b) => b.score - a.score)
    .slice(0, SCAN_MAX_CANDIDATES);
}

async function lookupGeo(ip) {
  try {
    const data = await fetchJson(IP_INFO_URL + encodeURIComponent(ip), 6000);
    if (!data || data.success === false) return null;
    return {
      countryCode: data.country_code ? String(data.country_code).toUpperCase() : '',
      country: data.country ? String(data.country) : '',
      city: data.city ? String(data.city) : '',
      isp: data.connection && (data.connection.isp || data.connection.org)
        ? String(data.connection.isp || data.connection.org)
        : ''
    };
  } catch (_) {
    return null;
  }
}

async function runScan(initial) {
  let scan = initial;
  try {
    const state = await getState();
    const candidates = await fetchScanCandidates();
    if (!candidates.length) {
      await setScan({
        running: false,
        phase: 'error',
        finishedAt: Date.now(),
        error: 'Proxy listelerine ulaşılamadı. İnternet bağlantınızı kontrol edip tekrar deneyin.'
      });
      return;
    }

    scan = await setScan({ phase: 'test', total: candidates.length, tested: 0, found: 0, error: null });

    const passed = [];
    for (let i = 0; i < candidates.length; i++) {
      if (scanAbort) break;
      const c = candidates[i];
      try {
        await applyProxy({ host: c.host, port: c.port, scheme: 'http' }, state.settings);
      } catch (_) {
        scan = await setScan({ tested: i + 1 });
        continue;
      }
      const probe = await probeExitSafe(SCAN_PROBE_TIMEOUT_MS);
      if (probe.ok) {
        passed.push({
          host: c.host,
          port: c.port,
          exitIp: probe.ip,
          latencyMs: probe.ms,
          listedCC: c.listedCC,
          source: c.source
        });
      }
      scan = await setScan({ tested: i + 1, found: passed.length });
    }

    // Tarama boyunca bağlı değildik; proxy'yi temiz bırak
    await safeClearProxy();

    if (!passed.length) {
      await setScan({
        running: false,
        phase: 'error',
        finishedAt: Date.now(),
        cancelled: !!scanAbort,
        error: scanAbort
          ? 'Tarama iptal edildi.'
          : 'Çalışan proxy bulunamadı; mevcut listeniz korundu. Biraz sonra tekrar deneyin.'
      });
      return;
    }

    // Çıkış IP'lerinin gerçek konumu (en fazla 4 paralel istek)
    scan = await setScan({ phase: 'geo', found: passed.length, geoDone: 0 });
    let geoDone = 0;
    await mapLimit(passed, 4, async (item) => {
      item.geo = await lookupGeo(item.exitIp);
      geoDone++;
      scan = await setScan({ geoDone });
    });

    let fresh = passed.map((item) => {
      const g = item.geo || {};
      const cc = g.countryCode || item.listedCC || '';
      return normalizeNode({
        id: autoNodeId(item.host, item.port),
        host: item.host,
        port: item.port,
        scheme: 'http',
        auto: true,
        name: autoNodeName(cc, g.country, g.city, item.host),
        countryCode: cc,
        country: g.country || '',
        city: g.city || '',
        isp: g.isp || '',
        latencyMs: item.latencyMs,
        source: item.source
      }, false);
    }).filter(Boolean);

    fresh.sort(byLatency);
    const perCountry = new Map();
    const kept = [];
    for (const n of fresh) {
      const cc = n.countryCode || '??';
      const cnt = perCountry.get(cc) || 0;
      if (cnt >= SCAN_MAX_PER_COUNTRY) continue;
      perCountry.set(cc, cnt + 1);
      kept.push(n);
      if (kept.length >= SCAN_MAX_RESULTS) break;
    }

    const manual = state.nodes.filter((n) => !n.auto);
    const manualKeys = new Set(manual.map((n) => n.host.toLowerCase() + ':' + n.port));
    const autoNodes = kept.filter((n) => !manualKeys.has(n.host.toLowerCase() + ':' + n.port));
    const nodes = [...manual, ...autoNodes];

    // Seçimi koru: eski seçili hâlâ çalışıyorsa kalsın; değilse aynı ülkeden ya da en hızlısı seçilir
    const prevNode = state.nodes.find((n) => n.id === state.selectedNodeId) || null;
    let selectedNodeId = nodes.some((n) => n.id === state.selectedNodeId) ? state.selectedNodeId : null;
    if (!selectedNodeId) {
      let pick = null;
      if (prevNode && prevNode.auto && prevNode.countryCode) {
        pick = autoNodes.filter((n) => n.countryCode === prevNode.countryCode).sort(byLatency)[0] || null;
      }
      if (!pick) pick = autoNodes.slice().sort(byLatency)[0] || manual[0] || null;
      selectedNodeId = pick ? pick.id : null;
    }

    const now = Date.now();
    const finalScan = {
      ...scan,
      running: false,
      phase: 'done',
      finishedAt: now,
      updatedAt: now,
      cancelled: !!scanAbort,
      tested: candidates.length,
      total: candidates.length,
      found: kept.length,
      error: null
    };
    await setState({ nodes, selectedNodeId, autoUpdatedAt: now, autoOrigin: 'scan', scan: finalScan });
  } catch (err) {
    try {
      await safeClearProxy();
    } catch (_) {
      /* yoksay */
    }
    try {
      await setScan({
        running: false,
        phase: 'error',
        finishedAt: Date.now(),
        error: 'Tarama sırasında hata oluştu: ' + (err && err.message ? err.message : String(err))
      });
    } catch (_) {
      /* yoksay */
    }
  } finally {
    scanRunning = false;
  }
}

async function startRefresh() {
  const stored = await chrome.storage.local.get({ scan: null, connected: false });
  const current = stored.scan && typeof stored.scan === 'object' ? stored.scan : null;
  if (await isScanActive()) {
    return { ok: true, started: false, scan: current, state: await getState() };
  }
  if (stored.connected) {
    return { ok: false, error: 'Sunucuları yenilemek için önce bağlantıyı kesin.' };
  }
  if (probeInFlight) {
    return { ok: false, error: 'Bağlantı denetimi sürüyor; birkaç saniye sonra tekrar deneyin.' };
  }

  opSeq++;
  scanRunning = true;
  scanAbort = false;
  const now = Date.now();
  const initial = {
    running: true,
    startedAt: now,
    updatedAt: now,
    phase: 'fetch',
    tested: 0,
    total: 0,
    found: 0,
    geoDone: 0,
    error: null,
    cancelled: false
  };
  await setState({ scan: initial });
  runScan(initial);
  return { ok: true, started: true, scan: initial, state: await getState() };
}

async function cancelRefresh() {
  scanAbort = true;
  const raw = await chrome.storage.local.get({ scan: null });
  if (raw.scan && raw.scan.running) {
    await setState({ scan: { ...raw.scan, cancelling: true, updatedAt: Date.now() } });
  }
  return { ok: true, state: await getState() };
}

/* ------------------------------------------------------------------ */
/* Watchdog                                                            */
/* ------------------------------------------------------------------ */

function ensureWatchdog() {
  try {
    chrome.alarms.create(WATCHDOG_ALARM, { periodInMinutes: 1 });
  } catch (_) {
    /* yoksay */
  }
}

function clearWatchdog() {
  try {
    chrome.alarms.clear(WATCHDOG_ALARM);
  } catch (_) {
    /* yoksay */
  }
}

/**
 * Yedek sunucu deneme sırası: önce mevcut sunucuyla aynı türden (otomatik/elle) ve
 * (otomatikse) aynı ülkeden olanlar, sonra diğer otomatikler (gecikmeye göre), en son elle eklenenler.
 */
function failoverCandidates(state, current, limit) {
  const others = state.nodes.filter((n) => n.id !== current.id);
  const isAuto = !!current.auto;
  const rankOf = (n) => {
    if (!!n.auto === isAuto) {
      if (isAuto && current.countryCode && n.countryCode === current.countryCode) return 0;
      return 1;
    }
    return 2;
  };
  const indexed = others.map((n, i) => ({ n, i, rank: rankOf(n) }));
  indexed.sort((a, b) => {
    if (a.rank !== b.rank) return a.rank - b.rank;
    if (isAuto) return byLatency(a.n, b.n) || a.i - b.i;
    return a.i - b.i; // elle eklenenlerde liste sırası korunur
  });
  return indexed.slice(0, limit).map((x) => x.n);
}

async function onWatchdog() {
  if (probeInFlight || connectInFlight) return;
  probeInFlight = true;
  const seq = opSeq;
  const stillCurrent = () => seq === opSeq && !connectInFlight && !scanRunning;
  try {
    const state = await getState();
    if (!state.connected) {
      clearWatchdog();
      await setBadge('off');
      return;
    }

    const current = state.nodes.find((n) => n.id === state.selectedNodeId);
    if (!current) {
      await hardResetConnection();
      return;
    }

    const first = await probeExitSafe();
    if (!stillCurrent()) return;
    if (first.ok) {
      await setState({
        lastError: null,
        lastExit: { ip: first.ip, checkedAt: Date.now() }
      });
      await setBadge('connected');
      return;
    }

    // Yedek sunucu denemesi (sınırlı sayıda; önce aynı ülke/tür)
    let failover = null;
    if (state.settings.autoFailover && state.nodes.length > 1) {
      for (const candidate of failoverCandidates(state, current, WATCHDOG_FAILOVER_ATTEMPTS)) {
        if (!stillCurrent()) return;
        try {
          await applyProxy(candidate, state.settings);
        } catch (_) {
          continue;
        }
        if (!stillCurrent()) return;
        const probe = await probeExitSafe(WATCHDOG_PROBE_TIMEOUT_MS);
        if (!stillCurrent()) return;
        if (probe.ok) {
          failover = { node: candidate, ip: probe.ip };
          break;
        }
      }
    }
    if (!stillCurrent()) return;

    if (failover) {
      await setState({
        selectedNodeId: failover.node.id,
        connected: true,
        lastError: null,
        lastExit: { ip: failover.ip, checkedAt: Date.now() }
      });
      await setBadge('connected');
      return;
    }

    // Çalışan alternatif yok: önceki sunucuyu geri uygula, hatayı işaretle
    try {
      await applyProxy(current, state.settings);
    } catch (_) {
      /* yoksay */
    }
    await setState({
      lastError: 'Bağlantı doğrulanamadı. Sunucuya ulaşılamıyor olabilir.'
    });
    await setBadge('error');
  } finally {
    probeInFlight = false;
  }
}

/* ------------------------------------------------------------------ */
/* GitHub üzerinden otomatik güncelleme (hazır proxy listesi + sürüm)  */
/* ------------------------------------------------------------------ */

function compareVersions(a, b) {
  const pa = String(a || '0').split('.').map((x) => parseInt(x, 10) || 0);
  const pb = String(b || '0').split('.').map((x) => parseInt(x, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const x = pa[i] || 0;
    const y = pb[i] || 0;
    if (x > y) return 1;
    if (x < y) return -1;
  }
  return 0;
}

async function fetchRemoteJson(url, timeoutMs) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs || 10000);
  try {
    const res = await fetch(url, {
      method: 'GET',
      cache: 'no-store',
      credentials: 'omit',
      signal: controller.signal,
      headers: { Accept: 'application/json' }
    });
    if (!res.ok) throw new Error('HTTP ' + res.status);
    return await res.json();
  } finally {
    clearTimeout(timer);
  }
}

function validateRemoteSeed(data) {
  if (!data || typeof data !== 'object') return null;
  const list = Array.isArray(data.proxies) ? data.proxies
    : Array.isArray(data.nodes) ? data.nodes
      : Array.isArray(data) ? data : null;
  if (!list || list.length < REMOTE_SEED_MIN_VALID) return null;
  const proxies = [];
  const seen = new Set();
  for (const p of list) {
    if (!p || !p.host || !p.port) continue;
    const port = Number(p.port);
    if (!isValidPort(port)) continue;
    const host = String(p.host).trim();
    if (/[\s/:?#@]/.test(host)) continue;
    const key = host.toLowerCase() + ':' + port;
    if (seen.has(key)) continue;
    seen.add(key);
    proxies.push({
      host,
      port,
      countryCode: String(p.countryCode || '').toUpperCase().slice(0, 2),
      country: p.country ? String(p.country) : '',
      city: p.city ? String(p.city) : '',
      isp: p.isp ? String(p.isp) : '',
      latencyMs: Number(p.latencyMs) || null,
      source: p.source ? String(p.source) : 'github-seed'
    });
  }
  if (proxies.length < REMOTE_SEED_MIN_VALID) return null;
  return { generatedAt: String(data.generatedAt || data.version || ''), proxies };
}

function nodesFromSeedList(list) {
  const out = [];
  const seen = new Set();
  for (const item of list) {
    if (!item) continue;
    const node = normalizeNode({
      id: autoNodeId(item.host, item.port),
      host: item.host,
      port: item.port,
      scheme: item.scheme || 'http',
      auto: true,
      name: item.name || autoNodeName(item.countryCode, item.country, item.city, item.host),
      countryCode: item.countryCode,
      country: item.country,
      city: item.city,
      isp: item.isp,
      latencyMs: item.latencyMs,
      source: item.source || 'seed'
    }, false);
    if (!node || seen.has(node.id)) continue;
    seen.add(node.id);
    out.push(node);
  }
  return out;
}

async function getUpdateInfo() {
  const raw = await chrome.storage.local.get({ updateInfo: null });
  return raw.updateInfo && typeof raw.updateInfo === 'object'
    ? raw.updateInfo
    : { seed: null, app: null };
}

async function saveUpdateInfo(patch) {
  const cur = await getUpdateInfo();
  const next = {
    seed: cur.seed || null,
    app: cur.app || null,
    ...patch
  };
  await chrome.storage.local.set({ updateInfo: next });
  return next;
}

/** GitHub'dan gelen hazır proxy listesini uygular (elle eklenenler ve seçim korunur). */
async function applyRemoteSeed(valid) {
  const raw = await chrome.storage.local.get({ nodes: [], selectedNodeId: null });
  const nodes = Array.isArray(raw.nodes) ? raw.nodes : [];
  const manual = nodes.filter((n) => !n.auto);
  const manualKeys = new Set(manual.map((n) => n.host.toLowerCase() + ':' + n.port));
  const autos = nodesFromSeedList(valid.proxies)
    .filter((n) => !manualKeys.has(n.host.toLowerCase() + ':' + n.port));

  const merged = [...manual, ...autos];
  let selectedNodeId = merged.some((n) => n.id === raw.selectedNodeId) ? raw.selectedNodeId : null;
  if (!selectedNodeId) {
    const best = autos.slice().sort(byLatency)[0] || manual[0] || null;
    selectedNodeId = best ? best.id : null;
  }
  const now = Date.now();
  await setState({
    nodes: merged,
    selectedNodeId,
    seededAt: raw.seededAt || now,
    seedVersion: valid.generatedAt || now.toString(),
    autoUpdatedAt: now,
    autoOrigin: 'github'
  });
  const countries = new Set(autos.map((n) => n.countryCode).filter(Boolean)).size;
  return { count: autos.length, countries };
}

async function checkSeedUpdate(options) {
  const force = !!(options && options.force);
  const state = await getState();
  const info = await getUpdateInfo();
  const prev = info.seed || {};
  if (!force && state.settings.autoUpdateSeed === false) {
    return { ok: true, skipped: true, reason: 'disabled', updateInfo: info };
  }
  if (!force && prev.lastCheckAt && Date.now() - Number(prev.lastCheckAt) < UPDATE_STARTUP_THROTTLE_MS) {
    return { ok: true, skipped: true, reason: 'throttled', updateInfo: info };
  }

  const next = { ...prev, lastCheckAt: Date.now(), checking: true, error: null };
  try {
    const data = await fetchRemoteJson(REMOTE_SEED_URL, 12000);
    const valid = validateRemoteSeed(data);
    if (!valid) throw new Error('Uzaktaki hazır proxy listesi geçersiz veya çok kısa.');

    let updated = false;
    let applied = null;
    if (!valid.generatedAt || valid.generatedAt !== state.seedVersion) {
      applied = await applyRemoteSeed(valid);
      updated = true;
    }
    next.checking = false;
    next.lastSuccessAt = Date.now();
    next.version = valid.generatedAt;
    next.count = valid.proxies.length;
    next.countries = new Set(valid.proxies.map((p) => p.countryCode).filter(Boolean)).size;
    next.updated = updated;
    next.appliedCount = applied ? applied.count : (prev.appliedCount || null);
    next.appliedCountries = applied ? applied.countries : (prev.appliedCountries || null);
    next.error = null;
  } catch (err) {
    next.checking = false;
    next.error = err && err.message ? err.message : String(err);
  }
  const updateInfo = await saveUpdateInfo({ seed: next });
  return { ok: !next.error, updated: !!next.updated, error: next.error || null, updateInfo };
}

async function checkAppUpdate(options) {
  const force = !!(options && options.force);
  const state = await getState();
  const info = await getUpdateInfo();
  const prev = info.app || {};
  if (!force && state.settings.checkAppUpdates === false) {
    return { ok: true, skipped: true, reason: 'disabled', updateInfo: info };
  }
  if (!force && prev.lastCheckAt && Date.now() - Number(prev.lastCheckAt) < UPDATE_STARTUP_THROTTLE_MS) {
    return { ok: true, skipped: true, reason: 'throttled', updateInfo: info };
  }

  const currentVersion = chrome.runtime.getManifest().version;
  const next = { ...prev, lastCheckAt: Date.now(), checking: true, currentVersion, error: null };
  try {
    const manifest = await fetchRemoteJson(REMOTE_MANIFEST_URL, 10000);
    const latestVersion = String((manifest && manifest.version) || '');
    if (!/^\d+\.\d+\.\d+/.test(latestVersion)) throw new Error('Sürüm bilgisi alınamadı.');
    next.latestVersion = latestVersion;
    next.updateAvailable = compareVersions(latestVersion, currentVersion) > 0;
    next.releaseUrl = GITHUB_RELEASES_URL;
    // Sürüm notları (best-effort; GitHub API hız sınırı olursa sessizce atlanır)
    try {
      const rel = await fetchRemoteJson(GITHUB_LATEST_RELEASE_URL, 8000);
      if (rel && rel.tag_name) {
        next.releaseTag = String(rel.tag_name);
        next.releaseUrl = rel.html_url || GITHUB_RELEASES_URL;
        next.notes = rel.body ? String(rel.body).slice(0, 1200) : '';
      }
    } catch (_) {
      /* notlar isteğe bağlı */
    }
    next.checking = false;
    next.lastSuccessAt = Date.now();
    next.error = null;
  } catch (err) {
    next.checking = false;
    next.error = err && err.message ? err.message : String(err);
  }
  const updateInfo = await saveUpdateInfo({ app: next });
  return { ok: !next.error, updateAvailable: !!next.updateAvailable, error: next.error || null, updateInfo };
}

async function runUpdateChecks(force) {
  // Yazma-okuma yarışı olmaması için sırayla
  const seed = await checkSeedUpdate({ force: !!force });
  const app = await checkAppUpdate({ force: !!force });
  return {
    ok: true,
    seed,
    app,
    updateInfo: (await getUpdateInfo())
  };
}

function ensureUpdateAlarm() {
  try {
    chrome.alarms.create(UPDATE_ALARM, { periodInMinutes: UPDATE_INTERVAL_MIN });
  } catch (_) {
    /* alarmlar kullanılamıyorsa yoksay */
  }
}

/* ------------------------------------------------------------------ */
/* Bağlan / kes / geri al                                              */
/* ------------------------------------------------------------------ */

async function rollbackConnection(state, prev) {
  const prevNode = prev.connected
    ? state.nodes.find((n) => n.id === prev.selectedNodeId)
    : null;

  if (prev.connected && prevNode) {
    try {
      await applyProxy(prevNode, state.settings);
    } catch (_) {
      /* yoksay */
    }
    await setState({ connected: true, selectedNodeId: prevNode.id, lastError: null });
    await setBadge('connected');
    ensureWatchdog();
    return;
  }

  await safeClearProxy();
  if (!prev.connected) {
    await restoreWebrtc(state);
  }
  await setState({ connected: false, lastError: null });
  await setBadge('off');
}

async function connectNode(nodeId) {
  if (await isScanActive()) {
    return { ok: false, error: 'Sunucular taranıyor. Lütfen tarama bitince tekrar deneyin.' };
  }

  const state = await getState();
  const primary = state.nodes.find((n) => n.id === nodeId);
  if (!primary) return { ok: false, error: 'Sunucu bulunamadı. Sunucuları yenileyin veya Ayarlar\'dan ekleyin.' };
  if (!primary.host || !primary.port) return { ok: false, error: 'Sunucu adresi eksik.' };

  const prev = { connected: state.connected, selectedNodeId: state.selectedNodeId };

  // Otomatik (ücretsiz) proxy ise: önce seçilen, olmazsa aynı ülkeden / en yakın diğer otomatikler
  const attempts = [{ node: primary, timeoutMs: PROBE_TIMEOUT_MS, primary: true }];
  if (primary.auto) {
    for (const alt of failoverCandidates(state, primary, AUTO_CONNECT_FALLBACKS)) {
      if (alt.auto) attempts.push({ node: alt, timeoutMs: AUTO_PROBE_TIMEOUT_MS, primary: false });
    }
  }

  opSeq++;
  connectInFlight = true;
  await setBadge('connecting');
  let lastError = null;

  try {
    for (const attempt of attempts) {
      const node = attempt.node;
      try {
        await applyProxy(node, state.settings);
        if (state.settings.blockWebrtc) {
          await enableWebrtcBlock(state);
        }
      } catch (err) {
        lastError = 'Proxy ayarları uygulanamadı: ' + (err && err.message ? err.message : 'bilinmeyen hata');
        continue;
      }

      const probe = await probeExitSafe(attempt.timeoutMs);
      if (probe.ok) {
        const checkedAt = Date.now();
        await setState({
          connected: true,
          selectedNodeId: node.id,
          lastError: null,
          lastExit: { ip: probe.ip, checkedAt }
        });
        await setBadge('connected');
        ensureWatchdog();
        const out = { ok: true, exit: { ip: probe.ip, checkedAt }, state: await getState() };
        if (!attempt.primary) out.switchedTo = node.id;
        return out;
      }
      lastError = probe.error;
    }

    await rollbackConnection(state, prev);

    let error = lastError || 'Bağlanılamadı.';
    if (attempts.length > 1) {
      error = 'Denenen ' + attempts.length + ' sunucunun hiçbirine bağlanılamadı. Hazır proxy\'ler zamanla eskirebilir; "Sunucuları Yenile" düğmesini deneyin.';
    }
    return { ok: false, error };
  } finally {
    connectInFlight = false;
  }
}

async function disconnect() {
  opSeq++;
  const state = await getState();
  await safeClearProxy();
  await restoreWebrtc(state);
  clearWatchdog();
  await setState({ connected: false, lastError: null, lastExit: null });
  await setBadge('off');
  return { ok: true, state: await getState() };
}

async function hardResetConnection() {
  const state = await getState();
  await safeClearProxy();
  await restoreWebrtc(state);
  clearWatchdog();
  await setState({ connected: false, lastExit: null, lastError: null });
  await setBadge('off');
}

async function restoreOnStartup() {
  // Service worker yeniden başladıysa yarıda kalan tarama ölü demektir
  const rawScan = await chrome.storage.local.get({ scan: null });
  if (rawScan.scan && rawScan.scan.running && !scanRunning) {
    await setState({
      scan: {
        ...rawScan.scan,
        running: false,
        phase: 'error',
        finishedAt: Date.now(),
        updatedAt: Date.now(),
        error: 'Tarama yarıda kesildi; tekrar deneyin.'
      }
    });
  }

  const state = await getState();
  if (!state.connected) {
    await setBadge('off');
    return;
  }

  const node = state.nodes.find((n) => n.id === state.selectedNodeId);
  if (!node) {
    await hardResetConnection();
    return;
  }

  try {
    await applyProxy(node, state.settings);
  } catch (_) {
    /* yoksay */
  }
  if (state.settings.blockWebrtc) {
    await enableWebrtcBlock(state);
  }
  ensureWatchdog();
  await setBadge('connected');
}

async function initializeDefaults() {
  const raw = await chrome.storage.local.get(['nodes', 'settings', 'connected', 'selectedNodeId']);
  await chrome.storage.local.set({
    nodes: Array.isArray(raw.nodes) ? raw.nodes : [],
    settings: normalizeSettings(raw.settings || DEFAULT_SETTINGS),
    connected: !!raw.connected,
    selectedNodeId: raw.selectedNodeId || null
  });
  await setBadge('off');
}

/* ------------------------------------------------------------------ */
/* Sunucu ve ayar işlemleri                                            */
/* ------------------------------------------------------------------ */

async function saveNode(input) {
  const state = await getState();
  const existing = input && typeof input.id === 'string'
    ? state.nodes.find((n) => n.id === input.id)
    : null;

  const payload = { ...(input || {}) };

  if (existing) {
    payload.id = existing.id;
    if (existing.auto && payload.auto === undefined) {
      // Otomatik düğüm düzenleniyor: adres değişmediyse otomatik meta verileri koru
      const parsed = parseHostInput(payload.host);
      const port = isValidPort(parsed.port) ? parsed.port : Number(payload.port);
      const sameEndpoint = parsed.host === existing.host &&
        port === existing.port &&
        normalizeScheme(payload.scheme) === normalizeScheme(existing.scheme);
      if (sameEndpoint) {
        payload.auto = true;
        payload.countryCode = existing.countryCode;
        payload.country = existing.country;
        payload.city = existing.city;
        payload.isp = existing.isp;
        payload.source = existing.source;
        payload.latencyMs = null; // gecikme yeniden ölçülmedi
      }
    }
  } else {
    payload.id = undefined;
    if (payload.auto !== true) delete payload.auto;
  }

  const node = existing
    ? normalizeNode(payload, false)
    : normalizeNode(payload, true);

  if (!node) {
    return { ok: false, error: 'Geçersiz sunucu bilgisi. Adres ve portu kontrol edin.' };
  }

  let nodes;
  if (existing) {
    nodes = state.nodes.map((n) => (n.id === existing.id ? node : n));
  } else {
    nodes = [...state.nodes, node];
  }

  let selectedNodeId = state.selectedNodeId;
  if (!selectedNodeId || !nodes.some((n) => n.id === selectedNodeId)) {
    selectedNodeId = node.id;
  }

  await setState({ nodes, selectedNodeId });

  // Bağlıyken seçili sunucu düzenlendiyse yeni ayarları hemen uygula
  if (state.connected && selectedNodeId === node.id) {
    try {
      await applyProxy(node, state.settings);
    } catch (err) {
      return { ok: false, error: 'Sunucu kaydedildi ancak proxy ayarları uygulanamadı: ' + (err && err.message ? err.message : '') };
    }
  }

  return { ok: true, state: await getState() };
}

async function deleteNode(id) {
  const state = await getState();
  if (!state.nodes.some((n) => n.id === id)) {
    return { ok: true, state };
  }

  const wasActive = state.connected && state.selectedNodeId === id;
  const nodes = state.nodes.filter((n) => n.id !== id);
  let selectedNodeId = state.selectedNodeId;

  if (wasActive) {
    await safeClearProxy();
    await restoreWebrtc(state);
    clearWatchdog();
    await setBadge('off');
    selectedNodeId = nodes.length ? nodes[0].id : null;
    await setState({ nodes, selectedNodeId, connected: false, lastExit: null, lastError: null });
  } else {
    if (!nodes.some((n) => n.id === selectedNodeId)) {
      selectedNodeId = nodes.length ? nodes[0].id : null;
    }
    await setState({ nodes, selectedNodeId });
  }

  return { ok: true, state: await getState() };
}

async function saveSettings(input) {
  const state = await getState();
  const old = state.settings;
  const next = normalizeSettings({ ...old, ...(input || {}) });

  await setState({ settings: next });
  state.settings = next;

  if (state.connected) {
    const node = state.nodes.find((n) => n.id === state.selectedNodeId);
    if (node) {
      try {
        await applyProxy(node, next);
      } catch (_) {
        /* yoksay */
      }
    }
    if (old.blockWebrtc && !next.blockWebrtc) {
      await restoreWebrtc(state);
    } else if (!old.blockWebrtc && next.blockWebrtc) {
      await enableWebrtcBlock(state);
    }
  }

  return { ok: true, state: await getState() };
}

async function importData(payload) {
  await hardResetConnection();

  const data = payload && typeof payload === 'object' ? payload : {};
  const used = new Set();
  const nodes = [];

  for (const raw of (Array.isArray(data.nodes) ? data.nodes : [])) {
    const node = normalizeNode(raw, false);
    if (!node) continue;
    let id = node.id;
    while (used.has(id)) id = newId();
    node.id = id;
    used.add(id);
    nodes.push(node);
  }

  const settings = normalizeSettings(data.settings || {});
  const selectedNodeId = nodes.some((n) => n.id === data.selectedNodeId)
    ? data.selectedNodeId
    : (nodes.length ? nodes[0].id : null);

  await setState({
    nodes,
    settings,
    selectedNodeId,
    connected: false,
    lastExit: null,
    lastError: null
  });

  return { ok: true, state: await getState() };
}

async function runTestAndSave() {
  const state = await getState();
  if (!state.connected) {
    return { ok: false, error: 'Önce bağlanın.' };
  }

  const result = await runTest();
  if (result.ok) {
    await setState({ lastExit: result.exit, lastError: null });
    await setBadge('connected');
    return { ok: true, exit: result.exit, state: await getState() };
  }

  await setState({ lastError: result.error });
  return { ok: false, error: result.error, state: await getState() };
}

async function selectNode(nodeId) {
  const state = await getState();
  if (state.connected) {
    return { ok: false, error: 'Bağlıyken sunucu değiştirmek için bağlanmayı kullanın.' };
  }
  const node = state.nodes.find((n) => n.id === nodeId);
  await setState({ selectedNodeId: node ? node.id : null });
  return { ok: true, state: await getState() };
}

/* ------------------------------------------------------------------ */
/* Mesaj yönlendirici                                                  */
/* ------------------------------------------------------------------ */

async function handleMessage(message) {
  const type = message && message.type;
  switch (type) {
    case 'state':
      return { ok: true, state: await getState() };
    case 'connect':
      return await connectNode(message.nodeId);
    case 'disconnect':
      return await disconnect();
    case 'test':
      return await runTestAndSave();
    case 'setSelected':
      return await selectNode(message.nodeId);
    case 'saveNode':
      return await saveNode(message.node);
    case 'deleteNode':
      return await deleteNode(message.id);
    case 'saveSettings':
      return await saveSettings(message.settings);
    case 'importData':
      return await importData(message.data);
    case 'refreshNodes':
      return await startRefresh();
    case 'cancelRefresh':
      return await cancelRefresh();
    case 'checkUpdates':
      return await runUpdateChecks(message.force !== false);
    default:
      return { ok: false, error: 'Bilinmeyen istek: ' + String(type) };
  }
}

/* ------------------------------------------------------------------ */
/* Olay dinleyicileri (senkron olarak üst seviyede kayıt edilmeli)     */
/* ------------------------------------------------------------------ */

chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
  handleMessage(message)
    .then((response) => sendResponse(response))
    .catch((err) => sendResponse({
      ok: false,
      error: err && err.message ? err.message : String(err)
    }));
  return true;
});

chrome.webRequest.onAuthRequired.addListener(
  (details, callback) => {
    handleAuthRequired(details)
      .then((credentials) => callback(credentials))
      .catch(() => callback({}));
  },
  { urls: ['<all_urls>'] },
  ['asyncBlocking']
);

chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm && alarm.name === WATCHDOG_ALARM) {
    onWatchdog();
  } else if (alarm && alarm.name === UPDATE_ALARM) {
    runUpdateChecks(false).catch(() => {});
  }
});

ensureUpdateAlarm();

chrome.runtime.onStartup.addListener(() => {
  syncSeedOnBoot()
    .then(() => restoreOnStartup())
    .then(() => runUpdateChecks(false))
    .catch(() => {});
});

chrome.runtime.onInstalled.addListener((details) => {
  if (details && details.reason === 'install') {
    initializeDefaults()
      .then(() => applySeed(false))
      .then(() => restoreOnStartup())
      .then(() => runUpdateChecks(false))
      .catch(() => {});
  } else {
    // Güncelleme / paketlenmemiş öğeyi yeniden yükleme: yeni tohum listesi geldiyse hazır proxy'leri tazele
    syncSeedOnBoot()
      .then(() => restoreOnStartup())
      .then(() => runUpdateChecks(false))
      .catch(() => {});
  }
});

syncSeedOnBoot()
  .then(() => runUpdateChecks(false))
  .catch(() => {});
