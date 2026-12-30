# Tunel - gunluk hazir proxy tarama + GitHub senkronu (GitHub Actions alternatifi)
# Windows Gorev Zamanlayici tarafindan gunde bir calistirilir.
# ASCII-only: Windows PowerShell 5.1 uyumu.
$ErrorActionPreference = 'Continue'
try { [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new() } catch {}

$root = Split-Path -Parent $PSScriptRoot
$tools = $PSScriptRoot
$logDir = Join-Path $root 'seed-data\history'
New-Item -ItemType Directory -Force -Path $logDir | Out-Null
$log = Join-Path $root 'tools\daily-update.log'
function Log($m) {
  $line = (Get-Date).ToString('yyyy-MM-dd HH:mm:ss') + ' ' + $m
  Add-Content -Path $log -Value $line -Encoding UTF8
  Write-Output $line
}

$tag = Get-Date -Format 'yyyyMMdd'
$iso = Get-Date -Format 'yyyy-MM-dd'
$work = Join-Path $logDir ("working-" + $tag + ".json")

Log "=== gunluk guncelleme basladi ($iso) ==="

# 1) Tara (TLS/MITM kontrolu dahil)
& powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $tools 'scan-free-proxies.ps1') `
  -OutFile $work -MaxCandidates 2000 -Concurrency 96 -TimeoutSec 6 *>> $log
$scanExit = $LASTEXITCODE
Log "tarama cikis kodu: $scanExit"

$count = 0; $countries = 0
if (Test-Path $work) {
  $rows = Get-Content -Raw -Encoding UTF8 $work | ConvertFrom-Json
  if ($rows -isnot [array]) { $rows = @($rows) }
  $count = @($rows).Count
  $countries = @($rows | ForEach-Object { $_.countryCode } | Where-Object { $_ } | Sort-Object -Unique).Count
}
Log "calisan proxy: $count / ulke: $countries"

$seedReady = $false
if ($count -ge 8) {
  & powershell -NoProfile -ExecutionPolicy Bypass -File (Join-Path $tools 'build-seed.ps1') `
    -InputFile $work -OutFile (Join-Path $root 'extension\seed-nodes.js') *>> $log
  if ($LASTEXITCODE -eq 0) { $seedReady = $true; Log "tohum listesi uretildi" }
} else {
  Log "yeterli proxy yok; mevcut tohum korunuyor"
}

# 2) GitHub'a yukle (repo izinli token)
$tokenFile = Join-Path $env:USERPROFILE '.tunel\gh-token.txt'
if (-not (Test-Path $tokenFile)) { $tokenFile = Join-Path $env:TEMP 'opencode\gh-token.txt' }
if (-not (Test-Path $tokenFile)) { Log "token bulunamadi; GitHub senkronu atlandi"; exit 0 }
$tok = (Get-Content -Raw $tokenFile).Trim()
$h = @{ Authorization = "Bearer $tok"; Accept = 'application/vnd.github+json'; 'User-Agent' = 'tunel-daily' }
$api = 'https://api.github.com/repos/skizilisik/tunel-vpn'

function Upload-GhFile($relPath, $localPath, $message) {
  $enc = ($relPath -split '/' | ForEach-Object { [uri]::EscapeDataString($_) }) -join '/'
  $sha = $null
  try {
    $cur = Invoke-RestMethod "$api/contents/$enc" -Headers $h
    $sha = $cur.sha
  } catch { $sha = $null }
  $b64 = [Convert]::ToBase64String([IO.File]::ReadAllBytes($localPath))
  $body = @{ message = $message; content = $b64; branch = 'main' }
  if ($sha) { $body.sha = $sha }
  $json = [Text.Encoding]::UTF8.GetBytes(($body | ConvertTo-Json -Depth 6 -Compress))
  Invoke-RestMethod -Method Put -Uri "$api/contents/$enc" -Headers ($h + @{ 'Content-Type' = 'application/json; charset=utf-8' }) -Body $json | Out-Null
  Log "GitHub'a yuklendi: $relPath"
}

try {
  if ($seedReady) {
    Upload-GhFile 'extension/seed-nodes.js' (Join-Path $root 'extension\seed-nodes.js') "chore(seed): gunluk liste $iso ($count proxy / $countries ulke)"
    Upload-GhFile 'extension/seed-nodes.json' (Join-Path $root 'extension\seed-nodes.json') "chore(seed): gunluk JSON $iso"
  }
  Upload-GhFile "seed-data/history/working-$tag.json" $work "chore(seed): ham tarama $iso"
} catch {
  Log "GitHub yukleme hatasi: $($_.Exception.Message)"
}

# 3) Gunluk prerelease (en fazla 30 gun tut; basarisiz olursa onemsiz)
try {
  $relTag = "seed-$tag"
  $rel = $null
  try { $rel = Invoke-RestMethod "$api/releases/tags/$relTag" -Headers $h } catch { $rel = $null }
  if (-not $rel -and $count -gt 0) {
    $notes = "Gunluk otomatik tarama ($iso).`n`n- Calisan + TLS dogrulamali proxy: $count`n- Ulke: $countries`n`nUcretsiz proxy'ler gecicidir; eklenti ici Yenile ile anlik liste cekilebilir."
    $rb = [Text.Encoding]::UTF8.GetBytes((@{ tag_name=$relTag; name="Hazir proxy listesi - $iso"; body=$notes; prerelease=$true } | ConvertTo-Json -Depth 6))
    $rel = Invoke-RestMethod -Method Post -Uri "$api/releases" -Headers ($h + @{ 'Content-Type'='application/json; charset=utf-8' }) -Body $rb
    Log "release olusturuldu: $relTag"
  }
  if ($rel -and $seedReady) {
    foreach ($pair in @(
      @{ name='seed-nodes.json'; path=(Join-Path $root 'extension\seed-nodes.json') },
      @{ name='seed-nodes.js'; path=(Join-Path $root 'extension\seed-nodes.js') },
      @{ name="working-$tag.json"; path=$work }
    )) {
      $bytes = [IO.File]::ReadAllBytes($pair.path)
      $up = "https://uploads.github.com/repos/skizilisik/tunel-vpn/releases/$($rel.id)/assets?name=$($pair.name)"
      try {
        Invoke-RestMethod -Method Post -Uri $up -Headers ($h + @{ 'Content-Type'='application/octet-stream' }) -Body $bytes | Out-Null
      } catch { Log "asset yuklenemedi $($pair.name): $($_.Exception.Message)" }
    }
  }
} catch {
  Log "release hatasi: $($_.Exception.Message)"
}

Log "=== gunluk guncelleme bitti ==="
