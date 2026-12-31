# Tunel - ucretsiz HTTP proxy tarayicisi
# Acik kaynak listelerden (ProxyScrape v4, proxifly, monosans) adaylari indirir,
# bu makineden HTTPS CONNECT (api.ipify.org) ile gercekten calisanlari paralel test
# eder; ayrica google.com/generate_204 ve cloudflare.com uzerinden TLS sertifikasinin
# gercek oldugunu dogrular (HTTPS trafigini kendi sertifikasiyla kesen/MITM proxy'ler
# elenir). Ulke/gecikme bilgisiyle JSON olarak yazar. Ciktisi extension/seed-nodes.js
# dosyasini uretmek icin kullanilir.
#
# Kullanim:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\scan-free-proxies.ps1 -OutFile "$env:TEMP\opencode\proxytest\working.json"
param(
  [string]$OutFile = "$env:TEMP\opencode\proxytest\working.json",
  [int]$TimeoutSec = 6,
  [int]$Concurrency = 96,
  [int]$MaxCandidates = 2400,
  [string[]]$ExtraFiles = @(),
  [string]$TargetUrl = 'https://api.ipify.org?format=json'
)

$ErrorActionPreference = 'Stop'
try { [Net.ServicePointManager]::SecurityProtocol = [Net.SecurityProtocolType]::Tls12 } catch {}

Add-Type -ReferencedAssemblies 'System.Net.Http' -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.Linq;
using System.Net;
using System.Net.Http;
using System.Text.RegularExpressions;
using System.Threading;
using System.Threading.Tasks;

public class TunelProxyResult {
  public string target;
  public string host;
  public int port;
  public bool ok;
  public string ip;
  public long ms;
  public string error;
}

public static class TunelProxyScanner {
  public static TunelProxyResult[] TestMany(string[] targets, int timeoutMs, int concurrency, string url) {
    return Task.WhenAll(targets.Select(t => TestOne(t, timeoutMs, url))).GetAwaiter().GetResult();
  }

  static async Task<TunelProxyResult> TestOne(string target, int timeoutMs, string url) {
    var parts = target.Split(':');
    var r = new TunelProxyResult { target = target, host = parts[0], port = int.Parse(parts[1]) };
    var sem = Slot();
    await sem.WaitAsync().ConfigureAwait(false);
    var sw = Stopwatch.StartNew();
    try {
      var proxy = new WebProxy("http://" + r.host + ":" + r.port, false);
      var handler = new HttpClientHandler {
        Proxy = proxy,
        UseProxy = true,
        AllowAutoRedirect = false,
        AutomaticDecompression = DecompressionMethods.None,
        UseCookies = false
      };
      using (var client = new HttpClient(handler) { Timeout = TimeSpan.FromMilliseconds(timeoutMs) }) {
        client.DefaultRequestHeaders.TryAddWithoutValidation("User-Agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)");
        client.DefaultRequestHeaders.TryAddWithoutValidation("Accept", "*/*");
        var text = await client.GetStringAsync(url).ConfigureAwait(false);
        var m = Regex.Match(text, "\"ip\"\\s*:\\s*\"([^\"]+)\"");
        if (m.Success) {
          // TLS butunlugu: buyuk sitelere sertifika dogrulamasiyla baglanilabiliyor mu?
          // MITM proxy'ler kendi (guvenilmeyen) sertifikalarini sundugu icin burada hata verir.
          bool tlsOk = false;
          string tlsErr = null;
          string[] checks = new string[] {
            "https://www.google.com/generate_204",
            "https://www.cloudflare.com/cdn-cgi/trace"
          };
          foreach (var checkUrl in checks) {
            try {
              using (var resp = await client.GetAsync(checkUrl).ConfigureAwait(false)) {
                int code = (int)resp.StatusCode;
                if (code >= 200 && code < 400) { tlsOk = true; break; }
                tlsErr = "HTTP " + code;
              }
            } catch (Exception ex) {
              tlsErr = ex.GetBaseException().Message;
            }
          }
          if (!tlsOk) {
            r.error = "TLS dogrulanamadi (MITM olabilir): " + (tlsErr ?? "");
            if (r.error.Length > 120) r.error = r.error.Substring(0, 120);
          } else {
            r.ip = m.Groups[1].Value;
            r.ok = true;
            r.ms = sw.ElapsedMilliseconds;
          }
        } else {
          r.error = "unexpected body";
        }
      }
    } catch (Exception ex) {
      r.error = ex.GetBaseException().Message;
      if (r.error.Length > 120) r.error = r.error.Substring(0, 120);
    } finally {
      sem.Release();
    }
    return r;
  }

