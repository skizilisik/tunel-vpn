# Tunel - real Chrome E2E test (headless Chrome + unpacked extension + CDP)
# Usage: powershell -ExecutionPolicy Bypass -File tests\e2e.ps1
$ErrorActionPreference = 'Stop'
try { [Console]::OutputEncoding = [System.Text.UTF8Encoding]::new() } catch {}

$root = Split-Path -Parent $PSScriptRoot
$ext = Join-Path $root 'extension'
$chrome = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
if (-not (Test-Path $chrome)) { $chrome = (Get-Command chrome.exe -ErrorAction SilentlyContinue).Source }
if (-not $chrome) { throw 'chrome.exe not found' }

$port = 9333
$base = "http://127.0.0.1:$port"
$profile = Join-Path $env:TEMP 'tunel-e2e-profile'
if (Test-Path $profile) { Remove-Item -Recurse -Force $profile }

$script:msgId = 0
$passed = 0
$failed = 0

function Check([bool]$cond, [string]$msg) {
  if ($cond) { $script:passed++; Write-Output "PASS $msg" }
  else { $script:failed++; Write-Output "FAIL $msg" }
}

function Connect-Cdp([string]$wsUrl) {
  $ws = [System.Net.WebSockets.ClientWebSocket]::new()
  [void]$ws.ConnectAsync([Uri]$wsUrl, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
  return $ws
}

function Invoke-Cdp($ws, [string]$method, $params) {
  $script:msgId++
  $id = $script:msgId
  $payload = @{ id = $id; method = $method; params = $params } | ConvertTo-Json -Depth 12 -Compress
  $bytes = [Text.Encoding]::UTF8.GetBytes($payload)
  [void]$ws.SendAsync([ArraySegment[byte]]::new($bytes), [System.Net.WebSockets.WebSocketMessageType]::Text, $true, [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
  while ($true) {
    $sb = New-Object Text.StringBuilder
    do {
      $buf = New-Object byte[] 262144
      $res = $ws.ReceiveAsync([ArraySegment[byte]]::new($buf), [System.Threading.CancellationToken]::None).GetAwaiter().GetResult()
      [void]$sb.Append([Text.Encoding]::UTF8.GetString($buf, 0, $res.Count))
    } while (-not $res.EndOfMessage)
    $obj = $sb.ToString() | ConvertFrom-Json
    if ($obj.id -eq $id) { return $obj }
  }
}

function Invoke-Eval($ws, [string]$expr) {
  $r = Invoke-Cdp $ws 'Runtime.evaluate' @{ expression = $expr; awaitPromise = $true; returnByValue = $true }
  if ($r.result.exceptionDetails) {
    $d = $r.result.exceptionDetails
    throw ("JS exception: " + $d.text + " " + ($d.exception.description))
  }
  return $r.result.result.value
}

function Wait-Until($ws, [string]$expr, [int]$timeoutMs = 8000) {
  $sw = [Diagnostics.Stopwatch]::StartNew()
  while ($sw.ElapsedMilliseconds -lt $timeoutMs) {
    if ((Invoke-Eval $ws $expr) -eq $true) { return $true }
    Start-Sleep -Milliseconds 120
  }
  return $false
}

function Open-Page([string]$url) {
  $t = curl.exe -s -X PUT "$base/json/new?$url" | ConvertFrom-Json
  if (-not $t.webSocketDebuggerUrl) { throw "Could not open page: $url" }
  $ws = Connect-Cdp $t.webSocketDebuggerUrl
  [void](Invoke-Cdp $ws 'Runtime.enable' @{})
  [void](Invoke-Cdp $ws 'Page.enable' @{})
  return $ws
}

function Save-Shot($ws, [string]$path, [int]$width, [int]$height, [double]$scale) {
  [void](Invoke-Cdp $ws 'Emulation.setDeviceMetricsOverride' @{ width = $width; height = $height; deviceScaleFactor = $scale; mobile = $false })
  Start-Sleep -Milliseconds 250
  $shot = Invoke-Cdp $ws 'Page.captureScreenshot' @{ format = 'png' }
  [IO.File]::WriteAllBytes($path, [Convert]::FromBase64String($shot.result.data))
  [void](Invoke-Cdp $ws 'Emulation.clearDeviceMetricsOverride' @{})
}

$chromeArgs = @(
  '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
  "--remote-debugging-port=$port", '--remote-allow-origins=*',
  '--enable-unsafe-extension-debugging',
  "--user-data-dir=$profile",
  'about:blank'
)
$proc = Start-Process -FilePath $chrome -ArgumentList $chromeArgs -PassThru -WindowStyle Hidden
$opened = @()
$browserWs = $null
$swWs = $null
$extId = $null

try {
  # 1) Load the unpacked extension through CDP (branded Chrome 137+ blocks --load-extension)
  $ver = $null
  $bootWatch = [Diagnostics.Stopwatch]::StartNew()
  while (-not $ver -and $bootWatch.ElapsedMilliseconds -lt 15000) {
    Start-Sleep -Milliseconds 250
    try { $ver = curl.exe -s "$base/json/version" | ConvertFrom-Json } catch { $ver = $null }
  }
  if (-not $ver.webSocketDebuggerUrl) { throw 'Chrome DevTools endpoint did not start' }
  $browserWs = Connect-Cdp $ver.webSocketDebuggerUrl
  $load = Invoke-Cdp $browserWs 'Extensions.loadUnpacked' @{ path = $ext }
  if ($load.error) { throw ("Extensions.loadUnpacked failed: " + ($load.error | ConvertTo-Json -Compress)) }
  $extId = $load.result.id
  Check ([bool]$extId) "unpacked extension loaded via CDP (id: $extId)"

  $swTarget = $null
  $swWatch = [Diagnostics.Stopwatch]::StartNew()
  while (-not $swTarget -and $swWatch.ElapsedMilliseconds -lt 10000) {
    Start-Sleep -Milliseconds 250
    $targets = (curl.exe -s "$base/json/list" | ConvertFrom-Json)
    if ($targets -isnot [array]) { $targets = @($targets) }
    $swTarget = $targets | Where-Object { $_.type -eq 'service_worker' -and $_.url -eq "chrome-extension://$extId/background.js" } | Select-Object -First 1
  }
  Check ($null -ne $swTarget) 'extension service worker running'
  if (-not $swTarget) { throw 'Extension service worker did not appear' }

  $swWs = Connect-Cdp $swTarget.webSocketDebuggerUrl
  [void](Invoke-Cdp $swWs 'Runtime.enable' @{})

  $manifestName = Invoke-Eval $swWs 'chrome.runtime.getManifest().name'
  Check ($manifestName -like '*T*nel*') 'manifest name readable from service worker'

  # Fresh-install auto-seed may still be running in the background; wait for it to settle first
  $null = Wait-Until $swWs "(async () => { const s = await chrome.storage.local.get(['seededAt','nodes']); return !!s.seededAt || (Array.isArray(s.nodes) && s.nodes.length > 0); })()" 3000

  # Background update check (GitHub) writes updateInfo once; wait for it so it cannot race the reset
  $null = Wait-Until $swWs "(async () => { const u = (await chrome.storage.local.get('updateInfo')).updateInfo; return !!(u && u.seed && u.seed.lastCheckAt && u.app && u.app.lastCheckAt); })()" 30000

  # Reset state to clean defaults
  $null = Invoke-Eval $swWs '(async () => { await chrome.storage.local.clear(); await initializeDefaults(); return true; })()'

  # 2) Popup - empty state
  $popupUrl = "chrome-extension://$extId/popup.html"
  $popup = Open-Page $popupUrl
  $opened += $popup
  $ok = Wait-Until $popup "document.readyState === 'complete' && document.getElementById('status-text').textContent.length > 0"
  Check $ok 'popup loaded'
  $s = Invoke-Eval $popup @'
(() => ({
  pillOff: document.getElementById('status-pill').classList.contains('off'),
  emptyHidden: document.getElementById('empty-state').hidden,
  toggleHidden: document.getElementById('toggle-btn').hidden,
  selectHidden: document.querySelector('.server-row').hidden,
  options: document.getElementById('node-select').options.length,
  infoHidden: document.getElementById('info-card').hidden,
  alertHidden: document.getElementById('alert').hidden
}))()
'@
  Check ($s.pillOff -and -not $s.emptyHidden -and $s.toggleHidden -and $s.selectHidden -and $s.options -eq 0 -and $s.infoHidden -and $s.alertHidden) 'popup empty state (no servers) renders correctly'
  Save-Shot $popup (Join-Path $PSScriptRoot 'shot-popup-empty.png') 360 470 2

  # 2b) Auto-seeded free proxy list (fresh install state; expectations derived from seed data)
  $null = Invoke-Eval $swWs "(async () => { const r = await applySeed(false); return r.ok; })()"
  [void](Invoke-Cdp $popup 'Page.reload' @{})
  Start-Sleep -Milliseconds 700
  $ok = Wait-Until $popup "document.getElementById('node-select') && document.querySelectorAll('#node-select optgroup').length >= 10"
  Check $ok 'popup after auto-seed: country optgroups rendered'
  $seed = Invoke-Eval $popup @'
(() => {
  const sel = document.getElementById('node-select');
  const groups = Array.from(sel.querySelectorAll('optgroup'));
  const opts = Array.from(sel.options);
  const selectedOpt = opts.find(o => o.value === sel.value);
  const meta = document.getElementById('server-meta');
  const refreshBtn = document.getElementById('refresh-nodes-btn');
  const META = window.TUNEL_SEED_META || { count: 0, countries: 0 };
  const SEED = window.TUNEL_SEED || [];
  const flag = (cc) => typeof window.tunelFlag === 'function' ? window.tunelFlag(cc) : '';
  const cname = (cc, fb) => typeof window.tunelCountryName === 'function' ? window.tunelCountryName(cc, fb) : (fb || cc);
  const expectedLabel = (n) => flag(n.countryCode) + ' ' + cname(n.countryCode, n.country) + (n.city ? ' \u2014 ' + n.city : '') + ' \u00b7 ' + n.latencyMs + ' ms';
  const sorted = SEED.slice().sort((a, b) => a.latencyMs - b.latencyMs);
  const fastest = sorted[0];
  const fastestId = fastest ? ('auto-' + String(fastest.host).replace(/[^a-zA-Z0-9.-]/g, '_') + '-' + fastest.port) : '';
  const byCc = {};
  SEED.forEach((n) => { (byCc[n.countryCode] = byCc[n.countryCode] || []).push(n); });
  let pairCc = null;
  Object.keys(byCc).forEach((cc) => { if (!pairCc && byCc[cc].length >= 2) pairCc = cc; });
  const pairGroup = pairCc ? groups.find((g) => g.label.indexOf(cname(pairCc, '')) !== -1) : null;
  const pairOpts = pairGroup ? Array.from(pairGroup.querySelectorAll('option')).map((o) => o.textContent) : [];
  const pairSorted = pairCc ? byCc[pairCc].slice().sort((a, b) => a.latencyMs - b.latencyMs) : [];
  const selectedText = selectedOpt ? selectedOpt.textContent : '';
  const metaText = meta.textContent || '';
  return {
    seedCount: META.count,
    seedCountries: META.countries,
    groups: groups.length,
    options: opts.length,
    firstLabel: groups[0] ? groups[0].label : '',
    flagOk: groups[0] ? /^\uD83C[\uDDE6-\uDDFF]\uD83C[\uDDE6-\uDDFF] /.test(groups[0].label) : false,
    groupCountsOk: groups.length > 0 && groups.every((g) => /\(\d+\)$/.test(g.label)),
    pairCc: pairCc,
    pairCount: pairOpts.length,
    pairFirstOk: !!pairSorted[0] && pairOpts[0] === expectedLabel(pairSorted[0]),
    pairSecondOk: !!pairSorted[1] && pairOpts[1] === expectedLabel(pairSorted[1]),
    selectedOk: !!fastest && selectedText === expectedLabel(fastest),
    selectedValue: sel.value,
    fastestId: fastestId,
    metaHidden: meta.hidden,
    metaCountOk: metaText.indexOf(String(META.count)) !== -1,
    metaCountryOk: metaText.indexOf(String(META.countries)) !== -1,
    emptyHidden: document.getElementById('empty-state').hidden,
    refreshDisabled: refreshBtn.disabled,
    selectDisabled: sel.disabled,
    toggleDisabled: document.getElementById('toggle-btn').disabled,
    hintHidden: document.getElementById('hint').hidden,
    scanHidden: document.getElementById('scan-box').hidden,
    manualGroupAbsent: !groups.some((g) => g.label.indexOf('Kendi') !== -1)
  };
})()
'@
  Check ($seed.groups -eq $seed.seedCountries -and $seed.options -eq $seed.seedCount -and $seed.seedCount -ge 10 -and $seed.emptyHidden -and -not $seed.metaHidden -and $seed.metaCountOk -and $seed.metaCountryOk -and $seed.hintHidden -eq $false -and $seed.scanHidden) 'seeded popup: all ready proxies grouped by country, meta line shows count and countries, hint visible'
  Check ($seed.flagOk -and $seed.groupCountsOk -and $seed.pairCc -and $seed.pairCount -ge 2 -and $seed.pairFirstOk -and $seed.pairSecondOk) 'seeded popup: groups use flag + Turkish name + count; multi-node country options sorted by latency'
  Check ($seed.selectedOk -and $seed.selectedValue -eq $seed.fastestId -and $seed.manualGroupAbsent) 'seeded popup: fastest proxy preselected, option shows flag + country + city + latency, no manual group'
  Check (-not $seed.refreshDisabled -and -not $seed.selectDisabled -and -not $seed.toggleDisabled) 'seeded popup: refresh, select and connect controls enabled'
  Save-Shot $popup (Join-Path $PSScriptRoot 'shot-popup-seeded.png') 360 470 2

  # Reset back to empty state for the manual-node tests
  $null = Invoke-Eval $swWs '(async () => { await chrome.storage.local.clear(); await initializeDefaults(); return true; })()'

  # 3) Options - add a node through the real form
  $optionsUrl = "chrome-extension://$extId/options.html"
  $options = Open-Page $optionsUrl
  $opened += $options
  $ok = Wait-Until $options "document.readyState === 'complete' && document.getElementById('node-empty') && !document.getElementById('node-empty').hidden"
  Check $ok 'options page loaded, empty list visible'

  $null = Invoke-Eval $options @'
(() => {
  document.getElementById('node-name').value = 'E2E Sunucu';
  document.getElementById('node-host').value = 'https://127.0.0.1:9/yz';
  document.getElementById('node-port').value = '9';
  document.getElementById('node-username').value = 'kullanici';
  document.getElementById('node-password').value = 'sifre-123456';
  document.getElementById('node-form').requestSubmit();
  return true;
})()
'@
  $ok = Wait-Until $options "document.querySelectorAll('#node-list .node-card').length === 1" 4000
  Check $ok 'options form saved a node (card rendered)'
  $s = Invoke-Eval $options @'
(() => {
  const card = document.querySelector('#node-list .node-card');
  return {
    selected: card.classList.contains('selected'),
    name: card.querySelector('.node-name').textContent,
    meta: card.querySelector('.node-meta').textContent,
    badge: card.querySelector('.badge') ? card.querySelector('.badge').textContent : '',
    emptyHidden: document.getElementById('node-empty').hidden,
    toast: document.getElementById('toast').textContent,
    toastHidden: document.getElementById('toast').hidden,
    formReset: document.getElementById('node-host').value === '' && document.getElementById('node-port').value === '8443',
    passType: document.getElementById('node-password').type
  };
})()
'@
  Check ($s.selected -and $s.name -eq 'E2E Sunucu' -and $s.badge -eq ([string]::new([char[]]@(83,101,231,105,108,105))) -and $s.emptyHidden -and $s.formReset -and $s.passType -eq 'password') 'node card, selected badge, form reset'
  Check ($s.meta -match 'HTTPS' -and $s.meta -match '127\.0\.0\.1:9' -and $s.meta -match 'kullanici' -and $s.meta -notmatch 'sifre') 'node meta shows scheme/host/port/user and never the password'
  Check ((-not $s.toastHidden) -and $s.toast.Length -gt 5) 'save toast shown'

  # password show/hide toggle
  $null = Invoke-Eval $options "document.querySelector('#node-list .btn-secondary').click(); true"
  Start-Sleep -Milliseconds 150
  $edit = Invoke-Eval $options @'
(() => {
  const before = { id: document.getElementById('node-id').value, host: document.getElementById('node-host').value, port: document.getElementById('node-port').value, title: document.getElementById('form-title').textContent, cancelHidden: document.getElementById('cancel-edit-btn').hidden, pw: document.getElementById('node-password').value };
  document.getElementById('toggle-pass').click();
  const t1 = document.getElementById('node-password').type;
  document.getElementById('toggle-pass').click();
  const t2 = document.getElementById('node-password').type;
  return Object.assign(before, { t1, t2 });
})()
'@
  Check ($edit.id.Length -gt 3 -and $edit.host -eq '127.0.0.1' -and $edit.port -eq '9' -and $edit.pw -eq 'sifre-123456' -and $edit.cancelHidden -eq $false -and $edit.t1 -eq 'text' -and $edit.t2 -eq 'password') 'edit button loads node into form; password show/hide works'
  # Cancel edit
  $null = Invoke-Eval $options "document.getElementById('cancel-edit-btn').click(); true"
  Start-Sleep -Milliseconds 100
  $c = Invoke-Eval $options "({ id: document.getElementById('node-id').value, hidden: document.getElementById('cancel-edit-btn').hidden, title: document.getElementById('form-title').textContent })"
  Check ($c.id -eq '' -and $c.hidden) 'cancel edit resets the form'

  # Validation: username without password rejected
  $null = Invoke-Eval $options @'
(() => {
  document.getElementById('node-host').value = 'ikinci.example';
  document.getElementById('node-username').value = 'kullanici';
  document.getElementById('node-password').value = '';
  document.getElementById('node-form').requestSubmit();
  return true;
})()
'@
  Start-Sleep -Milliseconds 200
  $v = Invoke-Eval $options "({ errHidden: document.getElementById('node-form-error').hidden, errText: document.getElementById('node-form-error').textContent, cards: document.querySelectorAll('#node-list .node-card').length })"
  Check ((-not $v.errHidden) -and $v.errText.Length -gt 5 -and $v.cards -eq 1) 'client validation blocks username without password'
  $null = Invoke-Eval $options "document.getElementById('cancel-edit-btn').click(); true"

  # Settings form
  $null = Invoke-Eval $options @'
(() => {
  document.getElementById('bypass-list').value = 'localhost\n*.example.com\n\n127.0.0.1';
  document.getElementById('bypass-list').dispatchEvent(new Event('input'));
  document.getElementById('auto-failover').checked = false;
  document.getElementById('auto-failover').dispatchEvent(new Event('change'));
  document.getElementById('settings-form').requestSubmit();
  return true;
})()
'@
  Start-Sleep -Milliseconds 400
  $st = Invoke-Eval $options "(async () => { const r = await chrome.runtime.sendMessage({ type: 'state' }); return r.state; })()"
  Check ($st.settings.bypassList.Count -eq 3 -and $st.settings.autoFailover -eq $false -and $st.settings.blockWebrtc -eq $true) 'settings saved through form (3 bypass rules, failover off, webrtc on)'
  Check ($st.nodes.Count -eq 1 -and $st.nodes[0].host -eq '127.0.0.1' -and $st.nodes[0].port -eq 9 -and $st.selectedNodeId -eq $st.nodes[0].id) 'stored node normalized (host stripped of scheme/path)'

  # Restore settings for visual shot
  $null = Invoke-Eval $options @'
(() => {
  document.getElementById('bypass-list').value = 'localhost\n127.0.0.1\n<local>\n*.banka.com.tr';
  document.getElementById('auto-failover').checked = true;
  document.getElementById('settings-form').requestSubmit();
  return true;
})()
'@
  Start-Sleep -Milliseconds 400

  # 4) Popup with a node - disconnected
  [void](Invoke-Cdp $popup 'Page.reload' @{})
  Start-Sleep -Milliseconds 700
  $null = Wait-Until $popup "document.getElementById('node-select') && document.getElementById('node-select').options.length === 1"
  $s = Invoke-Eval $popup @'
(() => ({
  pillOff: document.getElementById('status-pill').classList.contains('off'),
  emptyHidden: document.getElementById('empty-state').hidden,
  toggleHidden: document.getElementById('toggle-btn').hidden,
  selectHidden: document.querySelector('.server-row').hidden,
  selectDisabled: document.getElementById('node-select').disabled,
  optionText: document.getElementById('node-select').options[0].textContent,
  toggleText: document.getElementById('toggle-text').textContent,
  infoHidden: document.getElementById('info-card').hidden,
  hintHidden: document.getElementById('hint').hidden
}))()
'@
  Check ($s.pillOff -and $s.emptyHidden -and -not $s.toggleHidden -and -not $s.selectHidden -and $s.selectDisabled -and $s.optionText -eq 'E2E Sunucu' -and $s.toggleText -match '^Ba.lan$' -and $s.infoHidden) 'popup with one server: enabled connect button, select disabled (single), hint visible'
  Save-Shot $popup (Join-Path $PSScriptRoot 'shot-popup-ready.png') 360 380 2

  # 5) Real connect attempt to unreachable proxy -> must fail cleanly and roll back
  $null = Invoke-Eval $popup "document.getElementById('toggle-btn').click(); true"
  $ok = Wait-Until $popup "!document.getElementById('alert').hidden || document.getElementById('status-text').textContent === 'Ba\u011fl\u0131'" 15000
  Check $ok 'connect attempt resolved in popup'
  $s = Invoke-Eval $popup @'
(() => ({
  alertHidden: document.getElementById('alert').hidden,
  alertText: document.getElementById('alert').textContent,
  alertClass: document.getElementById('alert').className,
  pillClass: document.getElementById('status-pill').className,
  toggleText: document.getElementById('toggle-text').textContent,
  toggleDisabled: document.getElementById('toggle-btn').disabled
}))()
'@
  Check ((-not $s.alertHidden) -and $s.alertClass -match 'error' -and $s.pillClass -match 'off' -and -not $s.toggleDisabled) 'unreachable proxy -> Turkish error shown, back to disconnected, button usable'
  Write-Output "  error text: $($s.alertText)"
  $proxyState = Invoke-Eval $popup "(async () => { const v = await chrome.proxy.settings.get({}); return { level: v.levelOfControl, hasRules: !!(v.value && v.value.rules) }; })()"
  Check ($proxyState.hasRules -eq $false) 'proxy settings rolled back after failed connect'
  $webrtcState = Invoke-Eval $popup "(async () => { const v = await chrome.privacy.network.webRTCIPHandlingPolicy.get({}); const st = await chrome.storage.local.get(['prevWebrtcPolicy']); return { value: v.value, prev: st.prevWebrtcPolicy === undefined ? null : st.prevWebrtcPolicy }; })()"
  Check ($webrtcState.value -eq 'default' -and $null -eq $webrtcState.prev) 'WebRTC policy rolled back after failed connect'
  $store = Invoke-Eval $swWs "(async () => (await chrome.storage.local.get(['connected','lastExit','lastError','prevWebrtcPolicy'])))()"
  Check ($store.connected -eq $false -and $null -eq $store.lastExit -and $null -eq $store.lastError -and $null -eq $store.prevWebrtcPolicy) 'storage clean after failed connect'

  # 6) Connected-state visual rendering (inject a fresh cached state so popup does not auto-probe)
  $nodeId = $st.nodes[0].id
  $null = Invoke-Eval $swWs @"
(async () => {
  await chrome.storage.local.set({
    connected: true,
    lastExit: { ip: '203.0.113.7', country: 'T\u00fcrkiye', countryCode: 'TR', city: '\u0130stanbul', isp: '\u00d6rnek Hosting A.\u015e.', latencyMs: 48, checkedAt: Date.now() },
    lastError: null
  });
  return true;
})()
"@
  $null = Invoke-Eval $swWs "(async () => { await chrome.action.setBadgeText({ text: 'ON' }); await chrome.action.setBadgeBackgroundColor({ color: '#059669' }); return true; })()"
  [void](Invoke-Cdp $popup 'Page.reload' @{})
  Start-Sleep -Milliseconds 700
  $null = Wait-Until $popup "document.getElementById('info-card') && !document.getElementById('info-card').hidden"
  $s = Invoke-Eval $popup @'
(() => ({
  pillOk: document.getElementById('status-pill').classList.contains('ok'),
  statusNode: document.getElementById('status-node').textContent,
  toggleConnected: document.getElementById('toggle-btn').classList.contains('connected'),
  toggleText: document.getElementById('toggle-text').textContent,
  ip: document.getElementById('info-ip').textContent,
  loc: document.getElementById('info-location').textContent,
  isp: document.getElementById('info-isp').textContent,
  latency: document.getElementById('info-latency').textContent,
  rowLocHidden: document.getElementById('row-location').hidden,
  hintHidden: document.getElementById('hint').hidden,
  alertHidden: document.getElementById('alert').hidden,
  emptyHidden: document.getElementById('empty-state').hidden
}))()
'@
  Check ($s.pillOk -and $s.statusNode -eq 'E2E Sunucu' -and $s.toggleConnected -and $s.ip -eq '203.0.113.7' -and $s.loc -match 'T.rkiye' -and $s.loc -match 'stanbul' -and $s.isp -match 'rnek Hosting' -and $s.latency -eq '48 ms' -and -not $s.rowLocHidden -and $s.hintHidden -and $s.alertHidden -and $s.emptyHidden) 'connected popup renders status, exit IP, flag/country/city, ISP, latency'
  Write-Output "  toggle text: $($s.toggleText) | location: $($s.loc)"
  $badge = Invoke-Eval $popup "(async () => { const t = await chrome.action.getBadgeText({}); const c = await chrome.action.getBadgeBackgroundColor({}); return { t: t, c: c }; })()"
  Check ($badge.t -eq 'ON') 'badge shows ON'
  Save-Shot $popup (Join-Path $PSScriptRoot 'shot-popup-connected.png') 360 520 2

  # 7) Connected popup switch to another server: add second node via options, then select in popup -> failure rolls back
  $null = Invoke-Eval $options @'
(() => {
  document.getElementById('node-name').value = 'Yedek Sunucu';
  document.getElementById('node-host').value = 'https://127.0.0.1:10/baska/yol';
  document.getElementById('node-form').requestSubmit();
  return true;
})()
'@
  Start-Sleep -Milliseconds 500
  $null = Invoke-Eval $options "true"
  $optsState = Invoke-Eval $options "(async () => { const r = await chrome.runtime.sendMessage({ type: 'state' }); return r.state; })()"
  Check ($optsState.nodes.Count -eq 2 -and $optsState.nodes[1].host -eq '127.0.0.1' -and $optsState.nodes[1].port -eq 10) 'second node added via options; embedded port 10 taken from pasted URL (port field left at default)'

  [void](Invoke-Cdp $popup 'Page.reload' @{})
  Start-Sleep -Milliseconds 700
  $null = Wait-Until $popup "document.getElementById('node-select').options.length === 2"
  $sel = Invoke-Eval $popup @'
(() => {
  const sel = document.getElementById('node-select');
  return { count: sel.options.length, disabled: sel.disabled, value: sel.value, texts: Array.from(sel.options).map(o => o.textContent) };
})()
'@
  Check ($sel.count -eq 2 -and -not $sel.disabled -and $sel.texts[0] -eq 'E2E Sunucu' -and $sel.texts[1] -eq 'Yedek Sunucu') 'popup lists both servers and select is enabled'

  # Switch to backup while "connected" -> real connect to 127.0.0.1:10 fails -> rollback to previous (E2E Sunucu node)
  $null = Invoke-Eval $popup @'
(() => {
  const sel = document.getElementById('node-select');
  sel.value = sel.options[1].value;
  sel.dispatchEvent(new Event('change'));
  return true;
})()
'@
  $ok = Wait-Until $popup "!document.getElementById('alert').hidden" 15000
  $s = Invoke-Eval $popup @'
(() => ({
  alertHidden: document.getElementById('alert').hidden,
  alertText: document.getElementById('alert').textContent,
  pillOk: document.getElementById('status-pill').classList.contains('ok'),
  selectedValue: document.getElementById('node-select').value,
  statusNode: document.getElementById('status-node').textContent,
  alertClass: document.getElementById('alert').className
}))()
'@
  Check ($ok -and -not $s.alertHidden -and $s.alertClass -match 'error' -and $s.pillOk) 'switching to unreachable backup shows error and remains connected'
  $after = Invoke-Eval $popup "(async () => { const r = await chrome.runtime.sendMessage({ type: 'state' }); const p = await chrome.proxy.settings.get({}); const sp = p.value && p.value.rules && p.value.rules.singleProxy ? p.value.rules.singleProxy : null; return { selectedNodeId: r.state.selectedNodeId, proxyHost: sp ? sp.host : null, proxyPort: sp ? sp.port : null, connected: r.state.connected, node0: r.state.nodes[0].id, rawProxy: p.value, level: p.levelOfControl }; })()"
  Check ($after.connected -eq $true -and $after.selectedNodeId -eq $after.node0 -and $after.proxyHost -eq '127.0.0.1' -and $after.proxyPort -eq 9) 'failed switch rolled back to original server (state + proxy)'

  # 8) Options page with two nodes - visual check
  [void](Invoke-Cdp $options 'Page.reload' @{})
  Start-Sleep -Milliseconds 700
  $null = Wait-Until $options "document.querySelectorAll('#node-list .node-card').length === 2"
  $optsUi = Invoke-Eval $options @'
(() => ({
  cards: document.querySelectorAll('#node-list .node-card').length,
  emptyHidden: document.getElementById('node-empty').hidden,
  selectedName: document.querySelector('#node-list .node-card.selected .node-name').textContent,
  bypass: document.getElementById('bypass-list').value,
  webrtc: document.getElementById('block-webrtc').checked,
  failover: document.getElementById('auto-failover').checked,
  passVisible: document.querySelector('#node-list .node-meta').textContent.indexOf('sifre') !== -1,
  scanBtn: !!document.getElementById('nodes-scan-btn') && !document.getElementById('nodes-scan-btn').disabled,
  scanBoxHidden: document.getElementById('nodes-scan-box').hidden,
  autoBadges: document.querySelectorAll('#node-list .badge.ready').length,
  autoSeedToggle: !!document.getElementById('auto-update-seed') && document.getElementById('auto-update-seed').checked,
  appToggle: !!document.getElementById('check-app-updates') && document.getElementById('check-app-updates').checked,
  checkUpdatesBtn: !!document.getElementById('check-updates-btn'),
  versionText: document.getElementById('update-current-version').textContent,
  updatePanel: !!document.getElementById('updates-title')
}))()
'@
  Check ($optsUi.cards -eq 2 -and $optsUi.emptyHidden -and $optsUi.selectedName -eq 'E2E Sunucu' -and $optsUi.bypass -match '\*\.banka\.com\.tr' -and $optsUi.webrtc -eq $true -and $optsUi.failover -eq $true -and -not $optsUi.passVisible -and $optsUi.scanBtn -and $optsUi.scanBoxHidden -and $optsUi.autoBadges -eq 0) 'options page reload shows saved nodes, settings and refresh control'
  Check ($optsUi.updatePanel -and $optsUi.autoSeedToggle -and $optsUi.appToggle -and $optsUi.checkUpdatesBtn -and $optsUi.versionText -match '1\.2\.0') 'options page shows update settings, check button and current version'
  Save-Shot $options (Join-Path $PSScriptRoot 'shot-options.png') 1080 1320 1

  # Cleanup: disconnect through the background
  $clean = Invoke-Eval $swWs "(async () => { const r = await handleMessage({ type: 'disconnect' }); return { connected: r.state.connected, nodeCount: r.state.nodes.length }; })()"
  Check ($clean.connected -eq $false -and $clean.nodeCount -eq 2) 'cleanup disconnect ok'
} catch {
  $script:failed++
  Write-Output ("FAIL unexpected: " + $_.Exception.Message)
} finally {
  foreach ($ws in $opened) { try { $ws.Dispose() } catch {} }
  if ($swWs) { try { $swWs.Dispose() } catch {} }
  if ($browserWs) { try { $browserWs.Dispose() } catch {} }
  try { Stop-Process -Id $proc.Id -Force -ErrorAction SilentlyContinue } catch {}
  Start-Sleep -Milliseconds 400
  Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Where-Object { $_.CommandLine -like '*tunel-e2e-profile*' } | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
  Start-Sleep -Milliseconds 300
  try { Remove-Item -Recurse -Force $profile -ErrorAction SilentlyContinue } catch {}
}

Write-Output ''
if ($failed -eq 0) { Write-Output "E2E: ALL PASSED ($passed checks)" } else { Write-Output "E2E: $failed FAILED / $passed passed" }
if ($failed -ne 0) { exit 1 }
