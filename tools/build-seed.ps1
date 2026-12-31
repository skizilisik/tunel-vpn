# Tunel - calisan proxy tarama ciktisindan extension/seed-nodes.js uretir
# (Bu betik yalnizca ASCII karakter icerir; uretilen JS dosyasi UTF-8'dir.)
#
# Kullanim:
#   powershell -NoProfile -ExecutionPolicy Bypass -File tools\build-seed.ps1 `
#     -InputFile "$env:TEMP\opencode\proxytest\working4.json" `
#     -OutFile "extension\seed-nodes.js"
param(
  [Parameter(Mandatory = $true)][string]$InputFile,
  [string]$OutFile = (Join-Path (Split-Path -Parent $PSScriptRoot) 'extension\seed-nodes.js'),
  [int]$MaxPerPriority = 5,
  [int]$MaxPerOther = 3,
  [int]$MaxTotal = 120
)

$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new() } catch {}

$priority = @('TR','DE','NL','GB','FR','US','CA','CH','AT','SE','PL','ES','IT','BE','NO','DK','FI','CZ','RO','UA','JP','SG','AU','HK','KR','IN','BR','MX','AR','ZA','AE','IL','PT','IE','GR')

$rows = Get-Content -Raw -Encoding UTF8 $InputFile | ConvertFrom-Json
if ($rows -isnot [array]) { $rows = @($rows) }
if (-not $rows -or $rows.Count -eq 0) { throw 'Girdi bos: calisan proxy yok.' }

$sorted = @($rows | Where-Object { $_.host -and $_.port } | Sort-Object @{ Expression = { [int]$_.latencyMs } })
$perCountry = @{}
$picked = New-Object System.Collections.ArrayList

foreach ($r in $sorted) {
  if ($picked.Count -ge $MaxTotal) { break }
  $cc = ([string]$r.countryCode).ToUpperInvariant()
  if (-not $cc) { $cc = 'ZZ' }
  $limit = if ($priority -contains $cc) { $MaxPerPriority } else { $MaxPerOther }
  $n = if ($perCountry.ContainsKey($cc)) { [int]$perCountry[$cc] } else { 0 }
  if ($n -ge $limit) { continue }
  [void]$picked.Add($r)
  $perCountry[$cc] = $n + 1
}

function ConvertTo-JsString([string]$s) {
  if ($null -eq $s) { return '' }
  $s = $s.Replace('\', '\\').Replace("'", "\'").Replace("`r", ' ').Replace("`n", ' ')
  return $s
}

$now = [DateTime]::UtcNow.ToString('yyyy-MM-ddTHH:mm:ssZ')
$countries = @($picked | ForEach-Object { ([string]$_.countryCode).ToUpperInvariant() } | Sort-Object -Unique).Count

$sb = New-Object System.Text.StringBuilder
[void]$sb.AppendLine('/*')
[void]$sb.AppendLine(' * Tunel - hazir (ucretsiz) proxy listesi')
[void]$sb.AppendLine(' * tools/build-seed.ps1 tarafindan otomatik uretildi. Elle duzenlemeyin.')
[void]$sb.AppendLine(' * Kaynak: ProxyScrape, proxifly, monosans ve speedx acik ucretsiz proxy listeleri;')
[void]$sb.AppendLine(' * adaylar HTTPS CONNECT (api.ipify.org) ile test edilip cikis IP konumu dogrulanir;')
[void]$sb.AppendLine(' * ayrica google/cloudflare uzerinden TLS sertifika dogrulamasi yapilarak MITM')
[void]$sb.AppendLine(' * proxy turleri elenir.')
[void]$sb.AppendLine(' * Ucretsiz proxy ler zamanla olebilir: eklentideki "Sunuculari Yenile" yeni calisanlari bulur.')
[void]$sb.AppendLine(' * Liste varsayilan olarak en fazla 120 proxy; ulke sinirlari 5 oncelikli / 3 diger.')
[void]$sb.AppendLine(' */')
[void]$sb.AppendLine("self.TUNEL_SEED_META = { generatedAt: '$now', count: $($picked.Count), countries: $countries };")
[void]$sb.AppendLine('self.TUNEL_SEED = [')
foreach ($r in $picked) {
  $cc = ([string]$r.countryCode).ToUpperInvariant()
  $line = "  { host: '$(ConvertTo-JsString ([string]$r.host))', port: $([int]$r.port), countryCode: '$(ConvertTo-JsString $cc)', country: '$(ConvertTo-JsString ([string]$r.country))', city: '$(ConvertTo-JsString ([string]$r.city))', latencyMs: $([int]$r.latencyMs), isp: '$(ConvertTo-JsString ([string]$r.isp))', source: '$(ConvertTo-JsString ([string]$r.source))' },"
  [void]$sb.AppendLine($line)
}
[void]$sb.AppendLine('];')

$fullOut = if ([IO.Path]::IsPathRooted($OutFile)) { $OutFile } else { Join-Path (Get-Location) $OutFile }
$utf8NoBom = New-Object System.Text.UTF8Encoding($false)
[IO.File]::WriteAllText($fullOut, $sb.ToString(), $utf8NoBom)

# Ayni verinin JSON kopyasi: eklenti GitHub'dan bu dosyayi indirip listeyi gunceller
$jsonOut = [IO.Path]::ChangeExtension($fullOut, '.json')
$jsonPayload = [ordered]@{
  generatedAt = $now
  count = $picked.Count
  countries = $countries
  proxies = @($picked | ForEach-Object {
    [ordered]@{
      host = [string]$_.host
      port = [int]$_.port
      countryCode = ([string]$_.countryCode).ToUpperInvariant()
      country = [string]$_.country
      city = [string]$_.city
      latencyMs = [int]$_.latencyMs
      isp = [string]$_.isp
      source = [string]$_.source
    }
  })
}
$jsonText = $jsonPayload | ConvertTo-Json -Depth 5
[IO.File]::WriteAllText($jsonOut, $jsonText, $utf8NoBom)
Write-Output ("JSON: {0}" -f $jsonOut)

Write-Output ("Yazildi: {0} ({1} proxy, {2} ulke)" -f $fullOut, $picked.Count, $countries)
$by = $picked | Group-Object { ([string]$_.countryCode).ToUpperInvariant() } | Sort-Object { ($_.Group | Measure-Object { [int]$_.latencyMs } -Minimum).Minimum }
Write-Output ("Ulkeler (en hizliya gore): " + (($by | ForEach-Object { "$($_.Name):$($_.Count)" }) -join ', '))