  static SemaphoreSlim _sem;
  static SemaphoreSlim Slot() {
    if (_sem == null) _sem = new SemaphoreSlim(32);
    return _sem;
  }
  public static void Reset(int concurrency) { _sem = new SemaphoreSlim(concurrency); }
}
'@

$work = Split-Path -Parent $OutFile
if (-not (Test-Path $work)) { New-Item -ItemType Directory -Force -Path $work | Out-Null }

function Get-Json($url) {
  $tmp = Join-Path $work ("dl-" + [Guid]::NewGuid().ToString('N').Substring(0, 8) + ".json")
  $code = & curl.exe -s -L --max-time 60 -o $tmp -w '%{http_code}' $url
  if ($code -ne '200') { throw "indirilemedi ($code): $url" }
  $data = Get-Content -Raw -Encoding UTF8 $tmp | ConvertFrom-Json
  Remove-Item -Force $tmp -ErrorAction SilentlyContinue
  return $data
}

function Get-Text($url) {
  $tmp = Join-Path $work ("dl-" + [Guid]::NewGuid().ToString('N').Substring(0, 8) + ".txt")
  $code = & curl.exe -s -L --max-time 60 -o $tmp -w '%{http_code}' $url
  if ($code -ne '200') { throw "indirilemedi ($code): $url" }
  $text = Get-Content -Raw -Encoding UTF8 $tmp
  Remove-Item -Force $tmp -ErrorAction SilentlyContinue
  return $text
}

# ---------------------------------------------------------------------------
# 1) Adaylari topla
# ---------------------------------------------------------------------------
$candidates = New-Object System.Collections.ArrayList
$meta = @{}

# Oncelikli ulkeler (kullanicilarin en cok sececegi ulkeler)
$tier1 = @('DE','FR','US','GB','NL','CA','TR','JP','SG','AU','CH','SE','ES','IT','PL','AT','BE','NO','DK','FI')
$tier2 = @('CZ','RO','UA','RU','IN','HK','KR','BR','MX','AR','ZA','AE','IL','PT','IE','GR','HU','BG','SK','LT','LV','EE','NZ','TW','MY','TH','VN','ID','PH','CL','CO','PE','SA','EG','NG','KE','PK','BD','KZ','RS','HR','SI','LU','IS','QA','KW','OM','JO','LB','TN','MA','DZ','UY','PY','BO','CR','PA','DO','PR','GT','SV','HN','NI','VE','EC')

function Get-CountryBonus([string]$cc) {
  $c = $cc.ToUpperInvariant()
  if ($tier1 -contains $c) { return 600 }
  if ($tier2 -contains $c) { return 250 }
  return 0
}

function Add-Candidate([string]$ip, [int]$port, [string]$listedCC, [string]$source, [double]$score) {
  if (-not $ip -or -not $port) { return }
  $key = "$ip`:$port"
  if ($meta.ContainsKey($key)) {
    if ($score -gt $meta[$key].score) { $meta[$key].score = $score }
    return
  }
  $meta[$key] = @{ ip = $ip; port = $port; listedCC = $listedCC; source = $source; score = $score }
  [void]$candidates.Add($key)
}

