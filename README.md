# Tünel — Kişisel Proxy (Chrome Eklentisi + gost Sunucusu)

Chrome trafiğini tek tıkla bir proxy üzerinden yönlendiren, **kişisel kullanım için** yazılmış hafif bir Manifest V3 Chrome eklentisi. İki şekilde çalışır:

1. **Hazır ücretsiz proxy'ler (kurulum gerektirmez):** Eklenti kurulduğu anda TLS doğrulamasından geçmiş çalışan ücretsiz proxy'leri (2026-12-30 anlık görüntüsü: 13 proxy / 12 ülke: İngiltere, Almanya, ABD, Kanada, Singapur, Fransa, Japonya, Hindistan, Hong Kong, Brezilya, Bangladeş, Türkiye, Avustralya…) otomatik yükler. Popup'taki listeden ülke seçip **Bağlan**'a basmak yeterlidir. Liste GitHub Actions ile **her gün** yeniden taranıp GitHub Releases'te `seed-YYYYMMDD` etiketiyle yayımlanır; eklenti de GitHub'dan kendini güncelleyebilir.
2. **Kendi gost sunucunuz (isteğe bağlı, en güvenlisi):** Oracle Cloud Always Free veya herhangi bir VPS üzerinde [`gost`](https://github.com/go-gost/gost) v3 (MIT) ile kendi HTTPS proxy'nizi kurup Ayarlar'dan ekleyebilirsiniz. Alternatif olarak derin paket incelemesine karşı **Xray + VLESS + REALITY** kurulumu da hazır betikle yapılabilir (`server/install-xray.sh`).

- **Tek tıkla bağlan / kes** — Browsec benzeri sade bir popup.
- **Reklamsız, abonelik yok, hesap yok, takip yok** — kod tamamen bu klasörde; dışarıya kullanıcı verisi gönderilmez (bağlantı testi için `api.ipify.org` ve `ipwho.is`, hazır proxy taraması için ProxyScrape v4 API çağrılır).
- **Sıfır derleme adımı** — saf JavaScript/HTML/CSS; Node, npm, Python gerekmez.
- **Sıfır aylık maliyet** — hazır proxy'ler ücretsizdir; kendi sunucunuz Oracle Always Free'de ücretsizdir.

> **Önce şunu bilin:** Bu bir VPN değildir. Eklenti yalnızca Chrome'un HTTP/HTTPS/WebSocket trafiğini proxy üzerinden yönlendirir. Diğer uygulamalar, oyunlar ve sistem DNS'i etkilenmez. HTTP/3/QUIC ve WebRTC'nin UDP kısmı proxy'lenemez; WebRTC sızıntısı eklenti tarafından engellenir.

![Popup — bağlı](tests/shot-popup-connected.png)

---

## Mimari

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

- **Hazır proxy'ler** `http` türündedir: Chrome ile proxy arasındaki CONNECT tüneli şifresizdir, HTTPS sitelerinde uçtan uca TLS yine korunur. Proxy operatörü hangi siteye gittiğinizi ve şifresiz (HTTP) trafiğin içeriğini görebilir.
- **Kendi gost sunucunuz** `https` (TLS) türündedir: tarayıcı ile sunucu arasındaki bağlantı TLS 1.2/1.3 ile şifrelenir; kullanıcı adı/şifre TLS'in içinde (Basic Auth) gider. DNS sorguları sunucu tarafında çözülür.
- Hedef siteler proxy'nin (veya kendi sunucunuzun) IP adresini görür.

---

## Klasör yapısı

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

## Hızlı başlangıç

### 1) Eklentiyi Chrome'a yükle

1. `chrome://extensions` adresini açın.
2. Sağ üstten **Geliştirici modu**'nu açın.
3. **Paketlenmemiş öğe yükle** → `tunel-vpn\extension` klasörünü seçin.
4. Araç çubuğundaki **Tünel** simgesine tıklayın. Hazır 36 proxy otomatik yüklenmiş olarak gelir; en hızlısı (Hollanda — Utrecht) seçilidir.

### 2) Ülke seç ve bağlan

- Listeden istediğiniz ülkeyi seçin (her ülke bayrak, Türkçe ad ve proxy sayısıyla gruplanmıştır; örn. `🇩🇪 Almanya (2)`). Seçenekler `🇩🇪 Almanya — Frankfurt · 568 ms` biçiminde şehir ve gecikmeyle görünür.
- **Bağlan**'a basın. Bağlantı kurulunca durum **Bağlı**, araç çubuğu rozeti yeşil **ON** olur; çıkış IP, ülke/şehir, sağlayıcı ve gecikme kartı dolar.
- Seçili hazır proxy yanıt vermezse eklenti aynı ülkedeki diğer hazır proxy'yi, ardından diğer ülkeleri (en fazla 3 yedek) otomatik dener; hangisine geçtiğini popup'ta bildirir.
- Ücretsiz proxy'ler zamanla ölür. Bağlantı kurulamazsa popup'taki **Yenile** (döngü oku) düğmesine basın ya da **Bağlantıyı Kes**'ten sonra **Sunucuları Yenile** ile güncel çalışan proxy'ler taranır.

### 3) (İsteğe bağlı) Kendi gost sunucunuzu ekleyin

Hazır ücretsiz proxy'ler kişisel/rastgele işler ve sansür aşımı için yeterlidir; bankacılık, e-posta, iş hesapları gibi hassas oturumlar için kendi sunucunuzu kullanın. Ayrıntılı adımlar (Oracle hesabı, instance, güvenlik listesi, DNS) için **[server/README.md](server/README.md)** dosyasına bakın. Özet:

1. Oracle Cloud Always Free'de Ubuntu 24.04 instance açın; VCN Security List'e **80/tcp** ve **8443/tcp** giriş kuralları ekleyin.
2. Alan adınızda `vpn.alanadiniz.com` → instance IP'si için **A kaydı** oluşturun (Cloudflare'de "DNS only", gri bulut).
3. `install.sh` dosyasını sunucuya kopyalayıp çalıştırın:

   ```powershell
   scp -i tunel-key.pem server\install.sh ubuntu@SUNUCU_IP:/tmp/install.sh
   ssh -i tunel-key.pem ubuntu@SUNUCU_IP "sudo bash /tmp/install.sh"
   ```

