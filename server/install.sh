#!/usr/bin/env bash
#
# Tünel — gost HTTPS proxy kurulum betiği
# Ubuntu / Debian (root) için yazılmıştır. Oracle Cloud Always Free (Ubuntu ARM/AMD)
# veya herhangi bir VPS üzerinde çalışır.
#
# Kullanım (etkileşimli):
#   sudo bash install.sh
#
# Kullanım (ortam değişkenleriyle):
#   sudo DOMAIN=vpn.ornek.com EMAIL=ben@ornek.com PROXY_USER=ben PROXY_PASS='en-az-12-karakter' bash install.sh
#
# İsteğe bağlı: PORT (varsayılan 8443), GOST_VERSION (boşsa GitHub'daki en son
# sürüm sorgulanır, olmazsa 3.3.3 kullanılır)
#
# Ne yapar?
#   1. gost v3'ü indirir (/usr/local/bin/gost)
#   2. 80/tcp ve proxy portunu yerel güvenlik duvarında açar
#   3. Let's Encrypt sertifikası alır (certbot --standalone, 80/tcp gerekir)
#   4. /etc/gost/gost.yml dosyasını yazar (HTTP handler + Basic auth + TLS listener)
#   5. gost'u systemd servisi olarak başlatır
#   6. Sertifika yenilenince gost'u otomatik yeniden başlatan hook'u kurar
#
# ÖNEMLİ: Bulut sağlayıcınızın güvenlik listesinde (ör. Oracle VCN Security List)
# 80/tcp ve PORT/tcp girişlerine izin vermeyi unutmayın. Ayrıca alan adınızın
# A kaydı bu sunucunun genel IP'sine bakmalıdır.

set -euo pipefail

PORT="${PORT:-8443}"
GOST_VERSION="${GOST_VERSION:-}"
GOST_VERSION_FALLBACK="3.3.3"
CONFIG_DIR="/etc/gost"
SERVICE_NAME="gost"
CERT_LIVE_DIR=""

log()  { printf '\n\033[1;34m==>\033[0m %s\n' "$*"; }
warn() { printf '\033[1;33mUYARI:\033[0m %s\n' "$*" >&2; }
die()  { printf '\033[1;31mHATA:\033[0m %s\n' "$*" >&2; exit 1; }

# ---------------------------------------------------------------------------
# Ön kontroller
# ---------------------------------------------------------------------------

[ "$(id -u)" -eq 0 ] || die "Bu betiği root olarak çalıştırın (sudo bash install.sh)."
command -v apt-get >/dev/null 2>&1 || die "Bu betik Ubuntu/Debian (apt) içindir."

if [ -z "${DOMAIN:-}" ]; then
  read -rp "Alan adı (örn. vpn.ornek.com): " DOMAIN
fi
if [ -z "${EMAIL:-}" ]; then
  read -rp "Let's Encrypt e-posta adresi: " EMAIL
fi
if [ -z "${PROXY_USER:-}" ]; then
  read -rp "Proxy kullanıcı adı [kullanici]: " PROXY_USER
  PROXY_USER="${PROXY_USER:-kullanici}"
fi
if [ -z "${PROXY_PASS:-}" ]; then
  read -rsp "Proxy şifresi (en az 12 karakter): " PROXY_PASS
  echo
fi

[ -n "${DOMAIN:-}" ] || die "Alan adı boş olamaz."
[ -n "${EMAIL:-}" ] || die "E-posta boş olamaz."
[ -n "${PROXY_USER:-}" ] || die "Kullanıcı adı boş olamaz."
[ -n "${PROXY_PASS:-}" ] || die "Şifre boş olamaz."
[ "${#PROXY_PASS}" -ge 12 ] || die "Proxy şifresi en az 12 karakter olmalı."
case "$PORT" in ''|*[!0-9]*) die "PORT sayısal olmalı.";; esac
[ "$PORT" -ge 1 ] && [ "$PORT" -le 65535 ] || die "PORT 1-65535 arasında olmalı."
case "$DOMAIN" in *[!a-zA-Z0-9.-]*) die "Geçersiz alan adı: $DOMAIN";; esac
case "$PROXY_USER" in *$'\n'*|*$'\r'*) die "Kullanıcı adı satır sonu içeremez.";; esac
case "$PROXY_PASS" in *$'\n'*|*$'\r'*) die "Şifre satır sonu içeremez.";; esac

# ---------------------------------------------------------------------------
# Paketler
# ---------------------------------------------------------------------------

log "Paketler kuruluyor (curl, ca-certificates, certbot)"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates certbot

# ---------------------------------------------------------------------------
# gost indir
# ---------------------------------------------------------------------------

case "$(uname -m)" in
  x86_64|amd64) ARCH="amd64" ;;
  aarch64|arm64) ARCH="arm64" ;;
  *) die "Desteklenmeyen mimari: $(uname -m)" ;;
esac