# ProxyScrape: SSL (HTTPS CONNECT) destekli, canli HTTP proxy'ler
foreach ($variant in @(
  @{ name = 'ps-elite'; url = 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=8000&ssl=yes&anonymity=elite'; bonus = 1000; requireSsl = $true },
  @{ name = 'ps-ssl'; url = 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=8000&ssl=yes'; bonus = 500; requireSsl = $true },
  @{ name = 'ps-all'; url = 'https://api.proxyscrape.com/v4/free-proxy-list/get?request=display_proxies&protocol=http&proxy_format=ipport&format=json&timeout=10000'; bonus = 50; requireSsl = $false }
)) {
  try {
    $j = Get-Json $variant.url
    $n = 0
    foreach ($p in @($j.proxies)) {
      if (-not $p.ip -or -not $p.port) { continue }
      if ($variant.requireSsl -and -not $p.ssl) { continue }
      if ($p.ip_data -and $p.ip_data.hosting -eq $true) { $hosting = -150 } else { $hosting = 0 }
      $cc = ''
      if ($p.ip_data) { $cc = [string]$p.ip_data.countryCode }
      $score = $variant.bonus + [double]$p.uptime + $hosting + (Get-CountryBonus $cc)
      Add-Candidate $p.ip ([int]$p.port) $cc $variant.name $score
      $n++
    }
    Write-Output ("{0}: {1} aday" -f $variant.name, $n)
  } catch { Write-Output ("{0}: atlandi ({1})" -f $variant.name, $_.Exception.Message) }
}

# proxifly: http protokolu (elite oncelikli) + ulke etiketi
try {
  $pf = Get-Json 'https://raw.githubusercontent.com/proxifly/free-proxy-list/main/proxies/all/data.json'
  $n = 0
  foreach ($p in @($pf | Where-Object { $_.protocol -eq 'http' })) {
    $cc = ''
    if ($p.geolocation) { $cc = [string]$p.geolocation.country }
    if ($p.anonymity -eq 'elite') { $base = 380 } else { $base = 120 }
    Add-Candidate ([string]$p.ip) ([int]$p.port) $cc 'proxifly' ($base + (Get-CountryBonus $cc) + [double]$p.score)
    $n++
  }
  Write-Output ("proxifly: {0} aday" -f $n)
} catch { Write-Output ("proxifly: atlandi ({0})" -f $_.Exception.Message) }

# monosans: http protokolu, gecikme ve ulke bilgisi
try {
  $ms = Get-Json 'https://raw.githubusercontent.com/monosans/proxy-list/main/proxies.json'
  $n = 0
  foreach ($p in @($ms | Where-Object { $_.protocol -eq 'http' })) {
    $cc = ''
    if ($p.geolocation -and $p.geolocation.country) { $cc = [string]$p.geolocation.country.iso_code }
    Add-Candidate ([string]$p.host) ([int]$p.port) $cc 'monosans' (180 + (Get-CountryBonus $cc))
    $n++
  }
  Write-Output ("monosans: {0} aday" -f $n)
} catch { Write-Output ("monosans: atlandi ({0})" -f $_.Exception.Message) }

# TheSpeedX: icinde ip:port metin listesi (ulke bilgisi yok, test sonrasi cozulur)
try {
  $sx = Get-Text 'https://raw.githubusercontent.com/TheSpeedX/PROXY-List/master/http.txt'
  $n = 0
  foreach ($line in ($sx -split "\r?\n")) {
    $line = $line.Trim()
    if (-not $line -or $line.StartsWith('#')) { continue }
    if ($line -notmatch '^(\d{1,3}(\.\d{1,3}){3}):(\d+)$') { continue }
    Add-Candidate $Matches[1] ([int]$Matches[3]) '' 'speedx' 150
    $n++
  }
  Write-Output ("speedx: {0} aday" -f $n)
} catch { Write-Output ("speedx: atlandi ({0})" -f $_.Exception.Message) }

# Onceki taramalarda calismis proxy'leri de yeniden dene
foreach ($ef in $ExtraFiles) {
  if (-not (Test-Path $ef)) { continue }
  $prev = Get-Content -Raw -Encoding UTF8 $ef | ConvertFrom-Json
  if ($prev -isnot [array]) { $prev = @($prev) }
  $n = 0
  foreach ($p in $prev) {
    if (-not $p.host -or -not $p.port) { continue }
    $cc = [string]$p.listedCC
    if (-not $cc) { $cc = [string]$p.countryCode }
    Add-Candidate ([string]$p.host) ([int]$p.port) $cc 'retest' (900 + (Get-CountryBonus $cc))
    $n++
  }
  Write-Output ("{0}: {1} onceki calisan aday eklendi" -f (Split-Path -Leaf $ef), $n)
}

$ordered = @($meta.Values | Sort-Object @{ Expression = { $_.score }; Descending = $true })
if ($MaxCandidates -gt 0 -and $ordered.Count -gt $MaxCandidates) {
  $ordered = @($ordered | Select-Object -First $MaxCandidates)
}
$targets = @($ordered | ForEach-Object { "$($_.ip):$($_.port)" })
Write-Output ("Test edilecek aday: {0} (toplam {1}) | paralel {2}, zaman asimi {3} sn..." -f $targets.Count, $meta.Count, $Concurrency, $TimeoutSec)

# ---------------------------------------------------------------------------
# 2) Paralel test
# ---------------------------------------------------------------------------
[TunelProxyScanner]::Reset($Concurrency)
$results = [TunelProxyScanner]::TestMany([string[]]$targets, ($TimeoutSec * 1000), $Concurrency, $TargetUrl)
$ok = @($results | Where-Object { $_.ok })
Write-Output ("Test bitti: {0}/{1} calisiyor" -f $ok.Count, $results.Count)

if ($ok.Count -eq 0) {
  Write-Output 'Calisan proxy bulunamadi.'
  @() | ConvertTo-Json | Set-Content -Encoding UTF8 $OutFile
  exit 2
}

# ---------------------------------------------------------------------------
# 3) Cikis IP'lerinin gercek konumunu toplu sorgula (ip-api.com batch, HTTP)
# ---------------------------------------------------------------------------
$ips = @($ok | ForEach-Object { $_.ip } | Sort-Object -Unique)
$geo = @{}
for ($i = 0; $i -lt $ips.Count; $i += 95) {
  $batch = @($ips[$i..([Math]::Min($i + 94, $ips.Count - 1))])
  $body = ($batch | ConvertTo-Json -Compress)
  if ($batch.Count -eq 1) { $body = "[$body]" }
  try {
    $resp = Invoke-RestMethod -Method Post -Uri 'http://ip-api.com/batch?fields=status,message,country,countryCode,city,isp,query' -Body $body -ContentType 'application/json; charset=utf-8'
    foreach ($g in @($resp)) {
      if ($g.query) { $geo[$g.query] = $g }
    }
    Start-Sleep -Milliseconds 1500
  } catch { Write-Output ("geo sorgusu basarisiz: {0}" -f $_.Exception.Message) }
}

$out = foreach ($r in ($ok | Sort-Object ms)) {
  $m = $meta[$r.target]
  $g = $geo[$r.ip]
  $cc = ''
  $country = ''
  $city = ''
  $isp = ''
  if ($g -and $g.status -eq 'success') {
    $cc = [string]$g.countryCode
    $country = [string]$g.country
    $city = [string]$g.city
    $isp = [string]$g.isp
  } elseif ($m -and $m.listedCC) {
    $cc = [string]$m.listedCC
  }
  [pscustomobject]@{
    host = $r.host
    port = $r.port
    exitIp = $r.ip
    latencyMs = [int]$r.ms
    countryCode = $cc
    country = $country
    city = $city
    isp = $isp
    listedCC = if ($m) { $m.listedCC } else { '' }
    source = if ($m) { $m.source } else { '' }
    score = if ($m) { [int]$m.score } else { 0 }
  }
}

$out = @($out)
$out | ConvertTo-Json -Depth 4 | Set-Content -Encoding UTF8 $OutFile
$byCountry = $out | Group-Object countryCode | Sort-Object Count -Descending
Write-Output ("Kaydedildi: {0} ({1} ulke) -> {2}" -f $out.Count, $byCountry.Count, $OutFile)
Write-Output ("Ulkeler: " + (($byCountry | ForEach-Object { "$($_.Name):$($_.Count)" }) -join ', '))
