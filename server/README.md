# Sunucu Kurulumu — gost HTTPS Proxy (Oracle Cloud Always Free)

Bu klasör, Tünel eklentisinin bağlanacağı **HTTPS proxy** sunucusunu kurar. Sunucu tarafında kullanılan tek bileşen MIT lisanslı [`gost`](https://github.com/go-gost/gost) v3'tür; TLS sertifikası Let's Encrypt'ten alınır.

```
İstemci (Chrome) ──TLS + HTTP CONNECT + Basic Auth──► gost (8443/tcp) ──► İnternet
```

Herhangi bir Ubuntu/Debian VPS üzerinde de çalışır (Hetzner, DigitalOcean, Contabo, kendi makinanız…). Oracle Cloud Always Free kısmı ücretsiz seçenek içindir.

> **Not:** Eklenti (v1.1.0+) hazır ücretsiz proxy'lerle kurulum gerektirmeden de çalışır. Bu sunucu isteğe bağlıdır; bankacılık/e-posta gibi hassas oturumlarda ve şifreli proxy bağlantısı istediğinizde kullanılır (hazır proxy'ler `http`, bu sunucu `https` + TLS sunar).

---

## 1. Oracle Cloud Always Free'de instance açma

1. **Hesap:** <https://cloud.oracle.com> üzerinden Always Free hesabı oluşturun. Telefon ve kart doğrulaması istenir; Always Free kaynaklarında ücret alınmaz. Kayıt sırasında mutlaka **Always Free** seçeneklerini seçin.
2. **Bölge (home region):** Size yakın bir bölge seçin (ör. Almanya–Frankfurt, Hollanda–Amsterdam, İsveç–Stockholm). Always Free ARM (A1) kaynakları **yalnızca ana bölgede** açılabilir; sonradan değiştirilemez.
3. **Instance oluşturma:** *Compute → Instances → Create instance*
   - **Image:** Ubuntu 24.04 (veya 22.04), Always Free uygun imaj.
   - **Shape:**
     - `VM.Standard.A1.Flex` (ARM Ampere) — Always Free toplam 4 OCPU / 24 GB RAM. Örn. 1 OCPU / 6 GB yeter değer; 4 OCPU / 24 GB da tek instance'a verilebilir.
     - veya `VM.Standard.E2.1.Micro` (AMD x86, 1/8 OCPU, 1 GB RAM).
     - A1 için "Out of host capacity" hatası alırsanız farklı bir Availability Domain deneyin veya birkaç saat sonra tekrar deneyin; sayfayı yenileyip yeniden denemek yaygın çözümdür.
   - **Networking:** Public subnet seçin ve **Assign a public IPv4 address** açık olsun. Instance'ın genel IP'sini not edin.
   - **SSH keys:** "Generate a key pair for me" seçip özel anahtarı (`.key`) indirin. (Kendi anahtarınızı da yükleyebilirsiniz.)
   - Boot volume varsayılanı (~47 GB) Always Free 200 GB blok depolama limiti içindedir.
4. **Güvenlik listesi (VCN Security List):** *Networking → Virtual Cloud Networks → VCN'niz → Security Lists → Default Security List → Add Ingress Rules* ile iki kural ekleyin:

   | Source | IP Protocol | Destination Port Range | Amaç |
   |---|---|---|---|
   | `0.0.0.0/0` | TCP | `80` | Let's Encrypt sertifika doğrulama + otomatik yenileme |
   | `0.0.0.0/0` | TCP | `8443` | Proxy (farklı `PORT` kullanacaksanız onu yazın) |

   > VCN'de Internet Gateway ve varsayılan route table (`0.0.0.0/0 → Internet Gateway`) hazır gelir; public subnet kullandıysanız ek ayar gerekmez.
   >
   > **Oracle Ubuntu imajlarındaki yerel iptables:** Bu imajlarda `INPUT` zincirinin sonunda REJECT kuralı vardır. `install.sh` gerekli `ACCEPT` kurallarını `iptables` ile ekler ve `netfilter-persistent` ile kalıcı yapar. Elle kurulum yapıyorsanız bunu unutmayın (aşağıda komutları var).

