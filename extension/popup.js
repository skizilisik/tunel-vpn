'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  const els = {
    statusPill: $('status-pill'),
    statusText: $('status-text'),
    statusNode: $('status-node'),
    nodeSelect: $('node-select'),
    serverRow: document.querySelector('.server-row'),
    serverMeta: $('server-meta'),
    refreshNodesBtn: $('refresh-nodes-btn'),
    toggleBtn: $('toggle-btn'),
    toggleText: $('toggle-text'),
    scanBox: $('scan-box'),
    scanText: $('scan-text'),
    scanFill: $('scan-fill'),
    scanCancel: $('scan-cancel'),
    emptyState: $('empty-state'),
    scanBtn: $('scan-btn'),
    addServerBtn: $('add-server-btn'),
    infoCard: $('info-card'),
    refreshBtn: $('refresh-btn'),
    infoIp: $('info-ip'),
    infoLocation: $('info-location'),
    rowLocation: $('row-location'),
    infoIsp: $('info-isp'),
    rowIsp: $('row-isp'),
    infoLatency: $('info-latency'),
    autoNote: $('auto-note'),
    alert: $('alert'),
    hint: $('hint'),
    openOptions: $('open-options'),
    updateBanner: $('update-banner'),
    updateBannerText: $('update-banner-text'),
    updateBannerLink: $('update-banner-link'),
    updateBannerClose: $('update-banner-close')
  };

  let state = null;
  let busy = null; // null | 'connecting' | 'disconnecting'
  let testing = false;
  let alertMsg = null; // { text, type }
  let optionsSig = '';
  let lastScanRunning = false;
  let dismissedUpdateVersion = null;

  function renderUpdateBanner() {
    if (!els.updateBanner) return;
    const app = state && state.updateInfo && state.updateInfo.app;
    const show = !!(app && app.updateAvailable && app.latestVersion && app.latestVersion !== dismissedUpdateVersion);
    els.updateBanner.hidden = !show;
    if (show) {
      if (els.updateBannerText) {
        els.updateBannerText.textContent = 'Yeni sürüm: v' + app.latestVersion;
      }
      if (els.updateBannerLink && app.releaseUrl) els.updateBannerLink.href = app.releaseUrl;
    }
  }

  async function send(message) {
    try {
      const res = await chrome.runtime.sendMessage(message);
      if (!res || typeof res !== 'object') {
        return { ok: false, error: 'Arka plandan yanıt alınamadı.' };
      }
      return res;
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Bağlantı hatası'
      };
    }
  }

  function flagEmoji(code) {
    if (typeof window.tunelFlag === 'function') return window.tunelFlag(code);
    return '';
  }

  function countryName(code, fallback) {
    if (typeof window.tunelCountryName === 'function') return window.tunelCountryName(code, fallback);
    return fallback || code || '';
  }

  function latencyOf(node) {
    return node && typeof node.latencyMs === 'number' && isFinite(node.latencyMs) ? node.latencyMs : null;
  }

  function byLatency(a, b) {
    return (latencyOf(a) ?? 1e9) - (latencyOf(b) ?? 1e9);
  }

  function isScanRunning() {
    return !!(state && state.scan && state.scan.running);
  }

  /**
   * Düğümleri seçim listesi için gruplara ayırır:
   *  - elle eklenenler: "Kendi sunucularım"
   *  - otomatikler: ülke başına bir grup (bayrak + Türkçe ülke adı), en hızlı ülke en üstte
   */
  function buildGroups(nodes) {
    const manual = nodes.filter((n) => !n.auto);
    const auto = nodes.filter((n) => n.auto);
    const groups = [];

    if (manual.length) {
      groups.push({ key: 'manual', label: 'Kendi sunucularım', nodes: manual.slice() });
    }

    const byCountry = new Map();
    for (const n of auto) {
      const cc = n.countryCode || '';
      if (!byCountry.has(cc)) byCountry.set(cc, []);
      byCountry.get(cc).push(n);
    }

    const countryGroups = [];
    for (const [cc, list] of byCountry.entries()) {
      list.sort(byLatency);
      const name = countryName(cc, list[0].country) || 'Diğer';
      const flag = flagEmoji(cc);
      countryGroups.push({
        key: 'cc-' + (cc || 'xx'),
        label: (flag ? flag + ' ' : '') + name + ' (' + list.length + ')',
        nodes: list,
        best: latencyOf(list[0]) ?? 1e9
      });
    }
    countryGroups.sort((a, b) => a.best - b.best || a.label.localeCompare(b.label, 'tr'));

    return groups.concat(countryGroups);
  }

  function optionLabel(node, seen) {
    let base;
    if (node.auto) {
      const lat = latencyOf(node);
      const cc = node.countryCode || '';
      const flag = flagEmoji(cc);
      const cname = countryName(cc, node.country);
      const parts = [];
      if (cname) parts.push((flag ? flag + ' ' : '') + cname);
      if (node.city) parts.push(node.city);
      const left = parts.join(' — ') || node.name || node.host;
      base = left + (lat !== null ? ' · ' + lat + ' ms' : '');
    } else {
      base = node.name;
    }
    const count = seen.get(base) || 0;
    seen.set(base, count + 1);
    return count === 0 ? base : base + ' #' + (count + 1);
  }

  function renderSelect(nodes, selected) {
    const sig = nodes
      .map((n) => [n.id, n.name, n.auto ? '1' : '0', n.countryCode || '', n.country || '', n.city || '', n.latencyMs, n.host, n.port, n.username || ''].join('|'))
      .join('::') + '|sel:' + (selected ? selected.id : '');

    if (sig !== optionsSig) {
      optionsSig = sig;
      els.nodeSelect.textContent = '';
      const groups = buildGroups(nodes);
      const seen = new Map();
      for (const g of groups) {
        let parent;
        if (g.key === 'manual') {
          parent = els.nodeSelect;
        } else {
          parent = document.createElement('optgroup');
          parent.label = g.label;
          els.nodeSelect.appendChild(parent);
        }
        for (const n of g.nodes) {
          const opt = document.createElement('option');
          opt.value = n.id;
          opt.textContent = optionLabel(n, seen);
          parent.appendChild(opt);
        }
      }
    }
    if (selected) els.nodeSelect.value = selected.id;
  }

  function formatTime(ts) {
    try {
      const d = new Date(ts);
      const pad = (x) => String(x).padStart(2, '0');
      return pad(d.getDate()) + '.' + pad(d.getMonth() + 1) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    } catch (_) {
      return '';
    }
  }

  function renderScan() {
    const scan = state.scan;
    if (!scan || !scan.running) {
      els.scanBox.hidden = true;
      return;
    }
    els.scanBox.hidden = false;
    let text = 'Proxy listeleri indiriliyor…';
    let pct = 8;
    if (scan.phase === 'test') {
      const total = Number(scan.total) || 0;
      const tested = Number(scan.tested) || 0;
      text = total
        ? 'Sunucular taranıyor: ' + tested + '/' + total + ' · ' + (Number(scan.found) || 0) + ' çalışan'
        : 'Sunucular taranıyor…';
      pct = total ? Math.max(8, Math.min(100, Math.round((tested / total) * 100))) : 8;
    } else if (scan.phase === 'geo') {
      text = 'Konum bilgileri alınıyor… (' + (Number(scan.geoDone) || 0) + '/' + (Number(scan.found) || 0) + ')';
      pct = 100;
    }
    if (scan.cancelling) text = 'İptal ediliyor…';
    els.scanText.textContent = text;
    els.scanFill.style.width = pct + '%';
    els.scanCancel.disabled = !!scan.cancelling;
    els.scanBox.classList.toggle('cancelling', !!scan.cancelling);
  }

  function render() {
    if (!state) return;

    const nodes = Array.isArray(state.nodes) ? state.nodes : [];
    const hasNodes = nodes.length > 0;
    const connected = !!state.connected;
    const scanning = isScanRunning();
    const selected =
      nodes.find((n) => n.id === state.selectedNodeId) || (hasNodes ? nodes[0] : null);

    // Sunucu listesi (ülkeye göre gruplu)
    if (hasNodes) {
      renderSelect(nodes, selected);
      els.nodeSelect.disabled = !!busy || nodes.length < 2 || scanning;
    }

    renderUpdateBanner();

    const autoNodes = nodes.filter((n) => n.auto);
    if (hasNodes && autoNodes.length) {
      const countries = new Set(autoNodes.map((n) => n.countryCode).filter(Boolean)).size;
      let meta = autoNodes.length + ' hazır proxy · ' + countries + ' ülke';
      if (state.autoUpdatedAt) meta += ' · ' + formatTime(state.autoUpdatedAt) + ' güncellendi';
      els.serverMeta.textContent = meta;
      els.serverMeta.hidden = false;
    } else {
      els.serverMeta.hidden = true;
      els.serverMeta.textContent = '';
    }

    els.serverRow.hidden = !hasNodes;
    els.toggleBtn.hidden = !hasNodes;
    els.emptyState.hidden = hasNodes;
    els.scanBtn.disabled = scanning;

    // Durum
    let pillClass = 'off';
    let statusText = 'Bağlı değil';
    if (busy === 'connecting') {
      pillClass = 'warn';
      statusText = 'Bağlanıyor…';
    } else if (busy === 'disconnecting') {
      pillClass = 'warn';
      statusText = 'Kesiliyor…';
    } else if (connected && state.lastError) {
      pillClass = 'warn';
      statusText = 'Bağlı — sorunlu';
    } else if (connected) {
      pillClass = 'ok';
      statusText = 'Bağlı';
    }
    els.statusPill.className = 'pill ' + pillClass;
    els.statusText.textContent = statusText;
    els.statusNode.textContent = selected && (connected || busy) ? selected.name : '';

    // Ana düğme
    els.toggleBtn.classList.toggle('connected', connected && !busy);
    els.toggleBtn.classList.toggle('busy', !!busy);
    els.toggleBtn.disabled = !!busy || !hasNodes || scanning;
    els.toggleText.textContent =
      busy === 'connecting'
        ? 'Bağlanıyor…'
        : busy === 'disconnecting'
          ? 'Kesiliyor…'
          : connected
            ? 'Bağlantıyı Kes'
            : 'Bağlan';

    // Sunucuları yenile düğmesi (tarama sürerken devre dışı)
    els.refreshNodesBtn.disabled = !!busy || scanning;
    els.refreshNodesBtn.classList.toggle('spinning', scanning);

    // Tarama kutusu
    renderScan();

    // Bilgi kartı / ipucu
    els.infoCard.hidden = !connected;
    els.hint.hidden = !hasNodes || connected || !!busy || scanning;

    if (connected) {
      const exit = state.lastExit || {};
      els.infoIp.textContent = exit.ip || (testing ? 'Test ediliyor…' : '—');

      const locParts = [];
      if (exit.country) {
        const flag = flagEmoji(exit.countryCode);
        locParts.push(((flag ? flag + ' ' : '') + exit.country).trim());
      }
      if (exit.city) locParts.push(exit.city);
      const locText = locParts.join(' · ');

      els.infoLocation.textContent = locText || (testing ? 'Test ediliyor…' : '—');
      els.rowLocation.hidden = !locText && !testing;
      els.infoIsp.textContent = exit.isp || (testing ? 'Test ediliyor…' : '—');
      els.rowIsp.hidden = !exit.isp && !testing;
      els.infoLatency.textContent =
        typeof exit.latencyMs === 'number' ? exit.latencyMs + ' ms' : '—';

      els.autoNote.hidden = !(selected && selected.auto);

      els.infoCard.classList.toggle('testing', testing);
      els.refreshBtn.disabled = testing || !!busy;
    } else {
      els.infoCard.classList.remove('testing');
      els.autoNote.hidden = true;
    }

    // Uyarı
    let alertToShow = alertMsg;
    if (!alertToShow && connected && state.lastError) {
      alertToShow = { text: state.lastError, type: 'warn' };
    }
    if (alertToShow) {
      els.alert.hidden = false;
      els.alert.className = 'alert ' + (alertToShow.type || 'error');
      els.alert.textContent = alertToShow.text;
    } else {
      els.alert.hidden = true;
      els.alert.textContent = '';
      els.alert.className = 'alert';
    }
  }

  async function loadState() {
    const res = await send({ type: 'state' });
    if (res.ok) {
      state = res.state;
      lastScanRunning = isScanRunning();
    } else {
      alertMsg = { text: res.error || 'Durum okunamadı.', type: 'error' };
    }
    render();
  }

  async function handleScanFinished(scan) {
    const res = await send({ type: 'state' });
    if (res.ok) {
      state = res.state;
      lastScanRunning = isScanRunning();
    }
    if (scan && scan.error) {
      alertMsg = { text: scan.error, type: scan.cancelled ? 'info' : 'error' };
    } else if (scan && scan.phase === 'done') {
      const auto = (state && Array.isArray(state.nodes) ? state.nodes : []).filter((n) => n.auto);
      const countries = new Set(auto.map((n) => n.countryCode).filter(Boolean)).size;
      alertMsg = {
        text: auto.length + ' çalışan proxy bulundu' + (countries ? ' (' + countries + ' ülke)' : '') + ' ve listeye eklendi.',
        type: 'info'
      };
    }
    render();
    if (state && state.connected) refreshTest({ manual: false });
  }

  async function refreshTest(options) {
    const manual = !!(options && options.manual);
    if (!state || !state.connected || testing) return;

    // Çok taze ve zengin bir sonuç varsa otomatik testi atla
    if (
      !manual &&
      state.lastExit &&
      state.lastExit.country &&
      state.lastExit.checkedAt &&
      Date.now() - state.lastExit.checkedAt < 60000
    ) {
      return;
    }

    testing = true;
    if (manual) alertMsg = null;
    render();

    const res = await send({ type: 'test' });
    testing = false;

    if (res.ok) {
      if (res.state) state = res.state;
      else if (res.exit) state.lastExit = res.exit;
      if (manual) alertMsg = null;
    } else {
      if (res.state) state = res.state;
      alertMsg = { text: res.error || 'Bağlantı testi başarısız.', type: 'error' };
    }
    render();
  }

  async function doConnect(nodeId) {
    const requested = state && Array.isArray(state.nodes)
      ? state.nodes.find((n) => n.id === nodeId)
      : null;
    busy = 'connecting';
    alertMsg = null;
    render();

    const res = await send({ type: 'connect', nodeId });
    busy = null;

    if (res.ok) {
      if (res.state) state = res.state;
      if (res.switchedTo && res.switchedTo !== nodeId) {
        const alt = state.nodes.find((n) => n.id === res.switchedTo);
        alertMsg = {
          text: (requested ? requested.name : 'Seçilen sunucu') + ' yanıt vermedi; ' +
            (alt ? alt.name : 'çalışan başka bir sunucu') + ' sunucusuna geçildi.',
          type: 'info'
        };
      }
      render();
      refreshTest({ manual: false });
    } else {
      const st = await send({ type: 'state' });
      if (st.ok) state = st.state;
      alertMsg = { text: res.error || 'Bağlanılamadı.', type: 'error' };
      render();
    }
  }

  async function onToggle() {
    if (!state || busy || isScanRunning()) return;

    if (state.connected) {
      busy = 'disconnecting';
      alertMsg = null;
      render();

      const res = await send({ type: 'disconnect' });
      busy = null;

      if (res.ok) {
        state = res.state;
      } else {
        alertMsg = { text: res.error || 'Bağlantı kesilemedi.', type: 'error' };
        const st = await send({ type: 'state' });
        if (st.ok) state = st.state;
      }
      render();
      return;
    }

    const nodeId = els.nodeSelect.value || state.selectedNodeId;
    if (!nodeId) return;
    await doConnect(nodeId);
  }

  async function onSelectChange() {
    if (!state || busy) return;
    const nodeId = els.nodeSelect.value;
    if (!nodeId) return;

    if (state.connected) {
      await doConnect(nodeId);
      return;
    }

    const res = await send({ type: 'setSelected', nodeId });
    if (res.ok) state = res.state;
    else alertMsg = { text: res.error || 'Sunucu seçilemedi.', type: 'error' };
    render();
  }

  async function startScan() {
    if (!state || busy) return;
    alertMsg = null;
    const res = await send({ type: 'refreshNodes' });
    if (!res.ok) {
      alertMsg = { text: res.error || 'Tarama başlatılamadı.', type: 'error' };
      render();
      return;
    }
    if (res.state) state = res.state;
    lastScanRunning = isScanRunning();
    render();
  }

  async function cancelScan() {
    els.scanCancel.disabled = true;
    const res = await send({ type: 'cancelRefresh' });
    if (res.ok && res.state) state = res.state;
    render();
  }

  function openOptions() {
    chrome.runtime.openOptionsPage();
    window.close();
  }

  function bind() {
    els.toggleBtn.addEventListener('click', onToggle);
    els.nodeSelect.addEventListener('change', onSelectChange);
    els.refreshBtn.addEventListener('click', () => refreshTest({ manual: true }));
    els.refreshNodesBtn.addEventListener('click', startScan);
    els.scanBtn.addEventListener('click', startScan);
    els.scanCancel.addEventListener('click', cancelScan);
    els.openOptions.addEventListener('click', openOptions);
    els.addServerBtn.addEventListener('click', openOptions);
    if (els.updateBannerClose) {
      els.updateBannerClose.addEventListener('click', () => {
        const app = state && state.updateInfo && state.updateInfo.app;
        dismissedUpdateVersion = app ? app.latestVersion : '*';
        renderUpdateBanner();
      });
    }

    // Arka plandaki tarama / bağlantı değişikliklerini canlı yansıt
    if (chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !state) return;
        let scanChanged = false;
        let finishedScan = null;

        if (changes.scan) {
          const next = changes.scan.newValue || null;
          state.scan = next;
          scanChanged = true;
          const running = isScanRunning();
          if (lastScanRunning && !running) finishedScan = next;
          lastScanRunning = running;
        }
        if (changes.nodes && Array.isArray(changes.nodes.newValue)) {
          state.nodes = changes.nodes.newValue;
          optionsSig = '';
        }
        if (changes.selectedNodeId) state.selectedNodeId = changes.selectedNodeId.newValue;
        if (changes.autoUpdatedAt) state.autoUpdatedAt = changes.autoUpdatedAt.newValue;
        if (changes.connected !== undefined) state.connected = !!changes.connected.newValue;
        if (changes.lastExit !== undefined) state.lastExit = changes.lastExit.newValue;
        if (changes.lastError !== undefined) state.lastError = changes.lastError.newValue;
        if (changes.settings !== undefined) state.settings = changes.settings.newValue;
        if (changes.updateInfo !== undefined) state.updateInfo = changes.updateInfo.newValue;

        if (scanChanged && finishedScan) {
          handleScanFinished(finishedScan);
          return;
        }
        render();
      });
    }
  }

  async function init() {
    bind();
    await loadState();
    if (state && state.connected) {
      refreshTest({ manual: false });
    }
  }

  document.addEventListener('DOMContentLoaded', init);
})();
