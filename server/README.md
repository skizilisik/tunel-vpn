# Server Setup — gost HTTPS Proxy (Oracle Cloud Always Free)

This folder sets up the **HTTPS proxy** server to which the Tunnel plugin will connect. The only component used on the server side is the MIT licensed [`gost`](https://github.com/go-gost/gost) v3; The TLS certificate is obtained from Let's Encrypt.

```
İstemci (Chrome) ──TLS + HTTP CONNECT + Basic Auth──► gost (8443/tcp) ──► İnternet
```

It also works on any Ubuntu/Debian VPS (Hetzner, DigitalOcean, Contabo, your own machine…). Oracle Cloud Always Free part is for the free option.

> **Note:** The plugin (v1.1.0+) also works with ready-made free proxies without requiring installation. This server is optional; used for sensitive sessions like banking/email and when you want an encrypted proxy connection (ready proxies `http`, this server offers `https` + TLS).

---

## 1. Opening an instance in Oracle Cloud Always Free

1. **Account:** Create an Always Free account via <ZXMD125ZX>. Phone and card verification required; There is no charge for Always Free resources. Be sure to select the **Always Free** options when registering.
2. **Region (home region):** Select a region close to you (e.g. Germany–Frankfurt, Netherlands–Amsterdam, Sweden–Stockholm). Always Free ARM (A1) resources can be opened **only in home region**; cannot be changed later.
3. **Instance creation:** *Compute → Instances → Create instance*
   - **Image:** Ubuntu 24.04 (or 22.04), Always Free suitable image.
   - **Shape:**
     - `VM.Standard.A1.Flex` (ARM Ampere) — Always Free total 4 OCPU / 24 GB RAM. Ex. 1 OCPU / 6 GB is sufficient; 4 OCPU / 24 GB can also be given to a single instance.
     - or `VM.Standard.E2.1.Micro` (AMD x86, 1/8 OCPU, 1 GB RAM).
     - If you get an "Out of host capacity" error for A1, try a different Availability Domain or try again after a few hours; A common solution is to refresh the page and try again.
   - **Networking:** Select public subnet and let **Assign a public IPv4 address** be on. Note the public IP of the instance.
   - **SSH keys:** Select "Generate a key pair for me" and download the private key (`.key`). (You can also upload your own key.)
   - Boot volume default (~47 GB) is within the Always Free 200 GB block storage limit.
4. **Security list (VCN Security List):** Add two rules via *Networking → Virtual Cloud Networks → Your VCN → Security Lists → Default Security List → Add Ingress Rules*:

   | Source | IP Protocol | Destination Port Range | Purpose |
   |---|---|---|---|
   | `0.0.0.0/0` | TCP | `80` | Let's Encrypt certificate verification + auto-renewal |
   | `0.0.0.0/0` | TCP | `8443` | Proxy (if you will use a different `PORT`, type it) |

   > VCN comes with Internet Gateway and default route table (`0.0.0.0/0 → Internet Gateway`); If you used public subnet, no additional settings are required.
   >
   > **Native iptables on Oracle Ubuntu images:** These images have a REJECT rule at the end of the `INPUT` chain. `install.sh` adds the necessary `ACCEPT` rules with `iptables` and makes them persistent with `netfilter-persistent`. Remember this if you are installing manually (commands below).
> **Note (Always Free reclaim):** Oracle may reclaim Always Free ARM instances if they remain inactive for a long period of time. The risk is low because your server will always be on; Upgrading the account to Pay As You Go (PAYG) if desired reduces this risk. As long as you stay within the Always Free limits, there will be no fee; Be careful not to go beyond the limit.

---

## 2. Domain name (DNS)

In order for Let's Encrypt to issue a certificate, an A record of your domain must point to your server's public IP:

- Example: `vpn.alanadiniz.com` → `A` → `SUNUCU_PUBLIC_IP` (TTL 300 sec or auto).
- If you are using Cloudflare, set the registration to **DNS only** (gray cloud). When the orange cloud (proxy) is on, 8443/TLS traffic goes through Cloudflare and this setup does not work.
- Verify registration:

  ```powershell
  nslookup vpn.alanadiniz.com 8.8.8.8
  ```

  The returned address must be your server's IP. DNS propagation may take several minutes.

---

## 3. Installation (`install.sh`)

The script is for Ubuntu/Debian and must be run as root. What they do:

1. Installs packages `curl`, `ca-certificates`, `certbot`.
2. Downloads `gost` v3 (`/usr/local/bin/gost`). If the version is not pinned, the latest version on GitHub is queried; Otherwise, `3.3.3` is used.
3. Opens 80/tcp and proxy port on local firewall (if ufw + iptables, persistent).
4. With `certbot certonly --standalone`, imports the Let's Encrypt certificate (requires 80/tcp; does not reimport if existing certificate).
5. Writes the `/etc/gost/gost.yml` file (`http` handler + Basic auth + `tls` listener) and copies the certificates under `/etc/gost/` with `root:gost` permissions.
6. Creates, activates and starts the `gost` systemd service (unprivileged `gost` user, sandbox settings).
7. Let's Encrypt installs the deploy hook, which copies the certificates and restarts the service on renewal.
8. Runs a local proxy test and summarizes the information you enter into the plugin.

### Copy and run

From PowerShell on Windows (downloaded key file e.g. `C:\Users\acer\tunel-key.pem`):

```powershell
scp -i C:\Users\acer\tunel-key.pem server\install.sh ubuntu@SUNUCU_IP:/tmp/install.sh
ssh -i C:\Users\acer\tunel-key.pem ubuntu@SUNUCU_IP
# sunucuda:
sudo bash /tmp/install.sh
```

If `ssh` says "UNPROTECTED PRIVATE KEY FILE", narrow down the permissions of the key file:

```powershell
icacls C:\Users\acer\tunel-key.pem /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

The script asks in order:

- **Domain name:** `vpn.alanadiniz.com`
- **Let's Encrypt email:** for certificate warnings (e.g. `ben@ornek.com`)
- **Proxy username:** e.g. `acer` (default `kullanici`)
- **Proxy password:** at least 12 characters; eventually it does not appear on the screen.

### With environment variables (no questions asked)

```bash
sudo DOMAIN=vpn.alanadiniz.com EMAIL=ben@ornek.com PROXY_USER=acer PROXY_PASS='en-az-12-karakterli-sifre' bash /tmp/install.sh
```

Optional variants: `PORT` (default `8443`), `GOST_VERSION` (e.g. `3.3.3`; if left blank, the latest version is tried).

> To avoid writing passwords in the shell history, choose interactive installation or assigning variables with `read -rsp` before the command.

### Post-installation verification

On the server:

```bash
systemctl status gost --no-pager
journalctl -u gost -n 30 --no-pager
ss -tlnp | grep -E ':8443|:80'
```

From your own computer (PowerShell):

```powershell
curl.exe -x https://KULLANICI:SIFRE@vpn.alanadiniz.com:8443 https://api.ipify.org
```

The returned IP must be the public IP of your server. If the password contains characters such as `@ : / # ?`, URL-encode for `curl` may be required; There is no such problem in the plugin (username/password are separate fields).

### Information you will enter into the plugin

| Plugin area | Value |
|---|---|
| Proxy type | `HTTPS (önerilen — TLS şifreli)` |
| Server address | `vpn.alanadiniz.com` |
| Port | `8443` (or that if you replaced it with `PORT`) |
| Username | `PROXY_USER` |
| Password | `PROXY_PASS` |

---

## 4. Manual installation (without using install.sh)
If you don't want to run the script, here are the steps:

```bash
# 1) Paketler
sudo apt-get update && sudo apt-get install -y curl ca-certificates certbot

# 2) gost (mimariye göre: amd64 veya arm64)
V=3.3.3; ARCH=arm64   # x86_64 için ARCH=amd64
curl -fL -o /tmp/gost.tar.gz "https://github.com/go-gost/gost/releases/download/v${V}/gost_${V}_linux_${ARCH}.tar.gz"
tar -xzf /tmp/gost.tar.gz -C /tmp gost
sudo install -m 0755 /tmp/gost /usr/local/bin/gost

# 3) Yerel güvenlik duvarı (Oracle Ubuntu imajlarında iptables REJECT kuralı vardır)
sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT
sudo iptables -I INPUT 1 -p tcp --dport 8443 -j ACCEPT
sudo apt-get install -y iptables-persistent && sudo netfilter-persistent save

# 4) Sertifika (DNS A kaydı hazır olmalı)
sudo certbot certonly --standalone --agree-tos -m ben@ornek.com -d vpn.alanadiniz.com

# 5) Kullanıcı, dizin, sertifika kopyaları
sudo useradd --system --home-dir /etc/gost --shell /usr/sbin/nologin gost || true
sudo install -d -m 0750 -o root -g gost /etc/gost
sudo install -m 0644 -o root -g gost /etc/letsencrypt/live/vpn.alanadiniz.com/fullchain.pem /etc/gost/cert.pem
sudo install -m 0640 -o root -g gost /etc/letsencrypt/live/vpn.alanadiniz.com/privkey.pem /etc/gost/key.pem

# 6) Yapılandırma: gost.yml.example dosyasını /etc/gost/gost.yml olarak kopyalayıp düzenleyin
sudo install -m 0640 -o root -g gost gost.yml.example /etc/gost/gost.yml
sudo nano /etc/gost/gost.yml
```

Contents of `/etc/gost/gost.yml` (same as sample file):

```yaml
services:
  - name: tunel-proxy
    addr: ":8443"
    handler:
      type: http
      auth:
        username: 'KULLANICI_ADI'
        password: 'GUCLU_SIFRE'
    listener:
      type: tls
      tls:
        certFile: /etc/gost/cert.pem
        keyFile: /etc/gost/key.pem
```

Systemd service (`/etc/systemd/system/gost.service`):

```ini
[Unit]
Description=Tunel HTTPS Proxy (gost)
Documentation=https://gost.run
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gost
Group=gost
ExecStart=/usr/local/bin/gost -C /etc/gost/gost.yml
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=/etc/gost
LimitNOFILE=1048576

[Install]
WantedBy=multi-user.target
```

```bash
sudo systemctl daemon-reload
sudo systemctl enable --now gost
sudo systemctl status gost --no-pager
```

For certificate renewal: When renewing `certbot.timer` (included), copies of `/etc/gost/cert.pem` and `key.pem` need to be updated and service must be restarted. `install.sh` installs `/etc/letsencrypt/renewal-hooks/deploy/tunel-gost.sh` file for this; Add this hook in manual installation.

---

## 5. Daily use

| Transaction | Command |
|---|---|
| Status | `systemctl status gost` |
| Live diary | `journalctl -u gost -f` |
| Restart | `sudo systemctl restart gost` |
| See configuration | `sudo cat /etc/gost/gost.yml` |
| Change password | `sudo nano /etc/gost/gost.yml` → change the line `password` → `sudo systemctl restart gost` → edit the server in the plugin and enter the new password |
| Try renewing certificate | `sudo certbot renew --dry-run` |
| Check timer | `systemctl list-timers | grep certbot` |
| Listening ports | `ss -tlnp | grep gost` |

**Certificate renewal:** Let's Encrypt certificates are valid for 90 days; certbot timer automatically refreshes in the last 30 days. Refresh is done via 80/tcp with the `--standalone`; so keep 80/tcp turned on in the VCN security list. If you don't want to keep 80/tcp on, you can switch to DNS-01 validation (provider API required); In this case, you can close the port other than 443/8443.

**Logging:** gost does not log access by default (only error/start lines fall into the systemd journal).

---

## 6. Troubleshooting

| Symptom | Possible cause / solution |
|---|---|
| Plugin: "The server could not be reached..." | 1) There is no 8443/tcp in the VCN Security List. 2) No local iptables rule: See with `sudo iptables -L INPUT -n --line-numbers`, re-run `install.sh`. 3) `systemctl status gost` passive. 4) DNS A record is looking at wrong IP (`nslookup`). 5) Address/port is wrong in the plugin. |
| `certbot` failed: "Timeout during connect" | The DNS A record is not facing the server, is not propagated, or 80/tcp is turned off in both VCN and iptables. `sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT` and VCN rule; Check out `dig +short vpn.alanadiniz.com` (or `nslookup`). |
| `curl: (35) … SSL connect error / handshake failure` | Certificate does not match domain (installed with wrong domain) or Cloudflare orange cloud is on. Make a gray cloud; Correct the domain name and re-obtain the certificate. |
| Connecting but "Connected — problematic" / red `!` | Watchdog could not verify the exit IP. `systemctl status gost` and `journalctl -u gost -n 50` on the server; Check internet access and time zone (`timedatectl`). |
| `gost` service does not start | Look at the output of `journalctl -u gost -n 50 --no-pager`: usually YAML syntax (quotes) or certificate file permissions (`/etc/gost/key.pem` should be `root:gost 0640`). |
| When connected, the internet is completely gone | When the server is not up, Chrome traffic is forced to proxy; press **Disconnect** from the popup (or `chrome://settings/system` → turn off proxy). The plugin rolls back the settings on unsuccessful connection, but if the server subsequently crashes, it is necessary to disconnect. |
| No access after reboot | iptables rules may not have persisted: rerun `sudo netfilter-persistent save` or `install.sh` (certificate will not be reimported if present). |
| Plugin says "Proxy settings could not be applied" | In Chrome, proxy settings may be locked by a policy; Check out `chrome://policy`. |