> **Not (Always Free geri kazanma):** Oracle, Always Free ARM instance'larını uzun süre hareketsiz kalırsa geri alabilir. Sunucunuz sürekli açık kalacağı için risk düşüktür; istenirse hesabı Kullandıkça Öde (PAYG)'ye yükseltmek bu riski azaltır. Always Free limitleri içinde kaldığınız sürece ücret çıkmaz; limit dışına çıkmamaya dikkat edin.

---

## 2. Alan adı (DNS)

Let's Encrypt'in sertifika verebilmesi için alan adınızın bir A kaydı sunucunuzun genel IP'sine bakmalıdır:

- Örnek: `vpn.alanadiniz.com` → `A` → `SUNUCU_PUBLIC_IP` (TTL 300 sn veya otomatik).
- Cloudflare kullanıyorsanız kaydı **DNS only** (gri bulut) yapın. Turuncu bulut (proxy) açıkken 8443/TLS trafiği Cloudflare üzerinden geçer ve bu kurulum çalışmaz.
- Kaydı doğrulayın:

  ```powershell
  nslookup vpn.alanadiniz.com 8.8.8.8
  ```

  Dönen adres sunucunuzun IP'si olmalı. DNS yayılması birkaç dakika sürebilir.

---

## 3. Kurulum (`install.sh`)

Betik Ubuntu/Debian içindir ve root olarak çalıştırılmalıdır. Yaptıkları:

1. `curl`, `ca-certificates`, `certbot` paketlerini kurar.
2. `gost` v3'ü indirir (`/usr/local/bin/gost`). Sürüm sabitlenmediyse GitHub'daki en son sürüm sorgulanır; olmazsa `3.3.3` kullanılır.
3. Yerel güvenlik duvarında 80/tcp ve proxy portunu açar (ufw varsa + iptables, kalıcı).
4. `certbot certonly --standalone` ile Let's Encrypt sertifikasını alır (80/tcp gerekir; mevcut sertifika varsa yeniden almaz).
5. `/etc/gost/gost.yml` dosyasını yazar (`http` handler + Basic auth + `tls` listener) ve sertifikaları `/etc/gost/` altına `root:gost` izinleriyle kopyalar.
6. `gost` systemd servisini oluşturur, etkinleştirir ve başlatır (ayrıcalıksız `gost` kullanıcısı, sandbox ayarları).
7. Let's Encrypt yenilemesinde sertifikaları kopyalayıp servisi yeniden başlatan deploy hook'u kurar.
8. Yerel bir proxy testi çalıştırır ve eklentiye gireceğiniz bilgileri özetler.

### Kopyala ve çalıştır

Windows'ta PowerShell'den (indirdiğiniz anahtar dosyası örn. `C:\Users\acer\tunel-key.pem`):

```powershell
scp -i C:\Users\acer\tunel-key.pem server\install.sh ubuntu@SUNUCU_IP:/tmp/install.sh
ssh -i C:\Users\acer\tunel-key.pem ubuntu@SUNUCU_IP
# sunucuda:
sudo bash /tmp/install.sh
```

`ssh` "UNPROTECTED PRIVATE KEY FILE" derse anahtar dosyasının izinlerini daraltın:

```powershell
icacls C:\Users\acer\tunel-key.pem /inheritance:r /grant:r "$($env:USERNAME):(R)"
```

Betik sırayla sorar:

- **Alan adı:** `vpn.alanadiniz.com`
- **Let's Encrypt e-posta:** sertifika uyarıları için (örn. `ben@ornek.com`)
- **Proxy kullanıcı adı:** örn. `acer` (varsayılan `kullanici`)
- **Proxy şifresi:** en az 12 karakter; sonunda ekranda görünmez.

