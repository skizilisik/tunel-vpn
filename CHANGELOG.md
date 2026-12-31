# Changelog

This project is for personal use. Version numbers are in the format `major.minor.patch`; The ready proxy list is also published daily by GitHub Actions (pre-releases labeled `seed-YYYYMMDD`).

## [1.2.0] - 2026-12-30

### Added
- **Automatic update via GitHub:** The ready proxy list can now be updated from the `extension/seed-nodes.json` file on GitHub. It can be turned on or off from the Settings → Updates panel; On by default.
- **New version checking:** New plugin version is checked via GitHub Releases; Warning with download link is shown in popup and settings page.
- **Updates panel (Settings):** automatic listing update switch, version control switch, "Check Now" button, last audit/listing information, and release notes.
- **MITM / TLS integrity check:** Ready-made proxies are no longer just about returning IP; It is also tested with certificate verification via `google.com/generate_204` and `cloudflare.com/cdn-cgi/trace`. Proxies that change (intercept) the certificate of HTTPS traffic are both eliminated in the scanning and rejected during the connection and switched to backup.
- **GitHub Actions:**
  - `daily-seed.yml` — performs a proxy scan every day at 03:23 UTC, commits what passes the TLS check to the seed list, commits it to the repo, and publishes the list + raw scan JSON as a daily pre-release tagged `seed-YYYYMMDD`.
  - `release.yml` — ZIPs the plugin in `v*` tags and uploads it to GitHub Release.
- **Xray (VLESS + REALITY) server script:** A second protocol option that is more resilient to deep packet inspection with `server/install-xray.sh` and `server/xray-client-config.example.json`. The plug-in connects with the `socks5 127.0.0.1:10808` node via the native Xray/SOCKS bridge.
- `extension/seed-nodes.json` — machine-readable JSON copy of the seed list (automatic update works through this).

### Changed
- Seed list recreated with proxies that pass TLS authentication: **13 proxies / 12 countries** (snapshot 2026-12-30). Since free proxies are dying fast, in-plugin "Refresh Servers" and GitHub daily updates are the real source of freshness.
- Since connection and browsing probes now also perform TLS integrity checks, faulty/interfering proxies will display a "Interfering with HTTPS traffic" warning.
- Tests: logic test **135 checks**, real Chrome E2E **35 checks** (with new update and dynamic seed validations).

### Security
- The warning that ready-made free proxies are third-party has been made clear both in the popup and in the settings. For sensitive accounts, own `gost` HTTPS or Xray REALITY server is recommended.

## [1.1.0] - 2026-12-30

### Added
- Ready-made free proxy list automatically installed upon installation (36 proxies / 29 countries in the first version).
- Server selection in popup, grouped by country, with flags and latency labels.
- In-plugin live proxy scanning with "Refresh Ready Servers" (ProxyScrape v4 + retest of existing list), progress bar and cancellation.
- Automatic backup attempts (1 + 3) and watchdog limited failover (4 candidates) starting from the same country on a ready proxy connection.
- Turkish country names and flag assistants (`countries.js`).
- `tools/scan-free-proxies.ps1` and `tools/build-seed.ps1`.

## [1.0.0] - 2026-12-30

### Added
- Manifest V3 Chrome extension: one-click connect/disconnect, HTTPS/HTTP/SOCKS proxy support with `chrome.proxy`.
- `webRequest.onAuthRequired` authentication flow for Basic Auth.
- WebRTC leak protection (`disable_non_proxied_udp`) and recovery upon disconnection.
- Egress IP monitoring with watchdog and automatic switching to backup server.
- Add/edit/delete server, bypass list, JSON backup.
- `gost` v3 `server/install.sh` for HTTPS proxy (Let's Encrypt + systemd + firewall).
- 70 logic tests and 29 E2E checks.