4. Popup'taki dişli (Ayarlar) → **Yeni Sunucu** formunu doldurun: ad, `vpn.alanadiniz.com`, port `8443`, tür **HTTPS (önerilen — TLS şifreli)**, kullanıcı adı/şifre. Kaydedip listeden seçin (kendi sunucularınız **Kendi sunucularım** grubunda en üstte görünür).

---

## Özellikler

### Popup

- Durum göstergesi (Bağlı değil / Bağlanıyor… / Bağlı / Bağlı — sorunlu) ve seçili sunucu bilgisi.
- Büyük **Bağlan / Bağlantıyı Kes** düğmesi; işlem sırasında dönen gösterge.
- **Ülkeye göre gruplu sunucu listesi:**
  - Kendi eklediğiniz sunucular **Kendi sunucularım** grubunda, elle verdiğiniz adla.
  - Hazır proxy'ler ülke başına gruplanır (`🇳🇱 Hollanda (2)`), gruplar en iyi gecikmeye göre sıralanır; seçenek etiketi `bayrak + Türkçe ülke — şehir · gecikme ms` biçimindedir.
  - Bağlıyken listeden başka bir sunucu seçmek yeni sunucuya bağlanmayı dener; başarısız olursa önceki sunucuya geri döner.
- **Bağlantı bilgisi** kartı: çıkış IP, konum (`🇹🇷 Türkiye · İstanbul`), sağlayıcı, gecikme. Yenile düğmesiyle tekrar test edilir.
- **Sunucuları Yenile** (döngü oku) düğmesi: bağlı değilken güncel çalışan ücretsiz proxy'leri tarar. Tarama sırasında ilerleme çubuğu, test edilen/bulunan sayısı ve **İptal** düğmesi görünür. Bağlıyken veya tarama sürerken devre dışıdır.
- Bağlıyken hazır bir proxy kullanılıyorsa "Hazır proxy üçüncü tarafa aittir. HTTPS siteler uçtan uca şifreli kalır; yine de hassas hesaplarda kendi sunucunuzu tercih edin." notu görünür.
- Hata/uyarı kutusu, ayarlar (dişli) düğmesi.
- Hiç sunucu yoksa "Henüz sunucu eklenmedi" boş durumu; **Hazır Sunucuları Bul** ve **Sunucu Ekle** düğmeleri.