### Ortam değişkenleriyle (soru sormadan)

```bash
sudo DOMAIN=vpn.alanadiniz.com EMAIL=ben@ornek.com PROXY_USER=acer PROXY_PASS='en-az-12-karakterli-sifre' bash /tmp/install.sh
```

İsteğe bağlı değişkenler: `PORT` (varsayılan `8443`), `GOST_VERSION` (örn. `3.3.3`; boş bırakılırsa en son sürüm denenir).

> Kabuk geçmişine şifre yazmamak için etkileşimli kurulumu veya komuttan önce `read -rsp` ile değişken atamayı tercih edin.

### Kurulum sonrası doğrulama

Sunucuda:

```bash
systemctl status gost --no-pager
journalctl -u gost -n 30 --no-pager
ss -tlnp | grep -E ':8443|:80'
```

Kendi bilgisayarınızdan (PowerShell):

```powershell
curl.exe -x https://KULLANICI:SIFRE@vpn.alanadiniz.com:8443 https://api.ipify.org
```

Dönen IP sunucunuzun public IP'si olmalı. Şifrede `@ : / # ?` gibi karakterler varsa `curl` için URL-encode gerekebilir; eklentide böyle bir sorun yoktur (kullanıcı adı/şifre ayrı alanlardır).

### Eklentiye gireceğiniz bilgiler

| Eklenti alanı | Değer |
|---|---|
| Proxy türü | `HTTPS (önerilen — TLS şifreli)` |
| Sunucu adresi | `vpn.alanadiniz.com` |
| Port | `8443` (veya `PORT` ile değiştirdiyseniz o) |
| Kullanıcı adı | `PROXY_USER` |
| Şifre | `PROXY_PASS` |

---

## 4. Elle kurulum (install.sh kullanmadan)

Betiği çalıştırmak istemiyorsanız adımlar:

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

`/etc/gost/gost.yml` içeriği (örnek dosyanın aynısı):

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

Systemd servisi (`/etc/systemd/system/gost.service`):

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

Sertifika yenilemesi için: `certbot.timer` (paketle gelir) yenileyince `/etc/gost/cert.pem` ve `key.pem` kopyalarının güncellenmesi ve servisin yeniden başlaması gerekir. `install.sh` bunun için `/etc/letsencrypt/renewal-hooks/deploy/tunel-gost.sh` dosyasını kurar; elle kurulumda bu hook'u da ekleyin.

---

## 5. Günlük kullanım

| İşlem | Komut |
|---|---|
| Durum | `systemctl status gost` |
| Canlı günlük | `journalctl -u gost -f` |
| Yeniden başlat | `sudo systemctl restart gost` |
| Yapılandırmayı gör | `sudo cat /etc/gost/gost.yml` |
| Şifre değiştir | `sudo nano /etc/gost/gost.yml` → `password` satırını değiştir → `sudo systemctl restart gost` → eklentide sunucuyu düzenleyip yeni şifreyi girin |
| Sertifika yenilemeyi dene | `sudo certbot renew --dry-run` |
| Zamanlayıcıyı kontrol et | `systemctl list-timers | grep certbot` |
| Dinlenen portlar | `ss -tlnp | grep gost` |

**Sertifika yenileme:** Let's Encrypt sertifikaları 90 gündür; certbot zamanlayıcısı son 30 günde otomatik yeniler. Yenileme `--standalone` ile 80/tcp üzerinden yapılır; bu yüzden VCN güvenlik listesinde 80/tcp'yi açık tutun. 80/tcp'yi açık tutmak istemiyorsanız DNS-01 doğrulamasına (sağlayıcı API'si gerekir) geçebilirsiniz; bu durumda 443/8443 dışındaki portu kapatabilirsiniz.