# Sürüm sabitlenmediyse GitHub'daki en son sürümü dene; başarısız olursa bilinen sürüme düş
if [ -z "$GOST_VERSION" ]; then
  GOST_VERSION="$(curl -fsSL --max-time 15 -H 'Accept: application/vnd.github+json' \
    https://api.github.com/repos/go-gost/gost/releases/latest 2>/dev/null \
    | sed -n 's/.*"tag_name"[[:space:]]*:[[:space:]]*"v\{0,1\}\([^"]*\)".*/\1/p' | head -n 1 || true)"
  if [ -n "$GOST_VERSION" ]; then
    echo "GitHub'daki en son gost sürümü: v${GOST_VERSION}"
  else
    GOST_VERSION="$GOST_VERSION_FALLBACK"
    echo "En son sürüm sorgulanamadı; sabitlenmiş sürüm kullanılıyor: v${GOST_VERSION}"
  fi
fi

log "gost v${GOST_VERSION} indiriliyor (${ARCH})"
TMP_DIR="$(mktemp -d)"
trap 'rm -rf "$TMP_DIR"' EXIT

GOST_URL="https://github.com/go-gost/gost/releases/download/v${GOST_VERSION}/gost_${GOST_VERSION}_linux_${ARCH}.tar.gz"
curl -fL --retry 3 --connect-timeout 15 -o "$TMP_DIR/gost.tar.gz" "$GOST_URL" \
  || die "gost indirilemedi: $GOST_URL"

tar -xzf "$TMP_DIR/gost.tar.gz" -C "$TMP_DIR"
GOST_BIN="$(find "$TMP_DIR" -maxdepth 2 -type f -name gost | head -n 1)"
[ -n "$GOST_BIN" ] || die "gost ikili dosyası arşiv içinde bulunamadı."
install -m 0755 "$GOST_BIN" /usr/local/bin/gost
/usr/local/bin/gost -V || true

# ---------------------------------------------------------------------------
# Güvenlik duvarı (yerel)
# ---------------------------------------------------------------------------

log "Yerel güvenlik duvarı: 80/tcp (sertifika) ve ${PORT}/tcp (proxy) açılıyor"

if command -v ufw >/dev/null 2>&1; then
  ufw allow 80/tcp >/dev/null 2>&1 || true
  ufw allow "${PORT}/tcp" >/dev/null 2>&1 || true
fi

if command -v iptables >/dev/null 2>&1; then
  # INPUT zincirinde yoksa en başa ACCEPT kuralı ekle
  iptables -C INPUT -p tcp --dport 80 -j ACCEPT 2>/dev/null \
    || iptables -I INPUT 1 -p tcp --dport 80 -j ACCEPT 2>/dev/null \
    || warn "iptables kuralı eklenemedi (80/tcp)."
  iptables -C INPUT -p tcp --dport "$PORT" -j ACCEPT 2>/dev/null \
    || iptables -I INPUT 1 -p tcp --dport "$PORT" -j ACCEPT 2>/dev/null \
    || warn "iptables kuralı eklenemedi (${PORT}/tcp)."

  # Kuralları kalıcı yap (Oracle Cloud Ubuntu imajlarında iptables-persistent yaygındır)
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save >/dev/null 2>&1 || warn "iptables kuralları kaydedilemedi."
  else
    if command -v debconf-set-selections >/dev/null 2>&1; then
      {
        echo "iptables-persistent iptables-persistent/autosave_v4 boolean true"
        echo "iptables-persistent iptables-persistent/autosave_v6 boolean true"
      } | debconf-set-selections 2>/dev/null || true
    fi
    apt-get install -y iptables-persistent >/dev/null 2>&1 || true
    if command -v netfilter-persistent >/dev/null 2>&1; then
      netfilter-persistent save >/dev/null 2>&1 || warn "iptables kuralları kaydedilemedi."
    else
      warn "iptables kuralları kalıcı yapılamadı. Yeniden başlatmadan sonra erişim sorunu yaşarsanız 80/tcp ve ${PORT}/tcp portlarını tekrar açın."
    fi
  fi
else
  warn "iptables bulunamadı; güvenlik duvarı kurallarını elle kontrol edin."
fi

# ---------------------------------------------------------------------------
# Let's Encrypt sertifikası
# ---------------------------------------------------------------------------

log "Let's Encrypt sertifikası alınıyor: ${DOMAIN}"
if [ -d "/etc/letsencrypt/live/${DOMAIN}" ]; then
  echo "Mevcut sertifika bulundu, yeniden alınmıyor."
else
  certbot certonly --standalone --non-interactive --agree-tos -m "$EMAIL" -d "$DOMAIN" \
    || die "Sertifika alınamadı. ${DOMAIN} A kaydının bu sunucuya baktığından ve 80/tcp portunun hem bulut güvenlik listesinde hem yerel güvenlik duvarında açık olduğundan emin olun."
fi
CERT_LIVE_DIR="/etc/letsencrypt/live/${DOMAIN}"

# ---------------------------------------------------------------------------
# gost kullanıcısı, sertifikalar ve yapılandırma
# ---------------------------------------------------------------------------

if ! id -u gost >/dev/null 2>&1; then
  useradd --system --home-dir "$CONFIG_DIR" --shell /usr/sbin/nologin gost
fi
install -d -m 0750 -o root -g gost "$CONFIG_DIR"
install -d -m 0755 /etc/letsencrypt/renewal-hooks/deploy

install -m 0644 -o root -g gost "${CERT_LIVE_DIR}/fullchain.pem" "${CONFIG_DIR}/cert.pem"
install -m 0640 -o root -g gost "${CERT_LIVE_DIR}/privkey.pem" "${CONFIG_DIR}/key.pem"

yaml_escape() { printf "%s" "$1" | sed "s/'/''/g"; }

cat > "${CONFIG_DIR}/gost.yml" <<EOF
services:
  - name: tunel-proxy
    addr: ":${PORT}"
    handler:
      type: http
      auth:
        username: '$(yaml_escape "$PROXY_USER")'
        password: '$(yaml_escape "$PROXY_PASS")'
    listener:
      type: tls
      tls:
        certFile: ${CONFIG_DIR}/cert.pem
        keyFile: ${CONFIG_DIR}/key.pem
EOF
chown root:gost "${CONFIG_DIR}/gost.yml"
chmod 0640 "${CONFIG_DIR}/gost.yml"

# Sertifika yenilendiğinde kopyala ve servisi yeniden başlat
cat > /etc/letsencrypt/renewal-hooks/deploy/tunel-gost.sh <<EOF
#!/usr/bin/env bash
set -e
install -m 0644 -o root -g gost "${CERT_LIVE_DIR}/fullchain.pem" "${CONFIG_DIR}/cert.pem"
install -m 0640 -o root -g gost "${CERT_LIVE_DIR}/privkey.pem" "${CONFIG_DIR}/key.pem"
systemctl restart ${SERVICE_NAME}
EOF
chmod 0755 /etc/letsencrypt/renewal-hooks/deploy/tunel-gost.sh

# ---------------------------------------------------------------------------
# systemd servisi
# ---------------------------------------------------------------------------

log "systemd servisi oluşturuluyor"
cat > "/etc/systemd/system/${SERVICE_NAME}.service" <<EOF
[Unit]
Description=Tunel HTTPS Proxy (gost)
Documentation=https://gost.run
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=gost
Group=gost
ExecStart=/usr/local/bin/gost -C ${CONFIG_DIR}/gost.yml
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadOnlyPaths=${CONFIG_DIR}
LimitNOFILE=1048576

[Install]
WantedBy=multi-user.target
EOF

systemctl daemon-reload
systemctl enable "${SERVICE_NAME}" >/dev/null 2>&1 || true
systemctl restart "${SERVICE_NAME}"
sleep 2

if ! systemctl is-active --quiet "${SERVICE_NAME}"; then
  warn "gost servisi çalışmıyor gibi görünüyor. Günlük:"
  journalctl -u "${SERVICE_NAME}" -n 30 --no-pager || true
  die "Servis başlatılamadı."
fi

# ---------------------------------------------------------------------------
# Yerel test
# ---------------------------------------------------------------------------

log "Yerel bağlantı testi (sertifika doğrulaması atlanıyor, yalnızca test için)"
if curl -fsS --max-time 15 --proxy-insecure \
  -x "https://127.0.0.1:${PORT}" \
  --proxy-user "${PROXY_USER}:${PROXY_PASS}" \
  https://api.ipify.org; then
  echo
  echo "Yerel proxy testi başarılı."
else
  warn "Yerel proxy testi başarısız oldu. 'journalctl -u ${SERVICE_NAME} -n 50 --no-pager' çıktısına bakın."
fi

# ---------------------------------------------------------------------------
# Özet
# ---------------------------------------------------------------------------

cat <<EOF

============================================================
 Kurulum tamamlandı!
============================================================
 Eklentiye gireceğiniz bilgiler:
   Sunucu türü : HTTPS
   Sunucu adı  : ${DOMAIN}
   Port        : ${PORT}
   Kullanıcı   : ${PROXY_USER}
   Şifre       : (kurulumda girdiğiniz şifre)

 Bulut güvenlik listenizde (Oracle VCN Security List / NSG)
 80/tcp ve ${PORT}/tcp girişlerine izin verdiğinizden emin olun.
 80/tcp yalnızca sertifika yenileme sırasında gerekir; ${PORT}/tcp
 proxy portudur.

 Servis durumu : systemctl status ${SERVICE_NAME}
 Günlükler     : journalctl -u ${SERVICE_NAME} -f
 Yapılandırma  : ${CONFIG_DIR}/gost.yml (root:gost, 0640)

 Test (kendi bilgisayarınızdan):
   curl -x "https://${PROXY_USER}:SIFRE@${DOMAIN}:${PORT}" https://api.ipify.org
============================================================
EOF
