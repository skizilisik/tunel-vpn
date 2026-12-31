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
   * Parses a pasted address: "https://vpn.example.com:8443/path" -> host "vpn.example.com", port 8443.
   * Returns null for the port when the address does not contain one (the form port field is used).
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
        return { ok: false, error: 'No response from background.' };
      }
      return res;
    } catch (err) {
      return {
        ok: false,
        error: err && err.message ? err.message : 'Connection error'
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

  /* ---------------- Server list ---------------- */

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
        badge.textContent = 'Selected';
        top.appendChild(badge);
      }

      if (n.auto) {
        const autoBadge = document.createElement('span');
        autoBadge.className = 'badge ready';
        autoBadge.textContent = 'Ready';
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
      editBtn.textContent = 'Edit';
      editBtn.addEventListener('click', () => startEdit(n.id));

      const deleteBtn = document.createElement('button');
      deleteBtn.type = 'button';
      deleteBtn.className = 'btn btn-small btn-danger';
      deleteBtn.textContent = 'Delete';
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
    els.togglePass.textContent = 'Show';
    els.togglePass.setAttribute('aria-label', 'Show password');
    els.formTitle.textContent = 'New Server';
    els.saveNodeBtn.textContent = 'Save Server';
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
    els.togglePass.textContent = 'Show';
    els.togglePass.setAttribute('aria-label', 'Show password');
    els.formTitle.textContent = 'Edit Server';
    els.saveNodeBtn.textContent = 'Save Changes';
    els.cancelEditBtn.hidden = false;
    clearFormError();

    if (typeof els.nodeName.scrollIntoView === 'function') {
      els.nodeName.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
    els.nodeName.focus();
  }

  async function removeNode(node) {
    const ok = window.confirm('Delete server "' + node.name + '"?');
    if (!ok) return;

    const res = await send({ type: 'deleteNode', id: node.id });
    if (!res.ok) {
      showToast(res.error || 'Could not delete server.', 'error');
      return;
    }

    state = res.state;
    if (els.nodeId.value === node.id) resetNodeForm();
    renderNodes();
    showToast('Server deleted.', 'ok');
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
      showFormError('Server address is required.');
      return;
    }
    if (/[\s/:?#@]/.test(host)) {
      showFormError('Invalid server address. Enter only a domain or IP (e.g. vpn.example.com).');
      return;
    }
    if (!isValidPort(port)) {
      showFormError('Port must be an integer between 1 and 65535.');
      return;
    }
    if (username && !password) {
      showFormError('If you enter a username, a password is also required.');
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
      showFormError(res.error || 'Could not save server.');
      return;
    }

    state = res.state;
    resetNodeForm();
    renderNodes();
    showToast('Server saved.', 'ok');
  }

  /* ---------------- Ready-server scan ---------------- */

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
    els.scanBtnText.textContent = running ? 'Scanning…' : 'Refresh Ready Servers';

    if (!running) return;

    let text = 'Downloading proxy lists…';
    let pct = 8;
    if (scan.phase === 'test') {
      const total = Number(scan.total) || 0;
      const tested = Number(scan.tested) || 0;
      text = total
        ? 'Scanning servers: ' + tested + '/' + total + ' · ' + (Number(scan.found) || 0) + ' working'
        : 'Scanning servers…';
      pct = total ? Math.max(8, Math.min(100, Math.round((tested / total) * 100))) : 8;
    } else if (scan.phase === 'geo') {
      text = 'Fetching location info… (' + (Number(scan.geoDone) || 0) + '/' + (Number(scan.found) || 0) + ')';
      pct = 100;
    }
    if (scan.cancelling) text = 'Cancelling…';
    els.scanText.textContent = text;
    els.scanFill.style.width = pct + '%';
    els.scanCancel.disabled = !!scan.cancelling;
    els.scanBox.classList.toggle('cancelling', !!scan.cancelling);
  }

  async function startScan() {
    if (!state || isScanRunning()) return;
    const res = await send({ type: 'refreshNodes' });
    if (!res.ok) {
      showToast(res.error || 'Could not start scan.', 'error');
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
        auto.length + ' working proxies found' + (countries ? ' (' + countries + ' countries)' : '') + ' and added to the list.',
        'ok'
      );
    }
  }

  /* ---------------- Settings ---------------- */

  function fillSettings() {
    if (!state || settingsDirty) return;
    const s = state.settings || {};
    els.bypassList.value = Array.isArray(s.bypassList) ? s.bypassList.join('\n') : '';
    els.blockWebrtc.checked = s.blockWebrtc !== false;
    els.autoFailover.checked = s.autoFailover !== false;
    if (els.autoUpdateSeed) els.autoUpdateSeed.checked = s.autoUpdateSeed !== false;
    if (els.checkAppUpdates) els.checkAppUpdates.checked = s.checkAppUpdates !== false;
  }

  /* ---------------- Updates ---------------- */

  function formatUpdateTime(ts) {
    try {
      const d = new Date(Number(ts));
      if (Number.isNaN(d.getTime())) return '';
      return d.toLocaleString('en-US', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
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
      if (bundled && bundled.count) parts.push('Built-in: ' + bundled.count + ' proxies / ' + bundled.countries + ' countries');
      if (seed && (seed.count || seed.version)) {
        parts.push('GitHub list: ' + (seed.count || '?') + ' proxies' + (seed.countries ? ' / ' + seed.countries + ' countries' : ''));
        if (seed.lastSuccessAt) parts.push('last check ' + formatUpdateTime(seed.lastSuccessAt));
      }
      els.updateSeedInfo.textContent = parts.join(' · ');
    }

    if (els.appUpdateBanner) {
      const show = !!(app && app.updateAvailable);
      els.appUpdateBanner.hidden = !show;
      if (show) {
        if (els.appUpdateTitle) els.appUpdateTitle.textContent = 'New version available: v' + app.latestVersion;
        if (els.appUpdateNotes) {
          const notes = String(app.notes || '').trim();
          els.appUpdateNotes.textContent = notes ? notes.slice(0, 400) : 'The GitHub Releases page has release notes and a downloadable package.';
        }
        if (els.appUpdateLink && app.releaseUrl) els.appUpdateLink.href = app.releaseUrl;
      }
    }

    if (els.updateStatus && !els.updateStatus.dataset.busy) {
      const bits = [];
      if (seed && seed.error) bits.push('Proxy list: ' + seed.error);
      else if (seed && seed.updated && seed.appliedCount) bits.push(seed.appliedCount + ' updated ready proxies processed.');
      if (app && app.error) bits.push('Version check: ' + app.error);
      else if (app && app.updateAvailable) bits.push('New version ready: v' + app.latestVersion);
      else if (app && app.lastSuccessAt) bits.push('Version up to date (v' + (app.currentVersion || version) + ').');
      els.updateStatus.textContent = bits.join(' ');
    }
  }

  async function onUpdateToggle(kind, input) {
    const value = !!input.checked;
    const res = await send({ type: 'saveSettings', settings: { [kind]: value } });
    if (!res.ok) {
      showToast(res.error || 'Could not save setting.', 'error');
      input.checked = !value;
      return;
    }
    state = res.state;
    showToast('Update setting saved.', 'ok');
  }

  async function onCheckUpdates() {
    if (!els.checkUpdatesBtn) return;
    els.checkUpdatesBtn.disabled = true;
    if (els.updateStatus) {
      els.updateStatus.dataset.busy = '1';
      els.updateStatus.textContent = 'Checking for updates on GitHub…';
    }
    const res = await send({ type: 'checkUpdates', force: true });
    els.checkUpdatesBtn.disabled = false;
    if (els.updateStatus) delete els.updateStatus.dataset.busy;
    if (!res.ok) {
      if (els.updateStatus) els.updateStatus.textContent = res.error || 'Check failed.';
      return;
    }
    if (res.updateInfo) state.updateInfo = res.updateInfo;
    renderUpdateInfo();
    const seedMsg = res.seed && res.seed.updated
      ? 'Ready proxy list updated (' + (res.seed.updateInfo?.seed?.appliedCount || '') + ' proxies). '
      : '';
    const appMsg = res.app && res.app.updateAvailable ? 'New version found.' : 'Your version is up to date.';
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
      showToast(res.error || 'Could not save settings.', 'error');
      return;
    }

    state = res.state;
    settingsDirty = false;
    fillSettings();
    showToast('Settings saved.', 'ok');
  }

  /* ---------------- Backup ---------------- */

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
    link.download = 'tunel-backup.json';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast('Backup downloaded. The file contains proxy passwords.', 'ok');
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
        throw new Error('File is not valid JSON.');
      }
      if (!data || typeof data !== 'object' || !Array.isArray(data.nodes)) {
        throw new Error('Unrecognized backup file (missing nodes field).');
      }
      const ok = window.confirm(
        'Your current servers and settings will be replaced by the backup. Continue?'
      );
      if (!ok) return;

      const res = await send({ type: 'importData', data });
      if (!res.ok) throw new Error(res.error || 'Could not load backup.');

      state = res.state;
      settingsDirty = false;
      resetNodeForm();
      renderNodes();
      fillSettings();
      showToast('Backup loaded. Active connection was disconnected.', 'ok');
    } catch (err) {
      showToast(err && err.message ? err.message : 'Could not load backup.', 'error');
    } finally {
      els.importFile.value = '';
    }
  }

  /* ---------------- Events and startup ---------------- */

  function bind() {
    els.form.addEventListener('submit', onNodeSubmit);
    els.cancelEditBtn.addEventListener('click', resetNodeForm);

    els.togglePass.addEventListener('click', () => {
      const show = els.nodePassword.type === 'password';
      els.nodePassword.type = show ? 'text' : 'password';
      els.togglePass.textContent = show ? 'Hide' : 'Show';
      els.togglePass.setAttribute('aria-label', show ? 'Hide password' : 'Show password');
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
      showToast(res.error || 'Could not read state.', 'error');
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