**Günlük:** gost varsayılan olarak erişim günlüğü yazmaz (yalnızca hata/başlangıç satırları systemd journal'a düşer).

---

## 6. Sorun giderme

| Belirti | Olası neden / çözüm |
|---|---|
| Eklenti: "Sunucuya ulaşılamadı…" | 1) VCN Security List'te 8443/tcp yok. 2) Yerel iptables kuralı yok: `sudo iptables -L INPUT -n --line-numbers` ile bakın, `install.sh`'ı yeniden çalıştırın. 3) `systemctl status gost` pasif. 4) DNS A kaydı yanlış IP'ye bakıyor (`nslookup`). 5) Eklentide adres/port yanlış. |
| `certbot` başarısız: "Timeout during connect" | DNS A kaydı sunucuya bakmıyor, yayılmamış veya 80/tcp hem VCN'de hem iptables'ta kapalı. `sudo iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT` ve VCN kuralı; `dig +short vpn.alanadiniz.com` (veya `nslookup`) kontrol edin. |
| `curl: (35) … SSL connect error / handshake failure` | Sertifika alan adıyla eşleşmiyor (yanlış alan adıyla kurulum) veya Cloudflare turuncu bulut açık. Gri bulut yapın; alan adını düzeltip sertifikayı yeniden alın. |
| Bağlanıyor ama "Bağlı — sorunlu" / kırmızı `!` | Watchdog çıkış IP'sini doğrulayamadı. Sunucuda `systemctl status gost` ve `journalctl -u gost -n 50`; internet erişimi ve saat dilimi (`timedatectl`) kontrol edin. |
| `gost` servisi başlamıyor | `journalctl -u gost -n 50 --no-pager` çıktısına bakın: genelde YAML sözdizimi (tırnaklar) veya sertifika dosyası izinleri (`/etc/gost/key.pem` `root:gost 0640` olmalı). |
| Bağlanınca internet tamamen gidiyor | Sunucu ayakta değilken Chrome trafiği proxy'ye zorlanır; popup'tan **Bağlantıyı Kes**'e basın (veya `chrome://settings/system` → proxy'yi kapatın). Eklenti başarısız bağlanmada ayarları geri alır, ancak sunucu sonradan çökerse bağlantıyı kesmek gerekir. |
| Yeniden başlatma sonrası erişim yok | iptables kuralları kalıcı olmamış olabilir: `sudo netfilter-persistent save` veya `install.sh`'ı tekrar çalıştırın (sertifika varsa yeniden alınmaz). |
| Eklenti "Proxy ayarları uygulanamadı" diyor | Chrome'da proxy ayarları bir ilke (policy) ile kilitlenmiş olabilir; `chrome://policy` kontrol edin. |

Sunucuda hızlı kontroller:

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

## 7. Kaldırma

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

Oracle'da instance'ı silmek için *Compute → Instances → instance → Terminate*; ücretsiz kaynakları kullanmadığınızda hesabınızda ek ücret oluşmaz.

---

## 8. Güvenlik ipuçları

- Şifre en az 12–16 karakter, rastgele ve yalnızca bu iş için olsun; yönetici parolanızla aynı olmasın.
- SSH anahtarınızı iyi koruyun; Oracle güvenlik listesinde 22/tcp'yi mümkünse kendi IP'nize kısıtlayın.
- Proxy portunu (8443) standart dışı bir portla değiştirmek isterseniz `PORT=...` ile kurabilirsiniz; güvenlik Basic Auth + TLS'e dayanır, portu gizlemek güvenlik önlemi değildir.
- Bu sunucu yalnızca sizin kullanımınız içindir; kimlik bilgilerini paylaşmayın. Gost'un erişim günlüğü tutmadığını unutmayın; kendi trafik kayıtlarınızı tutmak isterseniz gost'un logger ayarlarını ayrıca inceleyebilirsiniz.
- Sunucuyu güncel tutun: `sudo apt-get update && sudo apt-get upgrade -y` (gost ikilisi bundan etkilenmez; güncellemek için `GOST_VERSION=...` veya en son sürümle `install.sh` tekrar çalıştırılabilir).

