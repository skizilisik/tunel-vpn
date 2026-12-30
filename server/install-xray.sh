#!/usr/bin/env bash
#
# Tunel - Xray-core (VLESS + REALITY) installer (optional, alternative to gost HTTPS)
#
# Why: REALITY makes the proxy handshake look like normal TLS to a well-known
# site and is more resistant to deep-packet inspection than a plain proxy.
# The Chrome extension cannot run Xray itself; you run a local Xray client
# (or v2rayN/NekoBox etc.) that exposes SOCKS5 on 127.0.0.1:10808, then add
# that as a SOCKS5 node in the extension. See xray-client-config.example.json.
#
# Tested target: Ubuntu/Debian (root). Oracle Cloud Always Free works.
#
# Usage:
#   sudo bash install-xray.sh
#   sudo REALITY_DOMAIN=www.microsoft.com PORT=443 bash install-xray.sh
#
set -euo pipefail

PORT="${PORT:-443}"
REALITY_DOMAIN="${REALITY_DOMAIN:-www.microsoft.com}"
CLIENT_SOCKS_PORT="${CLIENT_SOCKS_PORT:-10808}"
XRAY_CONF="/usr/local/etc/xray/config.json"

if [[ "$(id -u)" -ne 0 ]]; then
  echo "Run as root: sudo bash install-xray.sh" >&2
  exit 1
fi

echo "==> [1/6] Dependencies"
export DEBIAN_FRONTEND=noninteractive
apt-get update -y
apt-get install -y curl ca-certificates jq qrencode || true

echo "==> [2/6] Xray-core (official installer)"
if ! command -v xray >/dev/null 2>&1; then
  bash -c "$(curl -L https://github.com/XTLS/Xray-install/raw/main/install-release.sh)" @ install
fi
xray version | head -n 1

echo "==> [3/6] Keys and UUID"
UUID="$(xray uuid)"
KEYS="$(xray x25519)"
PRIVATE_KEY="$(printf '%s\n' "$KEYS" | awk -F': ' '/Private/{print $2; exit}')"
PUBLIC_KEY="$(printf '%s\n' "$KEYS" | awk -F': ' '/Public/{print $2; exit}')"
SHORT_ID="$(head -c 8 /dev/urandom | xxd -p)"

if [[ -z "$PRIVATE_KEY" || -z "$PUBLIC_KEY" ]]; then
  echo "Could not parse x25519 keys. Xray output was:" >&2
  echo "$KEYS" >&2
  exit 1
fi

echo "==> [4/6] Server config $XRAY_CONF"
mkdir -p /usr/local/etc/xray
cat > "$XRAY_CONF" <<JSON
{
  "log": { "loglevel": "warning" },
  "inbounds": [
    {
      "listen": "0.0.0.0",
      "port": ${PORT},
      "protocol": "vless",
      "settings": {
        "clients": [
          { "id": "${UUID}", "flow": "xtls-rprx-vision" }
        ],
        "decryption": "none"
      },
      "streamSettings": {
        "network": "tcp",
        "security": "reality",
        "realitySettings": {
          "show": false,
          "dest": "${REALITY_DOMAIN}:443",
          "xver": 0,
          "serverNames": [ "${REALITY_DOMAIN}" ],
          "privateKey": "${PRIVATE_KEY}",
          "shortIds": [ "${SHORT_ID}" ]
        }
      }
    }
  ],
  "outbounds": [
    { "protocol": "freedom", "tag": "direct" },
    { "protocol": "blackhole", "tag": "block" }
  ]
}
JSON
chmod 0640 "$XRAY_CONF"

echo "==> [5/6] Firewall + service"
if command -v ufw >/dev/null 2>&1 && ufw status 2>/dev/null | grep -q "Status: active"; then
  ufw allow "${PORT}/tcp" || true
fi
# Oracle Ubuntu images ship a REJECT rule at the end of INPUT
if command -v iptables >/dev/null 2>&1; then
  iptables -I INPUT 1 -p tcp --dport "${PORT}" -j ACCEPT || true
  if command -v netfilter-persistent >/dev/null 2>&1; then
    netfilter-persistent save || true
  fi
fi
systemctl enable xray >/dev/null 2>&1 || true
systemctl restart xray
sleep 1
systemctl --no-pager --full status xray | head -n 12 || true

SERVER_IP="$(curl -fsS --max-time 10 https://api.ipify.org || echo SUNUCU_IP)"
VLESS_LINK="vless://${UUID}@${SERVER_IP}:${PORT}?encryption=none&flow=xtls-rprx-vision&security=reality&sni=${REALITY_DOMAIN}&fp=chrome&pbk=${PUBLIC_KEY}&sid=${SHORT_ID}&type=tcp#Tunel-REALITY"

echo
echo "==> [6/6] DONE"
echo "------------------------------------------------------------------"
echo "VLESS/REALITY client link (import into v2rayN/NekoBox/Xray client):"
echo "$VLESS_LINK"
echo
echo "For the Tunel Chrome extension with a local Xray client:"
echo "  1) Copy server/xray-client-config.example.json to config.json"
echo "     and fill UUID, PUBLIC_KEY, SHORT_ID, SERVER_IP."
echo "  2) Run locally:  xray run -c config.json"
echo "     (it opens SOCKS5 on 127.0.0.1:${CLIENT_SOCKS_PORT})"
echo "  3) Extension -> Ayarlar -> Yeni Sunucu:"
echo "       Tur: SOCKS5, Adres: 127.0.0.1, Port: ${CLIENT_SOCKS_PORT}"
echo "       Kullanici adi/sifre: bos"
echo
if command -v qrencode >/dev/null 2>&1; then
  echo "QR (mobile clients):"
  qrencode -t ansiutf8 <<< "$VLESS_LINK" || true
fi
echo "------------------------------------------------------------------"
echo "Cloud note: allow ${PORT}/tcp in the VCN Security List as well."