Quick checks on the server:

```bash
# Servis ayakta mı, port dinliyor mu?
systemctl is-active gost; ss -tlnp | grep :8443

# Yerel proxy testi (sertifika doğrulaması atlanır)
curl -fsS --max-time 15 --proxy-insecure -x https://127.0.0.1:8443 \
  --proxy-user 'KULLANICI:SIFRE' https://api.ipify.org

# Dışarıdan erişim testi (kendi bilgisayarınızdan)
curl.exe -v -x https://KULLANICI:SIFRE@vpn.alanadiniz.com:8443 https://api.ipify.org
```

---

## 7. Uninstall

```bash
sudo systemctl disable --now gost
sudo rm /etc/systemd/system/gost.service /etc/letsencrypt/renewal-hooks/deploy/tunel-gost.sh
sudo systemctl daemon-reload
sudo rm -rf /etc/gost /usr/local/bin/gost
sudo userdel gost
# İsteğe bağlı: sertifikayı sil
sudo certbot delete --cert-name vpn.alanadiniz.com
# İsteğe bağlı: kuralları kaldır
sudo iptables -D INPUT -p tcp --dport 80 -j ACCEPT
sudo iptables -D INPUT -p tcp --dport 8443 -j ACCEPT
sudo netfilter-persistent save
```
To delete the instance in Oracle: *Compute → Instances → instance → Terminate*; If you do not use free resources, there will be no additional charges on your account.