---

## 9. İkinci sunucu (otomatik yedek)

Eklentinin yedek/failover özelliği için farklı bir bölgede ikinci bir sunucu açmak en iyi yöntemdir:

1. İkinci bir VPS/Instance alın (örneğin birincisi Frankfurt ise ikincisi Amsterdam veya ABD).
2. Bu dosyadaki 1–3. adımları ikinci sunucu için tekrarlayın (farklı alan adı veya aynı alan adının ikinci bir A kaydı; örn. `vpn2.alanadiniz.com`).
3. Eklenti Ayarlar → **Yeni Sunucu** ile ikinci sunucuyu da ekleyin.
4. **Bağlantı koparsa yedek sunucuya geç** seçeneğinin açık olduğundan emin olun (varsayılan açık).

Eklenti bağlıyken dakikada bir çıkış IP'sini kontrol eder; birinci sunucu düşerse listedeki diğer sunucular sırayla denenir ve çalışan ilk sunucuya geçilir. Hazır ücretsiz proxy'lerde ise yedek seçiminde önce aynı ülke, sonra diğer ülkeler gecikmeye göre denenir.

---

## 10. Alternatif: Xray + VLESS + REALITY (derin paket incelemesine karşı)

Bazı ağlar/ülkeler standart HTTPS proxy el sıkışmasını tespit edip engelleyebilir. Bu durumda REALITY, bağlantıyı gerçek bir büyük siteye (varsayılan `www.microsoft.com`) normal TLS ziyareti gibi gösterir.

### Sunucu kurulumu

```bash
sudo bash server/install-xray.sh
# veya parametrelerle:
sudo PORT=443 REALITY_DOMAIN=www.microsoft.com bash server/install-xray.sh
```

Betik Xray-core'u kurar, UUID/x25519 anahtarları/shortId üretir, REALITY yapılandırmasını yazar, 443/tcp güvenlik duvarı kurallarını ekler ve bitiminde bir `vless://...` bağlantı bağlantısı ile QR çıktısı verir. Oracle VCN Security List'te de **443/tcp**'yi açmayı unutmayın.

### İstemci (bu eklentiyle kullanım)

Chrome eklentisi Xray'i kendi içinde çalıştıramaz; yerelde bir Xray/SOCKS köprüsü gerekir:

1. [Xray-core](https://github.com/XTLS/Xray-core/releases) Windows sürümünü indirip bir klasöre çıkarın (veya v2rayN/NekoBox gibi bir istemci kullanın).
2. `server/xray-client-config.example.json` dosyasını `config.json` olarak kopyalayıp içindeki `SUNUCU_IP`, `UUID`, `PUBLIC_KEY`, `SHORT_ID` alanlarını sunucu betiğinin çıktısıyla doldurun.
3. Aynı klasörde çalıştırın: `xray.exe run -c config.json` → yerelde `127.0.0.1:10808` SOCKS5 kapısı açılır.
4. Eklenti → Ayarlar → Yeni Sunucu:
   - Tür: **SOCKS5**
   - Adres: `127.0.0.1`
   - Port: `10808`
   - Kullanıcı adı/şifre: boş
5. Popup'tan bu düğümü seçip Bağlan'a basın. Chrome trafiği yerel SOCKS köprüsü üzerinden REALITY tüneline girer.

> Not: REALITY sunucusu 443 kullandığı için aynı makinede gost HTTPS proxy'si için 8443 kullanmaya devam edebilirsiniz; iki servis farklı portlarda birlikte çalışabilir. Yerel Xray istemcisini başlangıçta otomatik çalıştırmak için Windows'ta bir Görev Zamanlayıcı görevi oluşturabilirsiniz.
