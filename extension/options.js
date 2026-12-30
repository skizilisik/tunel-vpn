'use strict';

(function () {
  const $ = (id) => document.getElementById(id);

  const SCHEME_LABELS = {
    https: 'HTTPS',
    http: 'HTTP',
    socks5: 'SOCKS5',
    socks4: 'SOCKS4'
  };

  function flagEmoji(code) {
    if (typeof window.tunelFlag === 'function') return window.tunelFlag(code);
    return '';
  }

  function countryName(code, fallback) {
    if (typeof window.tunelCountryName === 'function') return window.tunelCountryName(code, fallback);
    return fallback || code || '';
  }

  function isValidPort(port) {
    return Number.isInteger(port) && port >= 1 && port <= 65535;
  }

  /**
   * Yapıştırılan adresi ayrıştırır: "https://vpn.ornek.com:8443/yol" -> host "vpn.ornek.com", port 8443.
   * Adres içindeki port yoksa null döner (formdaki port alanı kullanılır).
   */
  function parseHostInput(value) {
    let host = String(value || '').trim();
    host = host.replace(/^[a-z][a-z0-9+.-]*:\/\//i, '');
    host = host.replace(/[/?#].*$/, '');
    if (host.includes('@')) host = host.slice(host.lastIndexOf('@') + 1);

    let port = null;
    const m = /^([^:]+):(\d{1,5})$/.exec(host);
    if (m) {
      const p = Number(m[2]);
      if (isValidPort(p)) {
        host = m[1];
        port = p;
      }
    }
    return { host, port };
  }

  const els = {
    nodeList: $('node-list'),
    nodeEmpty: $('node-empty'),
    form: $('node-form'),
    formTitle: $('form-title'),
    formError: $('node-form-error'),
    nodeId: $('node-id'),
    nodeName: $('node-name'),
    nodeHost: $('node-host'),
    nodePort: $('node-port'),
    nodeScheme: $('node-scheme'),
    nodeUsername: $('node-username'),
    nodePassword: $('node-password'),
    togglePass: $('toggle-pass'),
    saveNodeBtn: $('save-node-btn'),
    cancelEditBtn: $('cancel-edit-btn'),
    settingsForm: $('settings-form'),
    bypassList: $('bypass-list'),
    blockWebrtc: $('block-webrtc'),
    autoFailover: $('auto-failover'),
    saveSettingsBtn: $('save-settings-btn'),
    exportBtn: $('export-btn'),
    importFile: $('import-file'),
    scanBtn: $('nodes-scan-btn'),
    scanBtnText: $('nodes-scan-btn-text'),
    scanBox: $('nodes-scan-box'),
    scanText: $('nodes-scan-text'),
    scanFill: $('nodes-scan-fill'),
    scanCancel: $('nodes-scan-cancel'),
    toast: $('toast'),
    autoUpdateSeed: $('auto-update-seed'),
    checkAppUpdates: $('check-app-updates'),
    checkUpdatesBtn: $('check-updates-btn'),
    updateStatus: $('update-status'),
    appUpdateBanner: $('app-update-banner'),
    appUpdateTitle: $('app-update-title'),
    appUpdateNotes: $('app-update-notes'),
    appUpdateLink: $('app-update-link'),
    updateSeedInfo: $('update-seed-info'),
    updateCurrentVersion: $('update-current-version')
  };

  let state = null;
  let settingsDirty = false;
  let toastTimer = null;
  let lastScanRunning = false;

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

  function showToast(text, type) {
    els.toast.textContent = text;
    els.toast.className = 'toast ' + (type || 'ok');
    els.toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      els.toast.hidden = true;
    }, 3800);
  }

  /* ---------------- Sunucu listesi ---------------- */

  function renderNodes() {
    const nodes = state && Array.isArray(state.nodes) ? state.nodes : [];
    els.nodeList.textContent = '';
    els.nodeList.hidden = nodes.length === 0;
    els.nodeEmpty.hidden = nodes.length > 0;

    for (const n of nodes) {
      const selected = n.id === state.selectedNodeId;

      const card = document.createElement('div');
      card.className = 'node-card' + (selected ? ' selected' : '');

      const info = document.createElement('div');
      info.className = 'node-info';

      const top = document.createElement('div');
      top.className = 'node-top';

      const name = document.createElement('span');
      name.className = 'node-name';
      name.textContent = n.name;
      top.appendChild(name);

      if (selected) {
        const badge = document.createElement('span');
        badge.className = 'badge';
        badge.textContent = 'Seçili';
        top.appendChild(badge);
      }

      if (n.auto) {
        const autoBadge = document.createElement('span');
        autoBadge.className = 'badge ready';
        autoBadge.textContent = 'Hazır';
        top.appendChild(autoBadge);

        const cc = n.countryCode || '';
        if (cc) {
          const ccBadge = document.createElement('span');
          ccBadge.className = 'badge country';
          ccBadge.textContent = (flagEmoji(cc) ? flagEmoji(cc) + ' ' : '') + countryName(cc, n.country);
          top.appendChild(ccBadge);
        }
      }

      const meta = document.createElement('div');
      meta.className = 'node-meta';
      const schemeLabel = SCHEME_LABELS[n.scheme] || String(n.scheme || '').toUpperCase();
      meta.textContent =
        schemeLabel + ' · ' + n.host + ':' + n.port + (n.username ? ' · ' + n.username : '');

      info.appendChild(top);
      info.appendChild(meta);

      if (n.auto) {
        const parts = [];
        if (n.city) parts.push(n.city);
        if (typeof n.latencyMs === 'number' && isFinite(n.latencyMs)) parts.push(n.latencyMs + ' ms');
        if (n.isp) parts.push(n.isp);
        if (parts.length) {
          const extra = document.createElement('div');
          extra.className = 'node-extra';
          extra.textContent = parts.join(' · ');
          info.appendChild(extra);
        }
      }

      const actions = document.createElement('div');
      actions.className = 'node-actions';

      const editBtn = document.createElement('button');
      editBtn.type = 'button';
      editBtn.className = 'btn btn-small btn-secondary';
      editBtn.textContent = 'Düzenle';
      editBtn.addEventListener('click', () => startEdit(n.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-small btn-danger';
      deleteBtn.textContent = 'Sil';
      deleteBtn.addEventListener('click', () => removeNode(n));

      actions.appendChild(editBtn);
      actions.appendChild(deleteBtn);

      card.appendChild(info);
      card.appendChild(actions);
      els.nodeList.appendChild(card);
    }
  }

  function showFormError(text) {
    els.formError.textContent = text;
    els.formError.hidden = false;
  }

  function clearFormError() {
    els.formError.textContent = '';
    els.formError.hidden = true;
  }

  function resetNodeForm() {
    els.form.reset();
    els.nodeId.value = '';
    els.nodePort.value = '8443';
    els.nodeScheme.value = 'https';
    els.nodePassword.type = 'password';
    els.togglePass.textContent = 'Göster';
    els.togglePass.setAttribute('aria-label', 'Şifreyi göster');
    els.formTitle.textContent = 'Yeni Sunucu';
    els.saveNodeBtn.textContent = 'Sunucuyu Kaydet';
    els.cancelEditBtn.hidden = true;
    clearFormError();
  }

  function startEdit(id) {
    const node = state && state.nodes.find((n) => n.id === id);
    if (!node) return;

    els.nodeId.value = node.id;
    els.nodeName.value = node.name;
    els.nodeHost.value = node.host;
    els.nodePort.value = String(node.port);
    els.nodeScheme.value = node.scheme || 'https';
    els.nodeUsername.value = node.username || '';
    els.nodePassword.value = node.password || '';
    els.nodePassword.type = 'password';
    els.togglePass.textContent = 'Göster';
    els.togglePass.setAttribute('aria-label', 'Şifreyi göster');
    els.formTitle.textContent = 'Sunucuyu Düzenle';
    els.saveNodeBtn.textContent = 'Değişiklikleri Kaydet';
    els.cancelEditBtn.hidden = false;
    clearFormError();

    if (typeof els.nodeName.scrollIntoView === 'function') {
      els.nodeName.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    els.nodeName.focus();
  }

  async function removeNode(node) {
    const ok = window.confirm('"' + node.name + '" sunucusu silinsin mi?');
    if (!ok) return;

    const res = await send({ type: 'deleteNode', id: node.id });
    if (!res.ok) {
      showToast(res.error || 'Sunucu silinemedi.', 'error');
      return;
    }

    state = res.state;
    if (els.nodeId.value === node.id) resetNodeForm();
    renderNodes();
    showToast('Sunucu silindi.', 'ok');
  }

  async function onNodeSubmit(event) {
    event.preventDefault();
    clearFormError();

    const parsed = parseHostInput(els.nodeHost.value);
    const host = parsed.host;

    const name = els.nodeName.value.trim();
    const portField = Number(els.nodePort.value);
    const port = isValidPort(parsed.port) ? parsed.port : portField;
    const scheme = els.nodeScheme.value;
    const username = els.nodeUsername.value.trim();
    const password = username ? els.nodePassword.value : '';

    if (!host) {
      showFormError('Sunucu adresi gerekli.');
      return;
    }
    if (/[\s/:?#@]/.test(host)) {
      showFormError('Sunucu adresi geçersiz. Yalnızca alan adı veya IP yazın (örn. vpn.ornek.com).');
      return;
    }
    if (!isValidPort(port)) {
      showFormError('Port 1 ile 65535 arasında bir tam sayı olmalı.');
      return;
    }
    if (username && !password) {
      showFormError('Kullanıcı adı girdiyseniz şifre de gerekli.');
      return;
    }

    const node = {
      id: els.nodeId.value || undefined,
      name: name || host,
      host,
      port,
      scheme,
      username,
      password
    };

    els.saveNodeBtn.disabled = true;
    const res = await send({ type: 'saveNode', node });
    els.saveNodeBtn.disabled = false;

    if (!res.ok) {
      showFormError(res.error || 'Sunucu kaydedilemedi.');
      return;
    }

    state = res.state;
    resetNodeForm();
    renderNodes();
    showToast('Sunucu kaydedildi.', 'ok');
  }

  /* ---------------- Hazır sunucu taraması ---------------- */

  function isScanRunning() {
    return !!(state && state.scan && state.scan.running);
  }

  function renderScan() {
    if (!els.scanBox) return;
    const scan = state && state.scan;
    const running = !!(scan && scan.running);

    els.scanBox.hidden = !running;
    els.scanBtn.disabled = running;
    els.scanBtn.classList.toggle('scanning', running);
    els.scanBtnText.textContent = running ? 'Taranıyor…' : 'Hazır Sunucuları Yenile';

    if (!running) return;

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

  async function startScan() {
    if (!state || isScanRunning()) return;
    const res = await send({ type: 'refreshNodes' });
    if (!res.ok) {
      showToast(res.error || 'Tarama başlatılamadı.', 'error');
      return;
    }
    if (res.state) {
      state = res.state;
      lastScanRunning = isScanRunning();
    }
    renderScan();
  }

  async function cancelScan() {
    els.scanCancel.disabled = true;
    const res = await send({ type: 'cancelRefresh' });
    if (res.ok && res.state) {
      state = res.state;
      lastScanRunning = isScanRunning();
    }
    renderScan();
  }

  function onScanFinished(scan) {
    if (!scan) return;
    if (scan.error) {
      showToast(scan.error, scan.cancelled ? 'ok' : 'error');
      return;
    }
    if (scan.phase === 'done') {
      const auto = state && Array.isArray(state.nodes) ? state.nodes.filter((n) => n.auto) : [];
      const countries = new Set(auto.map((n) => n.countryCode).filter(Boolean)).size;
      showToast(
        auto.length + ' çalışan proxy bulundu' + (countries ? ' (' + countries + ' ülke)' : '') + ' ve listeye eklendi.',
        'ok'
      );
    }
  }

  /* ---------------- Ayarlar ---------------- */

  function fillSettings() {
    if (!state || settingsDirty) return;
    const s = state.settings || {};
    els.bypassList.value = Array.isArray(s.bypassList) ? s.bypassList.join('\n') : '';
    els.blockWebrtc.checked = s.blockWebrtc !== false;
    els.autoFailover.checked = s.autoFailover !== false;
    if (els.autoUpdateSeed) els.autoUpdateSeed.checked = s.autoUpdateSeed !== false;
    if (els.checkAppUpdates) els.checkAppUpdates.checked = s.checkAppUpdates !== false;
  }

  /* ---------------- Güncellemeler ---------------- */

  function formatUpdateTime(ts) {
    try {
      const d = new Date(Number(ts));
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString('tr-TR', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
    } catch (_) {
      return '';
    }
  }

  function renderUpdateInfo() {
    if (!els.updateCurrentVersion) return;
    let version = '1.1.0';
    try { version = chrome.runtime.getManifest().version; } catch (_) {}
    els.updateCurrentVersion.textContent = 'v' + version;

    const info = (state && state.updateInfo) || {};
    const seed = info.seed || null;
    const app = info.app || null;

    if (els.updateSeedInfo) {
      const parts = [];
      const bundled = window.TUNEL_SEED_META;
      if (bundled && bundled.count) parts.push('Yerleşik: ' + bundled.count + ' proxy / ' + bundled.countries + ' ülke');
      if (seed && (seed.count || seed.version)) {
        parts.push('GitHub listesi: ' + (seed.count || '?') + ' proxy' + (seed.countries ? ' / ' + seed.countries + ' ülke' : ''));
        if (seed.lastSuccessAt) parts.push('son denetim ' + formatUpdateTime(seed.lastSuccessAt));
      }
      els.updateSeedInfo.textContent = parts.join(' · ');
    }

    if (els.appUpdateBanner) {
      const show = !!(app && app.updateAvailable);
      els.appUpdateBanner.hidden = !show;
      if (show) {
        if (els.appUpdateTitle) els.appUpdateTitle.textContent = 'Yeni sürüm var: v' + app.latestVersion;
        if (els.appUpdateNotes) {
          const notes = String(app.notes || '').trim();
          els.appUpdateNotes.textContent = notes ? notes.slice(0, 400) : 'GitHub Releases sayfasında sürüm notları ve indirilebilir paket var.';
        }
        if (els.appUpdateLink && app.releaseUrl) els.appUpdateLink.href = app.releaseUrl;
      }
    }

    if (els.updateStatus && !els.updateStatus.dataset.busy) {
      const bits = [];
      if (seed && seed.error) bits.push('Proxy listesi: ' + seed.error);
      else if (seed && seed.updated && seed.appliedCount) bits.push(seed.appliedCount + ' güncel hazır proxy işlendi.');
      if (app && app.error) bits.push('Sürüm denetimi: ' + app.error);
      else if (app && app.updateAvailable) bits.push('Yeni sürüm hazır: v' + app.latestVersion);
      else if (app && app.lastSuccessAt) bits.push('Sürüm güncel (v' + (app.currentVersion || version) + ').');
      els.updateStatus.textContent = bits.join(' ');
    }
  }

  async function onUpdateToggle(kind, input) {
    const value = !!input.checked;
    const res = await send({ type: 'saveSettings', settings: { [kind]: value } });
    if (!res.ok) {
      showToast(res.error || 'Ayar kaydedilemedi.', 'error');
      input.checked = !value;
      return;
    }
    state = res.state;
    showToast('Güncelleme ayarı kaydedildi.', 'ok');
  }

  async function onCheckUpdates() {
    if (!els.checkUpdatesBtn) return;
    els.checkUpdatesBtn.disabled = true;
    if (els.updateStatus) {
      els.updateStatus.dataset.busy = '1';
      els.updateStatus.textContent = 'GitHub üzerinden güncellemeler denetleniyor…';
    }
    const res = await send({ type: 'checkUpdates', force: true });
    els.checkUpdatesBtn.disabled = false;
    if (els.updateStatus) delete els.updateStatus.dataset.busy;
    if (!res.ok) {
      if (els.updateStatus) els.updateStatus.textContent = res.error || 'Denetim başarısız.';
      return;
    }
    if (res.updateInfo) state.updateInfo = res.updateInfo;
    renderUpdateInfo();
    const seedMsg = res.seed && res.seed.updated
      ? 'Hazır proxy listesi güncellendi (' + (res.seed.updateInfo?.seed?.appliedCount || '') + ' proxy). '
      : '';
    const appMsg = res.app && res.app.updateAvailable ? 'Yeni sürüm bulundu.' : 'Sürümünüz güncel.';
    if (els.updateStatus) els.updateStatus.textContent = seedMsg + appMsg;
  }

  async function onSettingsSubmit(event) {
    event.preventDefault();

    const bypassList = els.bypassList.value
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    const settings = {
      bypassList,
      blockWebrtc: els.blockWebrtc.checked,
      autoFailover: els.autoFailover.checked
    };

    els.saveSettingsBtn.disabled = true;
    const res = await send({ type: 'saveSettings', settings });
    els.saveSettingsBtn.disabled = false;

    if (!res.ok) {
      showToast(res.error || 'Ayarlar kaydedilemedi.', 'error');
      return;
    }

    state = res.state;
    settingsDirty = false;
    fillSettings();
    showToast('Ayarlar kaydedildi.', 'ok');
  }

  /* ---------------- Yedekleme ---------------- */

  function onExport() {
    if (!state) return;

    const data = {
      app: 'tunel-vpn',
      version: 1,
      exportedAt: new Date().toISOString(),
      nodes: state.nodes,
      selectedNodeId: state.selectedNodeId,
      settings: state.settings
    };

    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'tunel-yedek.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Yedek indirildi. Dosya proxy şifrelerini içerir.', 'ok');
  }

  async function onImportChange() {
    const file = els.importFile.files && els.importFile.files[0];
    if (!file) return;

    try {
      const text = await file.text();
      let data;
      try {
        data = JSON.parse(text);
      } catch (_) {
        throw new Error('Dosya geçerli bir JSON değil.');
      }
      if (!data || typeof data !== 'object' || !Array.isArray(data.nodes)) {
        throw new Error('Yedek dosyası tanınmadı (nodes alanı yok).');
      }
      const ok = window.confirm(
        'Mevcut sunucularınız ve ayarlarınız yedekle değiştirilecek. Devam edilsin mi?'
      );
      if (!ok) return;

      const res = await send({ type: 'importData', data });
      if (!res.ok) throw new Error(res.error || 'Yedek yüklenemedi.');

      state = res.state;
      settingsDirty = false;
      resetNodeForm();
      renderNodes();
      fillSettings();
      showToast('Yedek yüklendi. Etkin bağlantı kesildi.', 'ok');
    } catch (err) {
      showToast(err && err.message ? err.message : 'Yedek yüklenemedi.', 'error');
    } finally {
      els.importFile.value = '';
    }
  }

  /* ---------------- Olaylar ve başlangıç ---------------- */

  function bind() {
    els.form.addEventListener('submit', onNodeSubmit);
    els.cancelEditBtn.addEventListener('click', resetNodeForm);

    els.togglePass.addEventListener('click', () => {
      const show = els.nodePassword.type === 'password';
      els.nodePassword.type = show ? 'text' : 'password';
      els.togglePass.textContent = show ? 'Gizle' : 'Göster';
      els.togglePass.setAttribute('aria-label', show ? 'Şifreyi gizle' : 'Şifreyi göster');
    });

    els.settingsForm.addEventListener('submit', onSettingsSubmit);
    els.bypassList.addEventListener('input', () => { settingsDirty = true; });
    els.blockWebrtc.addEventListener('change', () => { settingsDirty = true; });
    els.autoFailover.addEventListener('change', () => { settingsDirty = true; });

    els.exportBtn.addEventListener('click', onExport);
    els.importFile.addEventListener('change', onImportChange);

    if (els.scanBtn) els.scanBtn.addEventListener('click', startScan);
    if (els.scanCancel) els.scanCancel.addEventListener('click', cancelScan);

    if (els.autoUpdateSeed) els.autoUpdateSeed.addEventListener('change', () => onUpdateToggle('autoUpdateSeed', els.autoUpdateSeed));
    if (els.checkAppUpdates) els.checkAppUpdates.addEventListener('change', () => onUpdateToggle('checkAppUpdates', els.checkAppUpdates));
    if (els.checkUpdatesBtn) els.checkUpdatesBtn.addEventListener('click', onCheckUpdates);

    if (chrome.storage && chrome.storage.onChanged) {
      chrome.storage.onChanged.addListener((changes, area) => {
        if (area !== 'local' || !state) return;
        let nodesChanged = false;
        let finishedScan = null;

        if (changes.nodes && Array.isArray(changes.nodes.newValue)) {
          state.nodes = changes.nodes.newValue;
          nodesChanged = true;
        }
        if (changes.selectedNodeId !== undefined) {
          state.selectedNodeId = changes.selectedNodeId.newValue;
          nodesChanged = true;
        }
        if (changes.scan) {
          const next = changes.scan.newValue || null;
          state.scan = next;
          const running = isScanRunning();
          if (lastScanRunning && !running) finishedScan = next;
          lastScanRunning = running;
        }
        if (changes.autoUpdatedAt !== undefined) state.autoUpdatedAt = changes.autoUpdatedAt.newValue;
        if (changes.updateInfo) {
          state.updateInfo = changes.updateInfo.newValue || null;
          renderUpdateInfo();
        }
        if (changes.settings && changes.settings.newValue) {
          state.settings = changes.settings.newValue;
          fillSettings();
        }

        if (nodesChanged) renderNodes();
        renderScan();
        if (finishedScan) onScanFinished(finishedScan);
      });
    }
  }

  async function init() {
    bind();
    const res = await send({ type: 'state' });
    if (!res.ok) {
      showToast(res.error || 'Durum okunamadı.', 'error');
      return;
    }
    state = res.state;
    lastScanRunning = isScanRunning();
    renderNodes();
    fillSettings();
    renderScan();
    renderUpdateInfo();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