---

## 8. Safety tips

- The password should be at least 12–16 characters, random and for this purpose only; It should not be the same as your administrator password.
- Protect your SSH key well; In the Oracle security list, restrict 22/tcp to your own IP if possible.
- If you want to change the proxy port (8443) to a non-standard port, you can install it with `PORT=...`; security is based on Basic Auth + TLS, hiding the port is not a security measure.
- This server is for your use only; Do not share identification information. Note that Gost does not keep access logs; If you want to keep your own traffic records, you can also examine gost's logger settings.
- Keep the server up to date: `sudo apt-get update && sudo apt-get upgrade -y` (gost binary is not affected by this; to update it can be run again `GOST_VERSION=...` or `install.sh` with the latest version).

---

## 9. Second server (automatic backup)

It is best to open a second server in a different region for the backup/failover feature of the plugin:

1. Get a second VPS/Instance (e.g. if the first one is Frankfurt, the second one is Amsterdam or USA).
2. Steps 1–3 in this file. Repeat the steps for the second server (different domain or a second A record of the same domain; e.g. `vpn2.alanadiniz.com`).
3. Add the second server via Plugin Settings → **New Server**.
4. Make sure that **Switch to backup server if connection drops** is turned on (default is on).

The plugin checks the output IP every minute while connected; If the first server goes down, the other servers in the list are tried one by one and the first server that works is switched to. In ready-made free proxies, when choosing a backup, the same country is first tried, then other countries are tried according to the delay.

