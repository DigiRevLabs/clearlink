import { cleanUrl } from '../shared/cleaner.js';

const DEFAULT_SETTINGS = {
  enabled: true,
  cleanOnCopy: true,
  shortenAmazon: true,
  allowlistedDomains: [],
  extraParams: []
};

const els = {
  statusDot: document.getElementById('statusDot'),
  toggleMasterBtn: document.getElementById('toggleMasterBtn'),
  todayCount: document.getElementById('todayCount'),
  totalCount: document.getElementById('totalCount'),
  tabStatusPill: document.getElementById('tabStatusPill'),
  tabUrlPreview: document.getElementById('tabUrlPreview'),
  removedTags: document.getElementById('removedTags'),
  copyTabBtn: document.getElementById('copyTabBtn'),
  allowlistBtn: document.getElementById('allowlistBtn'),
  manualInput: document.getElementById('manualInput'),
  cleanManualBtn: document.getElementById('cleanManualBtn'),
  manualResult: document.getElementById('manualResult'),
  optCleanOnCopy: document.getElementById('optCleanOnCopy'),
  optShortAmazon: document.getElementById('optShortAmazon'),
  statusMsg: document.getElementById('statusMsg')
};

let settings = { ...DEFAULT_SETTINGS };
let currentTabResult = null;
let currentHost = '';
let statusTimer = null;

function showStatus(msg) {
  els.statusMsg.textContent = msg;
  els.statusMsg.classList.remove('hidden');
  clearTimeout(statusTimer);
  statusTimer = setTimeout(() => els.statusMsg.classList.add('hidden'), 2400);
}

async function refreshUI() {
  const data = await chrome.storage.local.get(['clearlinkSettings', 'clearlinkStats']);
  settings = { ...DEFAULT_SETTINGS, ...(data.clearlinkSettings || {}) };
  const stats = data.clearlinkStats || { todayStripped: 0, totalStripped: 0 };

  els.statusDot.classList.toggle('off', !settings.enabled);
  els.toggleMasterBtn.classList.toggle('active', settings.enabled);
  els.toggleMasterBtn.textContent = settings.enabled ? 'SHIELD ON' : 'PAUSED';
  els.todayCount.textContent = String(stats.todayStripped || 0);
  els.totalCount.textContent = String(stats.totalStripped || 0);
  els.optCleanOnCopy.checked = settings.cleanOnCopy !== false;
  els.optShortAmazon.checked = settings.shortenAmazon !== false;

  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
  const rawUrl = tab?.url || '';
  if (!rawUrl || !rawUrl.startsWith('http')) {
    els.tabUrlPreview.textContent = 'Open any webpage to inspect and clean its URL.';
    els.tabStatusPill.textContent = 'IDLE';
    els.tabStatusPill.classList.remove('dirty');
    els.copyTabBtn.disabled = true;
    els.allowlistBtn.disabled = true;
    return;
  }

  try {
    currentHost = new URL(rawUrl).hostname.toLowerCase();
  } catch {
    currentHost = '';
  }

  const isPausedHost = settings.allowlistedDomains.includes(currentHost);
  els.allowlistBtn.textContent = isPausedHost ? 'Resume Site' : 'Pause on Site';

  currentTabResult = cleanUrl(rawUrl, settings);
  els.tabUrlPreview.textContent = currentTabResult.cleanedUrl;

  if (currentTabResult.changed) {
    const n = currentTabResult.removedParams.length;
    els.tabStatusPill.textContent = `${n} TRACKER${n === 1 ? '' : 'S'} FOUND`;
    els.tabStatusPill.classList.add('dirty');
    els.removedTags.innerHTML = '';
    for (const p of currentTabResult.removedParams.slice(0, 8)) {
      const chip = document.createElement('span');
      chip.className = 'param-chip';
      chip.textContent = p.key;
      els.removedTags.appendChild(chip);
    }
    els.removedTags.classList.remove('hidden');
  } else {
    els.tabStatusPill.textContent = isPausedHost ? 'PAUSED' : 'CLEAN';
    els.tabStatusPill.classList.remove('dirty');
    els.removedTags.classList.add('hidden');
  }
}

async function saveSettings() {
  await chrome.storage.local.set({ clearlinkSettings: settings });
}

els.toggleMasterBtn.addEventListener('click', async () => {
  settings.enabled = !settings.enabled;
  await saveSettings();
  await chrome.runtime.sendMessage({ type: 'CLEARLINK_SET_ENABLED', enabled: settings.enabled });
  await refreshUI();
});

els.copyTabBtn.addEventListener('click', async () => {
  if (!currentTabResult) return;
  await navigator.clipboard.writeText(currentTabResult.cleanedUrl);
  if (currentTabResult.changed) {
    await chrome.runtime.sendMessage({
      type: 'CLEARLINK_RECORD_CLEAN',
      count: currentTabResult.removedParams.length,
      originalUrl: currentTabResult.originalUrl,
      cleanedUrl: currentTabResult.cleanedUrl,
      removedKeys: currentTabResult.removedParams.map((p) => p.key)
    });
    showStatus(`Copied clean URL (${currentTabResult.removedParams.length} stripped)`);
  } else {
    showStatus('Copied clean URL');
  }
  await refreshUI();
});

els.allowlistBtn.addEventListener('click', async () => {
  if (!currentHost) return;
  if (settings.allowlistedDomains.includes(currentHost)) {
    settings.allowlistedDomains = settings.allowlistedDomains.filter((d) => d !== currentHost);
    showStatus(`Resumed cleaning on ${currentHost}`);
  } else {
    settings.allowlistedDomains = [...settings.allowlistedDomains, currentHost];
    showStatus(`Paused cleaning on ${currentHost}`);
  }
  await saveSettings();
  await chrome.runtime.sendMessage({
    type: 'CLEARLINK_SYNC_ALLOWLIST',
    allowlistedDomains: settings.allowlistedDomains
  });
  await refreshUI();
});

els.cleanManualBtn.addEventListener('click', async () => {
  const raw = els.manualInput.value.trim();
  if (!raw) return;
  const res = cleanUrl(raw, settings);
  if (!res.valid) {
    els.manualResult.textContent = 'Enter a valid http:// or https:// link.';
    els.manualResult.classList.remove('hidden');
    return;
  }
  await navigator.clipboard.writeText(res.cleanedUrl);
  els.manualResult.textContent = res.changed
    ? `Cleaned & copied (${res.removedParams.length} removed): ${res.cleanedUrl}`
    : `Already clean & copied: ${res.cleanedUrl}`;
  els.manualResult.classList.remove('hidden');
  if (res.changed) {
    await chrome.runtime.sendMessage({
      type: 'CLEARLINK_RECORD_CLEAN',
      count: res.removedParams.length,
      originalUrl: res.originalUrl,
      cleanedUrl: res.cleanedUrl,
      removedKeys: res.removedParams.map((p) => p.key)
    });
    await refreshUI();
  }
});

els.manualInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') els.cleanManualBtn.click();
});

els.optCleanOnCopy.addEventListener('change', async () => {
  settings.cleanOnCopy = els.optCleanOnCopy.checked;
  await saveSettings();
});

els.optShortAmazon.addEventListener('change', async () => {
  settings.shortenAmazon = els.optShortAmazon.checked;
  await saveSettings();
  await refreshUI();
});

refreshUI();