### Ayarlar

- **Sunucular:** liste (seçili olan vurgulanır ve "Seçili" rozeti alır; hazır proxy'lerde yeşil **Hazır** rozeti ve ülke rozeti bulunur, ek satırda şehir · gecikme · ISP yazar), Düzenle / Sil, ekleme formu, şifre göster/gizle.
- **Hazır Sunucuları Yenile** düğmesi ve aynı tarama ilerleme kutusu (İptal dâhil). Tarama yalnızca bağlı değilken çalışır; elle eklediğiniz sunuculara ve seçiminize dokunmaz (seçili hazır proxy listede kalmadıysa aynı ülkedeki en iyi, o da yoksa en hızlı hazır proxy seçilir).
- **Bağlantı ayarları:**
  - *Proxy kullanmayacak adresler* (`bypassList`) — her satıra bir kural. Varsayılan: `localhost`, `127.0.0.1`, `<local>`. Joker karakter desteklenir (`*.banka.com.tr`).
  - *WebRTC sızıntısını engelle* (varsayılan açık) — bağlıyken `webRTCIPHandlingPolicy` değerini `disable_non_proxied_udp` yapar; bağlantı kesilince önceki değeri geri yükler.
  - *Bağlantı koparsa yedek sunucuya geç* (varsayılan açık).
- **Yedekleme:** JSON olarak dışa aktar / içe aktar. Dosya proxy şifrelerini **düz metin** içerir; güvenli saklayın. İçe aktarma mevcut listeyi değiştirir ve etkin bağlantıyı keser.
- Hazır proxy'lerin üçüncü taraf ücretsiz kaynaklardan geldiğine ve hassas hesaplarda kullanılmaması gerektiğine dair uyarı notu.

### Arka plan (service worker)

- **Hazır proxy tohumlama:** `extension/seed-nodes.js` içindeki liste, kurulumda (`onInstalled`), service worker ilk açılışında (liste boşsa ve daha önce tohumlanmadıysa) otomatik olarak `nodes` listesine `auto: true` düğümler olarak eklenir. `seededAt` / `seedVersion` saklanır; ikinci kez ekleme yapılmaz, elle eklenen sunucular korunur. En hızlı hazır proxy seçili gelir.
- **Proxy:** `chrome.proxy.settings` ile `fixed_servers` + `singleProxy` (tür, adres, port) ve `bypassList`.
- **Kimlik doğrulama:** `chrome.webRequest.onAuthRequired` (`asyncBlocking`) yalnızca `isProxy` olan ve adres/portu kayıtlı bir sunucuyla eşleşen 407 yanıtlarına kullanıcı adı/şifreyi verir; başka hiçbir isteğe kimlik bilgisi sızdırmaz.
- **Otomatik bağlanma yedeği:** Hazır (`auto`) bir proxy'ye bağlanırken ilk deneme başarısız olursa aynı ülkedeki diğer hazır proxy'ler, sonra diğer ülkeler gecikmeye göre denenir (en fazla 3 yedek, her biri 5 sn zaman aşımlı). Başarılı olunursa seçim yeni proxy'ye taşınır ve popup'a `switchedTo` bildirilir. Tümü başarısızsa proxy/WebRTC temizlenir ve "Sunucuları Yenile" öneren bir hata gösterilir. Elle eklenen sunucularda eski davranış (geri alma) korunur.
- **Watchdog:** Bağlıyken dakikada bir `https://api.ipify.org` üzerinden çıkış IP'si kontrol edilir.
  - Başarısız olursa yedek adaylar denenir (en fazla 4; hazır proxy'lerde önce aynı ülke, sonra diğer ülkeler gecikmeye göre); çalışan ilk sunucuya geçilir ve seçim güncellenir.
  - Hiçbiri çalışmazsa önceki sunucu geri uygulanır, rozet kırmızı **!** olur ve popup'ta "Bağlı — sorunlu" uyarısı görünür. Sunucu düzelince bir sonraki kontrolde uyarı temizlenir.
- **Sunucuları Yenile (tarama):** Yalnızca bağlı değilken ve süren bir tarama yokken başlar; service worker içinde çalışır, popup kapansa da devam eder.
  1. ProxyScrape v4 API'sinden `ps-elite`, `ps-ssl` ve `ps-all` listeleri çekilir; mevcut hazır proxy'ler yeniden test edilmek üzere adaylara eklenir.
  2. Adaylar puanlanır (kaynak önceliği + uptime + barındırma cezası + öncelikli ülke bonusu) ve en iyi 24 aday sırayla uygulanıp `api.ipify.org` ile test edilir (4,5 sn zaman aşımı).
  3. Çalışanların konumu `ipwho.is` ile bulunur (Türkçe ülke/şehir adı), ülke başına en fazla 3, toplam en fazla 24 proxy tutulur.
  4. Eski hazır proxy'ler yenileriyle değiştirilir; elle eklenen sunucular korunur. Seçili öğe listede kaldıysa korunur; kalmadıysa aynı ülkedeki en iyi hazır proxy, o da yoksa en hızlı hazır proxy seçilir.
  5. İlerleme `storage.local.scan` altında tutulur (aşama, test edilen/toplam, bulunan, iptal). **İptal** bir sonraki adımda durdurur ve mevcut listeye dokunmaz. 45 saniyedir güncellenmeyen "çalışıyor" kaydı ölü sayılır; yeniden başlatmada yarıda kalan tarama hata olarak işaretlenir.
- **Yeniden başlatma:** `chrome.runtime.onStartup` / `onInstalled` ile bağlı durumu, proxy ayarını, WebRTC korumasını ve watchdog'u geri yükler.
- **Güvenlik:** Kullanıcı verileri DOM'a yalnızca `textContent` / `createElement` ile yazılır; satır içi script yoktur (MV3 CSP).

### Depolama şeması (`chrome.storage.local`)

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

İzin verilen proxy türleri: `https` (kendi sunucunuz için önerilen), `http` (hazır proxy'ler), `socks5`, `socks4`.

---

## Güncellemeler (GitHub)

Eklenti iki tür güncellemeyi ayrı ayrı yönetir (Ayarlar → **Güncellemeler**):

1. **Hazır proxy listesi güncellemesi (varsayılan açık):** Service worker günde birkaç kez `raw.githubusercontent.com/skizilisik/tunel-vpn/main/extension/seed-nodes.json` adresini çeker; liste geçerliyse (en az 8 proxy, doğru şema) hazır düğümleri değiştirir, elle eklenen sunuculara ve seçime dokunmaz. Yeni liste sürüm zaman damgasıyla izlenir; yerleşik tohumdan eskiyse uygulanmaz.
2. **Uygulama sürümü denetimi (varsayılan açık):** GitHub'daki `manifest.json` sürümü ve son Release denetlenir. Yeni sürüm varsa popup'ta kapatılabilir bir bant ve Ayarlar'da sürüm notlarıyla birlikte indirme kartı görünür. Paketlenmemiş eklenti kendini dosya olarak değiştiremeyeceği için güncelleme, yeni ZIP'i indirip `chrome://extensions` sayfasından **Yeniden Yükle** ile yapılır; depolama/ayarlar korunur.

Her iki denetim de 6 saatlik kısmaya (throttle) sahiptir; "Şimdi Denetle" düğmesi kısmayı atlar. Ağ hataları `updateInfo` içinde saklanır ve kullanıcıyı kilitlemez.

### Günlük otomasyon

`.github/workflows/daily-seed.yml` her gün 03:23 UTC'de (Türkiye saatiyle 06:23) `scan-free-proxies.ps1` + `build-seed.ps1` çalıştırır; TLS doğrulamasından geçen proxy'leri `seed-nodes.js`/`.json` olarak işler, ham tarama sonucunu `seed-data/history/` altında arşivler, değişiklik varsa commit atar ve `seed-YYYYMMDD` etiketli **ön sürüm (prerelease)** olarak listeyi ve ham JSON'u yayımlar. `release.yml` ise `v*` etiketlerinde eklenti ZIP'ini resmi Release'e yükler.

---

## Testler

Makinede Node.js olmadığı için iki katmanlı, tamamen Chrome + PowerShell ile çalışan testler var.

### 1) Mantık testleri — `tests/harness.html`

`chrome.*` API'lerini ve ağı (ipify, ipwho.is, ProxyScrape, GitHub raw/API) taklit eden bir sayfada `countries.js`, `seed-nodes.js` ve `background.js`'i yükler: sözdizimi, düğüm kaydetme/doğrulama, bağlanma, proxy/WebRTC uygulama, auth eşleştirme, hata geri alma, watchdog + yedek sunucu, ayarlar, silme, içe aktarma, `onStartup` geri yükleme, hazır proxy katmanı (otomatik tohumlama, sürüm göçü, aynı ülke yedeği, 1+3 deneme sınırı, tarama birleştirme/ülke sınırı/seçim koruma/iptal) ve **GitHub güncelleme katmanı** (uzak tohum uygulama/doğrulama, sürüm denetimi, ayar anahtarları) ile MITM/TLS bütünlük reddi… (**135 kontrol**).

```powershell
$chrome = "$env:ProgramFiles\Google\Chrome\Application\chrome.exe"
& $chrome --headless=new --disable-gpu --allow-file-access-from-files --virtual-time-budget=30000 `
  --dump-dom "file:///C:/Users/acer/Documents/isyeri/tunel-vpn/tests/harness.html" |
  Select-String -Pattern "FAIL|TÜM TESTLER|TEST BAŞARISIZ"
```

### 2) Uçtan uca test — `tests/e2e.ps1`

Gerçek Chrome 159'u headless başlatır, paketlenmemiş eklentiyi CDP `Extensions.loadUnpacked` ile yükler, popup ve ayarlar sayfalarını açar, gerçek formlarla sunucu ekler, ulaşılamayan bir proxy'ye bağlanmayı dener ve şunları doğrular (**35 kontrol**): boş durum, tohumlama sonrası popup (tohum dosyasındaki gerçek sayılarla dinamik doğrulama: ülke grupları, bayrak + Türkçe ad + sayı, en hızlı proxy'nin seçili gelmesi), kart/rozet, form doğrulama, şifre göster/gizle, ayar kaydetme, kalıcı depolama, başarısız bağlanma sonrası `chrome.proxy`/WebRTC temizliği, bağlı görünüm, bağlıyken yedek sunucuya geçiş denemesi ve geri alma, Ayarlar'daki **Hazır Sunucuları Yenile** ve **Güncellemeler** denetimleri. Ayrıca `tests/shot-*.png` ekran görüntülerini üretir.

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File tests\e2e.ps1
```

> Not: Markalı Google Chrome 137+ sürümlerinde `--load-extension` kaldırıldığı için test, `--enable-unsafe-extension-debugging` + DevTools `Extensions.loadUnpacked` kullanır. Elle yüklemede (`chrome://extensions` → Paketlenmemiş öğe yükle) böyle bir bayrak gerekmez.

Son çalıştırma sonuçları: **harness 135/135**, **e2e 35/35** geçti.

### 3) Hazır proxy listesini yenileme (geliştirici)

`extension/seed-nodes.js` 2026-12-30 tarihli bir anlık görüntüdür. Listeyi tazelemek için:

```powershell
# 1) Ücretsiz proxy kaynaklarını tara (çalışanları working.json'a yazar)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\scan-free-proxies.ps1 -OutFile working.json

# 2) Tarama sonucundan tohum dosyasını üret (öncelikli ülkelerden 2'şer, diğerlerinden 1'er; toplam 36)
powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-seed.ps1 -InputFile working.json -OutFile extension\seed-nodes.js
```

Ayrıntı için betiklerin başındaki parametrelere bakın (`-MaxCandidates`, `-Concurrency`, `-TimeoutSec`, `-ExtraFiles`). Eklenti içindeki **Sunucuları Yenile** ise kullanıcı tarafında aynı işi internetten canlı yapar.

---

## Güvenlik ve gizlilik notları

- **Ücretsiz hazır proxy'ler üçüncü taraf cihazlardır:** Trafiğiniz o proxy operatöründen geçer. HTTPS sitelerinde uçtan uca TLS korunduğu için içerik okunamaz; ancak ziyaret ettiğiniz alan adları, DNS sorguları ve **şifresiz HTTP** trafiğin içeriği görülebilir, hatta değiştirilebilir. Bankacılık, e-posta, iş hesapları gibi hassas oturumlarda kendi gost sunucunuzu (veya Xray REALITY) kullanın; Ayarlar'daki bypass listesine hassas sitelerinizi ekleyin.
- **TLS kesen (MITM) proxy'ler elenir:** Bazı ücretsiz proxy'ler HTTPS bağlantısının sertifikasını kendi sertifikalarıyla değiştirir; Chrome bu sitelerde sertifika hatası verir ve sayfa açılmaz. Tarayıcı, hem liste taramasında hem de bağlantı anında `google.com/generate_204` ve Cloudflare üzerinden sertifika doğrulaması yapar; bu tür proxy'ler listeye alınmaz/reddedilir ve otomatik yedeğe geçilir. Yine de bu kontrol tüm siteleri değil yalnızca doğrulama uçlarını kapsar; hassas işler için kendi sunucunuz esastır.
- **Hazır proxy'ler kalıcı değildir:** Ücretsiz public proxy'ler saatler/günler içinde ölebilir. Eklenti bağlanırken aynı ülkeden yedeğe, watchdog ile de başka proxy'ye geçmeyi dener; yine olmazsa **Sunucuları Yenile** ile yeni liste çekin.
- **Kişisel kullanım:** Kendi sunucunuz tek kullanıcı içindir; güçlü ve uzun bir proxy şifresi kullanın. Aynı sunucuyu başkalarına açmayın.
- **Şifreler:** `chrome.storage.local` içinde düz metin saklanır (Chrome'un kendi profil koruması altında). Chrome profilinizi paylaşmayın; yedek JSON dosyasını güvenli tutun. Hazır proxy'lerde kullanıcı adı/şifre yoktur.
- **Kendi sunucunuz:** `gost.yml` `root:gost 0640` izinleriyle durur; gost ayrıcalıksız `gost` kullanıcısı olarak çalışır, systemd sandbox ayarları (`NoNewPrivileges`, `ProtectSystem=strict`, `ProtectHome`, `PrivateTmp`) açıktır. 80/tcp yalnızca Let's Encrypt HTTP-01 doğrulaması/yenilemesi içindir; 8443/tcp dışında port açmanız gerekmez.
- **Ağ / izleme:** Kendi sunucunuzda hedef siteler ve ağınızdaki gözlemciler için trafik, sunucunuza giden TLS'tir; hedef siteler sunucunun IP'sini görür. Sunucu sağlayıcınız (Oracle) IP'yi ve trafik hacmini görür. Hazır proxy'lerde ise proxy operatörü çıkış IP'nizdir.
- **Chrome Web Store:** Bu eklenti kişisel kullanım için paketlenmemiş yüklenir; mağazaya koymak için $5 geliştirici hesabı, gizlilik politikası ve izin gerekçeleri gerekir (izin uyarıları: tüm sitelerde veri okuma/değiştirme, proxy ayarlarını yönetme). Mağaza dışında kişisel kullanımda bu gerekmez.

---

## Sık sorulanlar

**Bu gerçek bir VPN mi?**
Hayır. Chrome içi bir HTTP/HTTPS proxy'sidir. Yalnızca Chrome trafiğini kapsar; diğer tarayıcılar, oyunlar, masaüstü uygulamaları etkilenmez. UDP/QUIC (HTTP/3) proxy'lenmez; WebRTC'nin UDP'si ayarla engellenir.

**Hazır proxy'ler nereden geliyor, neden ücretsiz?**
`extension/seed-nodes.js` içindeki liste, ProxyScrape v4 API'sinin ücretsiz public proxy listelerinden (`ps-elite`, `ps-ssl`, `ps-all`) `tools/scan-free-proxies.ps1` ile test edilerek seçilmiş 36 çalışan proxy'dir. Sunucular gönüllü/ücretsiz proxy operatörlerine aittir; bu yüzden hız ve ömür garanti değildir. Eklentideki **Sunucuları Yenile** aynı kaynakları canlı tarar.

**Hangi ülkeler var?**
Yerleşik tohum anlık görüntüsünde 12 ülke var: İngiltere, Almanya, ABD (2), Kanada, Singapur, Fransa, Japonya, Hindistan, Hong Kong, Brezilya, Bangladeş, Türkiye ve Avustralya. Bu liste ücretsiz proxy'lerin o anki sağlığına göre değişir; GitHub günlük taraması ve eklenti içi **Sunucuları Yenile** yeni ülkeler ekleyebilir. Popup her zaman güncel listeyi ülkeye göre gruplayıp gösterir.

**Neden bağlanınca "Sunucuları Yenile" diyor?**
Seçili hazır proxy (ve denenen yedekler) o anda yanıt vermiyor demektir. Bu ücretsiz proxy'lerde sık görülür. Popup'taki döngü okuna basıp taramayı çalıştırın; birkaç saniyede çalışan yeni proxy'ler listelenir.

**Kendi sunucum ne kadar hızlı / ücretsiz mi?**
Oracle Cloud Always Free kapsamında ARM A1 (toplam 4 OCPU / 24 GB RAM) veya AMD micro instance'larla ayda 10 TB'a kadar dışa trafik ücretsizdir. Ayrıntı ve dikkat edilecekler `server/README.md` içinde. Gecikme bölgeye göre değişir (Türkiye'den Frankfurt/Amsterdam genelde 50–70 ms).

**WebRTC ayarı neden "kontrollü değil" hatası veriyor?**
Kurumsal politikayla yönetilen Chrome'larda `privacy` API'si engellenebilir. Eklenti bu durumda sessizce devam eder; proxy çalışır ama WebRTC sızıntı koruması uygulanamaz.

**Bağlıyken Chrome'u kapatırsam ne olur?**
Bağlantı durumu hatırlanır; Chrome'u tekrar açtığınızda proxy, WebRTC koruması ve watchdog otomatik geri gelir. Eklentiyi devre dışı bırakır veya kaldırırsanız Chrome proxy ayarı da serbest kalır.

**Bazı siteler açılmıyor / bankacılık uygulaması hata veriyor.**
Hedef siteler proxy IP'sini engelliyor olabilir ya da proxy'li erişimi sevmiyordur. Ayarlardan *Proxy kullanmayacak adresler* listesine ekleyin (örn. `*.banka.com.tr`); o siteler doğrudan bağlanır.

**Kendi sunucumun IP'sini nasıl kontrol ederim?**
Sunucuda `curl ifconfig.me` veya Oracle konsolundaki public IP. Eklentide bağlandıktan sonra popup'taki "Çıkış IP" bu adres olmalı.

---

## Sonraki adımlar (isteğe bağlı)

- **Cloudflare WARP zinciri (`usque`):** gost'un giden bağlantılarını kendi VPS'inizden Cloudflare WARP çıkışına yönlendirmek (ek gizlilik ve farklı çıkış IP'si). Bu eklentide değişiklik gerektirmez; sunucuda `usque` SOCKS5 dinletilip gost'a zincir/forwarder eklenir.
- **İkinci sunucu:** Farklı bir bölge/sağlayıcıda ikinci bir gost kurup eklentiye ekleyin; yedek sunucuya otomatik geçiş hemen çalışır.
- **Otomatik tohum güncellemesi:** GitHub Actions ile `tools/scan-free-proxies.ps1` + `build-seed.ps1` çalıştırılıp `seed-nodes.js` düzenli güncellenebilir; eklenti yeni sürümü yükleyince `seedVersion` değişir.
- **Farklı protokoller:** Gizli/derin paket incelemesine karşı daha dayanıklı bir tünel isterseniz Xray (VLESS + REALITY) veya sing-box + yerel SOCKS köprüsü değerlendirilebilir; bu, eklentinin `socks5` desteğiyle veya ayrı bir istemciyle mümkündür.
