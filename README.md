# Tunnel — Personal Proxy (Chrome Extension + gost Server)

A lightweight Manifest V3 Chrome extension written for **personal use** that routes Chrome traffic through a proxy with one click. It works in two ways:

1. **Ready-made free proxies (no installation required):** As soon as the plugin is installed, it automatically installs working free proxies that have passed TLS authentication (2026-12-30 snapshot: 13 proxies / 12 countries: UK, Germany, USA, Canada, Singapore, France, Japan, India, Hong Kong, Brazil, Bangladesh, Turkey, Australia…). It is enough to select the country from the list in the popup and press **Connect**. The list is crawled **every day** with GitHub Actions and published to GitHub Releases with the tag `seed-YYYYMMDD`; The plugin can also update itself from GitHub.
2. **Your own gost server (optional, most secure):** You can set up your own HTTPS proxy with [`gost`](https://github.com/go-gost/gost) v3 (MIT) on Oracle Cloud Always Free or any VPS and add it from Settings. Alternatively, **Xray + VLESS + REALITY** setup against deep packet inspection can be done with a ready-made script (`server/install-xray.sh`).

- **One click connect / disconnect** — A simple popup similar to Browsec.
- **No ads, no subscriptions, no accounts, no tracking** — the code is entirely in this folder; no user data is sent outside (`api.ipify.org` and `ipwho.is` for connection testing, ProxyScrape v4 API is called for ready proxy scanning).
- **Zero build steps** — pure JavaScript/HTML/CSS; no Node, npm, or Python required.
- **Zero monthly cost** — ready-made proxies are free; Your own server is free at Oracle Always Free.

> **Know this first:** This is not a VPN. The plugin only routes Chrome's HTTP/HTTPS/WebSocket traffic through the proxy. Other applications, games and system DNS are not affected. The UDP portion of HTTP/3/QUIC and WebRTC cannot be proxyed; WebRTC leak is blocked by the plugin.

![Popup — connected](tests/shot-popup-connected.png)

---

## Architecture

```
Chrome (Tünel eklentisi)
┌──────────────────────────────┐   HTTP CONNECT (TLS)   ┌───────────────────────────────┐
│ chrome.proxy fixed_servers   │ ─────────────────────► │ Hazır ücretsiz proxy (HTTP)   │──► İnternet
│  singleProxy: http / https   │   veya                 │  veya                         │
│ webRequest.onAuthRequired    │ ─────────────────────► │ Kendi gost sunucunuz (HTTPS)  │──► İnternet
│ WebRTC: disable_non_proxied  │   Basic Auth + TLS     │  (Oracle Always Free / VPS)   │
│ watchdog + otomatik yedek    │                        └───────────────────────────────┘
└──────────────────────────────┘
```

- **Canned proxies** are of type `http`: The CONNECT tunnel between Chrome and the proxy is unencrypted, end-to-end TLS is still maintained on HTTPS sites. The proxy operator can see which site you are going to and the content of the unencrypted (HTTP) traffic.
- **Your own gost server** is of type `https` (TLS): the connection between the browser and the server is encrypted with TLS 1.2/1.3; username/password goes inside TLS (Basic Auth). DNS queries are resolved server side.
- Target sites see the IP address of the proxy (or your own server).

---

## Folder structure

```
tunel-vpn/
├─ extension/                 Chrome'a "paketlenmemiş öğe" olarak yüklenecek klasör
│  ├─ manifest.json           MV3 izinleri: proxy, storage, privacy, webRequest, webRequestAuthProvider, alarms
│  ├─ background.js           Service worker: proxy, auth, WebRTC, watchdog, yedekleme, tohumlama, proxy taraması
│  ├─ countries.js            Türkçe ülke adları ve bayrak yardımcıları
│  ├─ seed-nodes.js           Hazır proxy listesi (yerleşik anlık görüntü; güncel liste GitHub'dan çekilir)
│  ├─ seed-nodes.json         Aynı listenin makine tarafından okunabilir/GitHub güncelleme kopyası
│  ├─ popup.html / .css / .js Bağlan/Kes, ülkeye göre gruplu sunucu seçimi, tarama, çıkış IP/konum/gecikme kartı
│  ├─ options.html / .css / .js Sunucu listesi, ekleme/düzenleme/silme, "Hazır Sunucuları Yenile", ayarlar, yedekleme
│  └─ icons/                  icon16, icon32, icon48, icon128 (PowerShell ile üretildi)
├─ server/
│  ├─ install.sh              Ubuntu/Debian tek komut gost HTTPS kurulumu (certbot + systemd + iptables/ufw)
│  ├─ install-xray.sh         Alternatif Xray + VLESS + REALITY kurulum betiği
│  ├─ xray-client-config.example.json  Yerel Xray SOCKS5 köprüsü için istemci örneği
│  ├─ gost.yml.example        Elle kurulum için örnek gost yapılandırması
│  └─ README.md               Oracle Always Free + DNS + port + kurulum + ikinci sunucu + Xray + sorun giderme
├─ tools/
│  ├─ scan-free-proxies.ps1   Proxy kaynaklarını (ProxyScrape v4, proxifly, monosans) TLS doğrulamasıyla test eden tarayıcı
│  └─ build-seed.ps1          Tarama sonucundan seed-nodes.js + seed-nodes.json üreten betik
├─ .github/workflows/
│  ├─ daily-seed.yml          Her gün proxy tarar, listeyi işler ve seed-YYYYMMDD release'i yayınlar
│  └─ release.yml             v* etiketlerinde eklenti ZIP'ini release'e yükler
├─ CHANGELOG.md               Sürüm ve günlük tohum değişiklikleri
├─ tests/
│  ├─ harness.html            chrome.* API taklidiyle 118 mantık testi (tarayıcıda çalışır)
│  ├─ e2e.ps1                 Gerçek Chrome'da (headless + CDP) 35 uçtan uca kontrol ve ekran görüntüleri
│  └─ shot-*.png              Test sırasında alınan arayüz görüntüleri
└─ README.md                  Bu dosya
```

---

## Quick start

### 1) Install the extension on Chrome

1. Open `chrome://extensions`.
2. Turn on **Developer mode** from the top right.
3. Select **Load unpacked** → `tunel-vpn\extension` folder.
4. Click the **Tunnel** icon in the toolbar. 36 ready-made proxies come automatically installed; The fastest one (Netherlands - Utrecht) is selected.

### 2) Select country and connect

- Select the desired country from the list (each country is grouped by flag, Turkish name and proxy number; e.g. `🇩🇪 Almanya (2)`). Options appear with city and delay in the format `🇩🇪 Almanya — Frankfurt · 568 ms`.
- Press **Connect**. Once connected, the status is **Connected** and the toolbar badge is green **ON**; output IP, country/city, provider and latency card dollar.
- If the selected canned proxy does not respond, the plugin will automatically try another canned proxy in the same country, then other countries (up to 3 backups); It notifies you which one you switched to in a popup.
- Free proxies die over time. If the connection cannot be established, press the **Refresh** (loop arrow) button in the popup or **Disconnect** followed by **Refresh Servers** to scan for currently working proxies.

### 3) (Optional) Add your own gost server

Ready-made free proxies are sufficient for personal/casual work and censorship bypassing; Use your own server for sensitive sessions such as banking, email, work accounts. For detailed steps (Oracle account, instance, security list, DNS), see the file **[server/README.md](server/README.md)**. Summary:

1. Open Ubuntu 24.04 instance in Oracle Cloud Always Free; Add login rules **80/tcp** and **8443/tcp** to the VCN Security List.
2. Create an **A record** for the instance IP `vpn.alanadiniz.com` → on your domain ("DNS only", gray cloud on Cloudflare).
3. Copy the `install.sh` file to the server and run it:

   ```powershell
   scp -i tunel-key.pem server\install.sh ubuntu@SUNUCU_IP:/tmp/install.sh
   ssh -i tunel-key.pem ubuntu@SUNUCU_IP "sudo bash /tmp/install.sh"
   ```

4. Fill in the gear (Settings) → **New Server** form in the popup: name, `vpn.alanadiniz.com`, port `8443`, type **HTTPS (recommended — TLS encrypted)**, username/password. Save and select from the list (your own servers appear at the top in the **My own servers** group).

---

## Features

### Popups

- Status indicator (Not connected / Connecting… / Connected / Connected — problematic) and selected server information.
- Large **Connect / Disconnect** button; indicator rotating during operation.
- **Server list grouped by country:**
  - The servers you added are in the **My own servers** group, with the name you gave manually.
  - Ready proxies are grouped per country (`🇳🇱 Hollanda (2)`), groups are sorted by best latency; The option tag has the format `bayrak + Türkçe ülke — şehir · gecikme ms`.
  - Selecting another server from the list while connected will attempt to connect to the new server; If it fails, it reverts to the previous server.
- **Connection information** card: output IP, location (`🇹🇷 Türkiye · İstanbul`), provider, delay. It is tested again with the refresh button.
- **Refresh Servers** (loop arrow) button: scans for currently running free proxies when not connected. During the scan, a progress bar, number tested/found, and a **Cancel** button appear. Disabled when connected or scanning in progress.
- If a ready-made proxy is used while connected, "The ready-made proxy belongs to a third party. HTTPS sites remain end-to-end encrypted; however, prefer your own server for sensitive accounts." note appears.
- Error/warning box, settings (gear) button.
- Empty status "No servers added yet" if there are no servers; **Find Ready Servers** and **Add Server** buttons.

### Settings

- **Servers:** list (selected one is highlighted and gets a "Selected" badge; ready proxies have green **Ready** badge and country badge, additional line says city · latency · ISP), Edit / Delete, add form, show/hide password.
- **Refresh Servers** button and same scan progress box (including Cancel). Scanning only works when not connected; It does not affect the servers you added manually and your selection (if the selected proxy is not in the list, the best proxy in the same country is selected, or if it is not available, the fastest proxy is selected).
- **Connection settings:**
- *Addresses that will not use proxy* (`bypassList`) — one rule per line. Default: `localhost`, `127.0.0.1`, `<local>`. Wildcard supported (`*.banka.com.tr`).
  - *Prevent WebRTC leak* (default on) — makes `webRTCIPHandlingPolicy` `disable_non_proxied_udp` when connected; Restores the previous value when disconnected.
  - *Switch to backup server if connection drops* (default on).
- **Backup:** Export/import as JSON. The file contains proxy passwords **plaintext**; keep safe. Import replaces the existing list and breaks the active connection.
- Warning note that ready-made proxies come from third-party free sources and should not be used on sensitive accounts.

### Background (service worker)

- **Ready proxy seeding:** The list in `extension/seed-nodes.js` is automatically added as `auto: true` nodes to the `nodes` list at installation (`onInstalled`), when the service worker first starts (if the list is empty and not seeded before). `seededAt` / `seedVersion` stored; No additions will be made a second time, manually added servers will be preserved. The fastest ready proxy is selected.
- **Proxy:** `chrome.proxy.settings` with `fixed_servers` + `singleProxy` (type, address, port) and `bypassList`.
- **Authentication:** `chrome.webRequest.onAuthRequired` (`asyncBlocking`) only returns username/password to 407 responses that are `isProxy` and whose address/port matches a registered server; It does not leak credentials to any other requests.
- **Automatic connection backup:** If the first attempt fails when connecting to a ready-made (`auto`) proxy, other ready-made proxies in the same country, then other countries are tried according to the delay (up to 3 backups, each with 5 sec timeout). If successful, the selection is moved to the new proxy and the popup is notified `switchedTo`. If all else fails, the proxy/WebRTC is flushed and an error is shown suggesting "Refresh Servers". On manually added servers, the old behavior (rollback) is preserved.
- **Watchdog:** While connected, the output IP is checked via `https://api.ipify.org` every minute.
  - If unsuccessful, substitute candidates are tried (maximum 4; in ready-made proxies, first the same country, then other countries depending on the delay); It switches to the first server running and the selection is updated.
  - If none of them work, the previous server will be reapplied, the badge will turn red **!** and the popup will show "Connected — problematic". Once the server is fixed, the warning will be cleared on the next check.
- **Refresh Servers (scanning):** Starts only when not connected and no browsing in progress; It runs in service worker and continues even if the popup closes.
  1. Lists `ps-elite`, `ps-ssl` and `ps-all` are pulled from the ProxyScrape v4 API; existing ready-made proxies are added to the candidates for retesting.
  2. Candidates are scored (resource priority + uptime + hosting penalty + priority country bonus) and the best 24 candidates are applied sequentially and tested with `api.ipify.org` (4.5 sec timeout).
  3. Employees' location is found with `ipwho.is` (Turkish country/city name), maximum 3 proxies per country, maximum 24 proxies in total.
  4. Old ready-made proxies are replaced with new ones; Servers added manually are preserved. If the selected item remains in the list, it is preserved; If there is no proxy available, the best proxy in the same country is selected, or if there is none, the fastest proxy is selected.
5. Progress is kept under `storage.local.scan` (stage, tested/total, found, cancelled). **Cancel** stops the next step and leaves the current list untouched. A "running" record that has not been updated for 45 seconds is considered dead; The interrupted scan on restart is marked as an error.
- **Restart:** Restores connected state, proxy setting, WebRTC protection and watchdog with `chrome.runtime.onStartup` / `onInstalled`.
- **Security:** User data is written to the DOM only with `textContent` / `createElement`; There is no inline script (MV3 CSP).

### Storage scheme (`chrome.storage.local`)

```js
{
  nodes: [{
    id, name, host, port, scheme, username, password,
    // elle eklenenlerde yok; hazır proxy'lerde:
    auto: true, countryCode: "NL", country: "Netherlands", city: "Utrecht",
    latencyMs: 374, isp: "…", source: "ps-elite"
  }],
  selectedNodeId: "…",
  connected: true,
  settings: { bypassList: ["localhost", "127.0.0.1", "<local>"], blockWebrtc: true, autoFailover: true },
  prevWebrtcPolicy: "default",      // bağlıyken saklanır, kesilince geri yüklenip null yapılır
  lastExit: { ip, country, countryCode, city, isp, latencyMs, checkedAt },
  lastError: null,
  seededAt: 1767110000000,          // hazır listenin ilk yüklendiği zaman
  seedVersion: "2026-12-30T16:10:38Z", // yüklenen tohum listesinin sürümü
  autoUpdatedAt: 1767110000000,     // son başarılı tarama zamanı
  scan: {                           // süren/son tarama; yoksa null
    running: false, phase: "done", tested: 24, total: 24, found: 12,
    geoDone: 12, startedAt, updatedAt, finishedAt, final: true,
    cancelled: false, error: null, cancelling: false
  }
}
```

Allowed proxy types: `https` (recommended for your own server), `http` (ready proxies), `socks5`, `socks4`.

---

## Updates (GitHub)

The plugin manages two types of updates separately (Settings → **Updates**):

1. **Prepared proxy list update (default on):** Service worker pulls address `raw.githubusercontent.com/skizilisik/tunel-vpn/main/extension/seed-nodes.json` several times a day; if the list is valid (at least 8 proxies, correct scheme) it replaces ready nodes, leaves manually added servers and selection untouched. The new list is tracked by version timestamp; If it is older than the established seed, it is not applied.
2. **Application version checking (default on):** The `manifest.json` version and latest Release on GitHub are checked. If a new version is available, a closable banner appears in the popup and a download card with release notes appears in Settings. Since the unpacked plugin cannot replace itself as a file, the update is done by downloading the new ZIP and **Reinstall** from the `chrome://extensions` page; storage/settings are preserved.

Both controls have a 6-hour throttle; The "Check Now" button bypasses throttling. Network errors are stored in the `updateInfo` and do not lock out the user.

### Daily automation

`.github/workflows/daily-seed.yml` runs `scan-free-proxies.ps1` + `build-seed.ps1` every day at 03:23 UTC (06:23 Turkish time); It processes proxies that pass TLS authentication as `seed-nodes.js`/`.json`, archives the raw scan result under `seed-data/history/`, commits if there are changes, and publishes the list and raw JSON as a **prerelease** tagged `seed-YYYYMMDD`. `release.yml` uploads the plugin ZIP to the official Release in `v*` tags.

---

## Tests

Since there is no Node.js on the machine, there are two-layer tests that run entirely on Chrome + PowerShell.

### 1) Logic tests — `tests/harness.html`

Installs `countries.js`, `seed-nodes.js`, and `background.js` in a page that emulates `chrome.*` APIs and networking (ipify, ipwho.is, ProxyScrape, GitHub raw/API): syntax, node registration/authentication, connecting, proxy/WebRTC enforcement, auth mapping, error rollback, watchdog + backup server, settings, delete, import, MITM/TLS integrity denial with `onStartup` restore, ready-made proxy layer (auto-seeding, version migration, same-country backup, 1+3 retry limit, crawl merge/country limit/selection preservation/revocation) and **GitHub update layer** (remote seeding/validation, version control, settings keys)… (**135 checks**).

```powershell
$chrome = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
& $chrome --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=30000 `
  --dump-dom "file:///C:/Users/acer/Documents/isyeri/tunel-vpn/tests/harness.html" |
  Select-String -Pattern "FAIL|TÜM TESTLER|TEST BAŞARISIZ"
```

### 2) End-to-end testing — `tests/e2e.ps1`
Starts real Chrome 159 headless, loads unpacked extension with CDP `Extensions.loadUnpacked`, opens popup and settings pages, adds server with real forms, tries to connect to an unreachable proxy and verifies (**35 checks**): empty state, post-seed popup (dynamic validation with real numbers in seed file: country groups, flag + English name + number, fastest proxy selected), card/badge, form verification, password show/hide, settings save, persistent storage, `chrome.proxy`/WebRTC cleanup after failed connect, connected view, attempted and rollback to backup server while connected, **Refresh Ready Servers** and **Updates** controls in Settings. It also produces `tests/shot-*.png` screenshots.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests\e2e.ps1
```

> Note: Testing uses `--enable-unsafe-extension-debugging` + DevTools `Extensions.loadUnpacked` as `--load-extension` has been removed in branded Google Chrome 137+ versions. In manual installation (`chrome://extensions` → Install unpacked item) no such flag is required.

Last run results: **harness 135/135**, **e2e 35/35** passed.

### 3) Refreshing the ready proxy list (developer)

`extension/seed-nodes.js` is a snapshot dated 2026-12-30. To refresh the list:

```powershell
# 1) Ücretsiz proxy kaynaklarını tara (çalışanları working.json'a yazar)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\scan-free-proxies.ps1 -OutFile working.json

# 2) Tarama sonucundan tohum dosyasını üret (öncelikli ülkelerden 2'şer, diğerlerinden 1'er; toplam 36)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-seed.ps1 -InputFile working.json -OutFile extension\seed-nodes.js
```

See the parameters at the beginning of the scripts for details (`-MaxCandidates`, `-Concurrency`, `-TimeoutSec`, `-ExtraFiles`). **Refresh Servers** in the plugin does the same job on the user side, live on the internet.

---

## Security and privacy notes

- **Free ready-made proxies are third-party devices:** Your traffic goes through that proxy operator. Because end-to-end TLS is protected on HTTPS sites, the content cannot be read; However, the domain names you visit, DNS queries, and the content of **unencrypted HTTP** traffic can be seen and even changed. Use your own gost server (or Xray REALITY) for sensitive sessions such as banking, email, work accounts; Add your sensitive sites to the bypass list in Settings.
- **TLS intercepting (MITM) proxies are eliminated:** Some free proxies replace the certificate of the HTTPS connection with their own certificate; Chrome gives a certificate error on these sites and the page does not open. The browser performs certificate verification through `google.com/generate_204` and Cloudflare both on list browsing and at connection time; such proxies are not listed/rejected and switched to automatic backup. However, this check only covers verification ends, not all sites; For sensitive work, your own server is essential.
- **Ready proxies are not permanent:** Free public proxies may die within hours/days. When connecting, the plugin tries to switch to a backup from the same country and to another proxy with the watchdog; If it still doesn't work, create a new list with **Refresh Servers**.
- **Personal use:** Your own server is for single user; Use a strong and long proxy password. Do not open the same server to others.
- **Passwords:** Stored in plaintext in `chrome.storage.local` (under Chrome's own profile protection). Do not share your Chrome profile; Keep the backup JSON file safe. There is no username/password in ready-made proxies.
- **Your own server:** `gost.yml` stops with `root:gost 0640` permissions; gost runs as unprivileged user `gost`, systemd sandbox settings (`NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp`) are turned on. 80/tcp is for Let's Encrypt HTTP-01 authentication/renewal only; You do not need to open ports other than 8443/tcp.
- **Network / monitoring:** On your own server, traffic for target sites and observers on your network is TLS to your server; target sites see the server's IP. Your server provider (Oracle) sees the IP and traffic volume. In ready-made proxies, the proxy operator is your exit IP.
- **Chrome Web Store:** This plugin is installed unpacked for personal use; $5 developer account, privacy policy, and permission justifications required to put on store (permission caveats: read/modify data on all sites, manage proxy settings). This is not required for personal use outside the store.

---

## Frequently asked questions

**Is this a real VPN?**
No. It is an in-Chrome HTTP/HTTPS proxy. Covers Chrome traffic only; Other browsers, games, desktop applications are not affected. UDP/QUIC (HTTP/3) is not proxyed; WebRTC's UDP is blocked by setting.

**Where do ready-made proxies come from, why are they free?**
The list in `extension/seed-nodes.js` is 36 working proxies selected by testing with `tools/scan-free-proxies.ps1` from ProxyScrape v4 API's free public proxy lists (`ps-elite`, `ps-ssl`, `ps-all`). Servers are owned by voluntary/free proxy operators; So speed and life are not guaranteed. **Refresh Servers** in the plugin scans the same resources live.

**Which countries are there?**
There are 12 countries in the built-in seed snapshot: UK, Germany, USA (2), Canada, Singapore, France, Japan, India, Hong Kong, Brazil, Bangladesh, Turkey and Australia. This list varies depending on the current health of free proxies; GitHub log crawl and in-plugin **Refresh Servers** may add new countries. The popup always shows the current list, grouped by country.

**Why does it say "Refresh Servers" when connecting?**
The selected canned proxy (and attempted backups) are currently unresponsive. This is common with free proxies. Press the loop arrow in the popup to run the scan; New working proxies will be listed in a few seconds.

**How fast / free is my own server?**
As part of Oracle Cloud Always Free, up to 10 TB of outbound traffic per month is free with ARM A1 (4 OCPUs in total / 24 GB RAM) or AMD micro instances. Details and things to consider are in `server/README.md`. Latency varies by region (Türkiye to Frankfurt/Amsterdam generally 50–70 ms).

**Why does the WebRTC setting give an "uncontrolled" error?**
The `privacy` API may be blocked in Chromes governed by corporate policy. The plugin then continues silently; The proxy works but WebRTC leak protection cannot be applied.

**What happens if I close Chrome while connected?**
Connection status is remembered; When you open Chrome again, the proxy, WebRTC protection, and watchdog are automatically restored. If you disable or uninstall the add-on, the Chrome proxy setting will also be released.

**Some sites do not open / banking application gives an error.**
Target sites may be blocking the proxy IP or they may not like proxy access. Add it to the *Addresses that will not use proxy* list from the settings (e.g. `*.banka.com.tr`); those sites connect directly.

**How do I check my own server's IP?**
`curl ifconfig.me` on the server or public IP in the Oracle console. After connecting to the plugin, the "Output IP" in the popup should be this address.

---

## Next steps (optional)

- **Cloudflare WARP chain (`usque`):** redirecting gost's outbound connections from your own VPS to Cloudflare WARP exit (additional privacy and different exit IP). This does not require changes to the plugin; `usque` SOCKS5 is listened to on the server and a chain/forwarder is added to GOST.
- **Second server:** Set up a second gost in a different region/provider and add it to the plugin; Automatic migration to the backup server works immediately.
- **Automatic seed update:** You can run `tools/scan-free-proxies.ps1` + `build-seed.ps1` with GitHub Actions and update `seed-nodes.js` regularly; `seedVersion` changes when the plugin installs the new version.
- **Different protocols:** If you want a tunnel that is more resistant to secret/deep packet inspection, Xray (VLESS + REALITY) or sing-box + local SOCKS bridge can be considered; This is possible with the plugin's `socks5` support or with a separate client.