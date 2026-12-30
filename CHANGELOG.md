# Değişiklik Günlüğü

Bu proje kişisel kullanım içindir. Sürüm numaraları `major.minor.patch` biçimindedir; hazır proxy listesi ise her gün GitHub Actions tarafından ayrıca yayımlanır (`seed-YYYYMMDD` etiketli ön sürümler).

## [1.2.0] - 2026-12-30

### Eklendi
- **GitHub üzerinden otomatik güncelleme:** Hazır proxy listesi artık GitHub'daki `extension/seed-nodes.json` dosyasından da güncellenebiliyor. Ayarlar → Güncellemeler panelinden açılıp kapatılabilir; varsayılan olarak açık.
- **Yeni sürüm denetimi:** GitHub Releases üzerinden yeni eklenti sürümü denetlenir; popup'ta ve ayarlar sayfasında indirme bağlantılı uyarı gösterilir.
- **Güncellemeler paneli (Ayarlar):** otomatik liste güncelleme anahtarı, sürüm denetim anahtarı, "Şimdi Denetle" düğmesi, son denetim/liste bilgisi ve sürüm notları.
- **MITM / TLS bütünlük kontrolü:** Hazır proxy'ler artık yalnızca IP döndürmekle değil; `google.com/generate_204` ve `cloudflare.com/cdn-cgi/trace` üzerinden sertifika doğrulamasıyla da test edilir. HTTPS trafiğinin sertifikasını değiştiren (araya giren) proxy'ler hem taramada elenir hem de bağlantı sırasında reddedilip yedeğe geçilir.
- **GitHub Actions:**
  - `daily-seed.yml` — her gün 03:23 UTC'de proxy taraması yapar, TLS kontrolünden geçenleri tohum listesine işler, repo'ya işler ve `seed-YYYYMMDD` etiketli günlük ön sürüm olarak listeyi + ham tarama JSON'unu yayımlar.
  - `release.yml` — `v*` etiketlerinde eklentiyi ZIP'leyip GitHub Release'e yükler.
- **Xray (VLESS + REALITY) sunucu betiği:** `server/install-xray.sh` ve `server/xray-client-config.example.json` ile derin paket incelemesine karşı daha dayanıklı ikinci bir protokol seçeneği. Eklenti, yerel Xray/SOCKS köprüsü üzerinden `socks5 127.0.0.1:10808` düğümüyle bağlanır.
- `extension/seed-nodes.json` — tohum listesinin makine tarafından okunabilir JSON kopyası (otomatik güncelleme bunun üzerinden çalışır).

### Değişti
- Tohum listesi TLS doğrulamasından geçen proxy'lerle yeniden oluşturuldu: **13 proxy / 12 ülke** (2026-12-30 anlık görüntüsü). Ücretsiz proxy'ler hızla öldüğü için eklenti içi "Hazır Sunucuları Yenile" ve GitHub günlük güncellemeleri asıl tazelik kaynağıdır.
- Bağlantı ve tarama sondaları artık TLS bütünlük kontrolü de yaptığı için hatalı/araya giren proxy'lerde "HTTPS trafiğine müdahale ediyor" uyarısı gösterilir.
- Testler: mantık testi **135 kontrol**, gerçek Chrome E2E **35 kontrol** (yeni güncelleme ve dinamik tohum doğrulamalarıyla).

### Güvenlik
- Hazır ücretsiz proxy'lerin üçüncü taraf olduğu uyarısı hem popup'ta hem ayarlarda belirginleştirildi. Hassas hesaplarda kendi `gost` HTTPS veya Xray REALITY sunucusu önerilir.

## [1.1.0] - 2026-12-30

### Eklendi
- Kurulumda otomatik yüklenen hazır ücretsiz proxy listesi (ilk sürümde 36 proxy / 29 ülke).
- Popup'ta ülkeye göre gruplanmış, bayraklı ve gecikme etiketli sunucu seçimi.
- "Hazır Sunucuları Yenile" ile eklenti içi canlı proxy taraması (ProxyScrape v4 + mevcut listenin yeniden testi), ilerleme çubuğu ve iptal.
- Hazır proxy bağlantısında aynı ülkeden başlayan otomatik yedek denemeleri (1 + 3) ve watchdog ile sınırlı failover (4 aday).
- Türkçe ülke adları ve bayrak yardımcıları (`countries.js`).
- `tools/scan-free-proxies.ps1` ve `tools/build-seed.ps1`.

## [1.0.0] - 2026-12-30

### Eklendi
- Manifest V3 Chrome eklentisi: tek tıkla bağlan/kes, `chrome.proxy` ile HTTPS/HTTP/SOCKS proxy desteği.
- Basic Auth için `webRequest.onAuthRequired` kimlik doğrulama akışı.
- WebRTC sızıntı koruması (`disable_non_proxied_udp`) ve bağlantı kesilince geri alma.
- Watchdog ile çıkış IP izleme ve yedek sunucuya otomatik geçiş.
- Sunucu ekleme/düzenleme/silme, bypass listesi, JSON yedekleme.
- `gost` v3 HTTPS proxy için `server/install.sh` (Let's Encrypt + systemd + güvenlik duvarı).
- 70 mantık testi ve 29 E2E kontrolü.