---

## Alternative 10: Xray + VLESS + REALITY (versus deep packet inspection)

Some networks/countries may detect and block the standard HTTPS proxy handshake. In this case, REALITY shows the connection as a normal TLS visit to a real large site (default `www.microsoft.com`).

### Server setup

```bash
sudo bash server/install-xray.sh
# veya parametrelerle:
sudo PORT=443 REALITY_DOMAIN=www.microsoft.com bash server/install-xray.sh
```

The script installs the Don't forget to turn on **443/tcp** in the Oracle VCN Security List as well.

### Client (use with this plugin)

The Chrome extension cannot run Xray internally; local requires an Xray/SOCKS bridge:

1. Download the Windows version of [Xray-core](https://github.com/XTLS/Xray-core/releases) and extract it to a folder (or use a client like v2rayN/NekoBox).
2. Copy the `server/xray-client-config.example.json` file as `config.json` and fill in the `SUNUCU_IP`, `UUID`, `PUBLIC_KEY`, `SHORT_ID` fields with the output of the server script.
3. Run in the same folder: `xray.exe run -c config.json` → `127.0.0.1:10808` in the local SOCKS5 port opens.
4. Plugin → Settings → New Server:
   - Type: **SOCKS5**
   - Address: `127.0.0.1`
   - Port: `10808`
   - Username/password: empty
5. Select this node from the popup and press Connect. Chrome traffic enters the REALITY tunnel via the local SOCKS bridge.
> Note: Since the REALITY server uses 443, you can still use 8443 for gost HTTPS proxy on the same machine; Two services can run together on different ports. You can create a Task Scheduler task in Windows to automatically run the native Xray client at startup.