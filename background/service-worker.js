import { cleanUrl } from '../shared/cleaner.js';

const DEFAULT_SETTINGS = {
  enabled: true,
  cleanOnCopy: true,
  shortenAmazon: true,
  allowlistedDomains: [],
  extraParams: []
};

const DEFAULT_STATS = {
  totalStripped: 0,
  todayStripped: 0,
  todayDate: new Date().toISOString().slice(0, 10),
  recentCleaned: []
};

async function getSettings() {
  const { clearlinkSettings } = await chrome.storage.local.get('clearlinkSettings');
  return { ...DEFAULT_SETTINGS, ...(clearlinkSettings || {}) };
}

async function recordCleaned(count, originalUrl, cleanedUrl, removedKeys) {
  if (!count || count <= 0) return;
  const today = new Date().toISOString().slice(0, 10);
  const { clearlinkStats } = await chrome.storage.local.get('clearlinkStats');
  const stats = { ...DEFAULT_STATS, ...(clearlinkStats || {}) };

  if (stats.todayDate !== today) {
    stats.todayDate = today;
    stats.todayStripped = 0;
  }

  stats.totalStripped += count;
  stats.todayStripped += count;
  stats.recentCleaned = [
    {
      originalUrl,
      cleanedUrl,
      removedKeys: removedKeys.slice(0, 8),
      count,
      ts: Date.now()
    },
    ...(stats.recentCleaned || [])
  ].slice(0, 20);

  await chrome.storage.local.set({ clearlinkStats: stats });
  await chrome.action.setBadgeText({ text: stats.todayStripped > 99 ? '99+' : String(stats.todayStripped) });
  await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
}

const ALLOWLIST_RULE_BASE_ID = 10000

async function syncAllowlistDynamicRules(domains = []) {
  const existing = await chrome.declarativeNetRequest.getDynamicRules()
  const removeRuleIds = existing
    .filter((r) => r.id >= ALLOWLIST_RULE_BASE_ID)
    .map((r) => r.id)

  const uniqueDomains = [...new Set((domains || []).map((d) => String(d).trim().toLowerCase()).filter(Boolean))]
  const addRules = uniqueDomains.map((domain, idx) => ({
    id: ALLOWLIST_RULE_BASE_ID + idx,
    priority: 100,
    action: { type: 'allow' },
    condition: {
      requestDomains: [domain],
      resourceTypes: ['main_frame', 'sub_frame']
    }
  }))

  await chrome.declarativeNetRequest.updateDynamicRules({ removeRuleIds, addRules })
}

chrome.runtime.onInstalled.addListener(async () => {
  const existing = await chrome.storage.local.get(['clearlinkSettings', 'clearlinkStats']);
  const settings = { ...DEFAULT_SETTINGS, ...(existing.clearlinkSettings || {}) };
  if (!existing.clearlinkSettings) {
    await chrome.storage.local.set({ clearlinkSettings: DEFAULT_SETTINGS });
  }
  if (!existing.clearlinkStats) {
    await chrome.storage.local.set({ clearlinkStats: DEFAULT_STATS });
  }
  await syncAllowlistDynamicRules(settings.allowlistedDomains);

  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: 'clearlink-copy-link',
      title: 'ClearLink: Copy Clean Link',
      contexts: ['link']
    });
    chrome.contextMenus.create({
      id: 'clearlink-copy-page',
      title: 'ClearLink: Copy Clean Page URL',
      contexts: ['page']
    });
  });
});

chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  const settings = await getSettings();
  const targetUrl = info.menuItemId === 'clearlink-copy-link' ? info.linkUrl : info.pageUrl;
  if (!targetUrl || !tab?.id) return;

  const result = cleanUrl(targetUrl, settings);
  if (result.changed) {
    await recordCleaned(
      result.removedParams.length,
      result.originalUrl,
      result.cleanedUrl,
      result.removedParams.map((p) => p.key)
    );
  }

  try {
    await chrome.tabs.sendMessage(tab.id, {
      type: 'CLEARLINK_WRITE_AND_TOAST',
      cleanedUrl: result.cleanedUrl,
      removedCount: result.removedParams.length
    });
  } catch {
    // Restricted pages cannot receive content script messages
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    if (msg.type === 'CLEARLINK_RECORD_CLEAN') {
      await recordCleaned(msg.count, msg.originalUrl, msg.cleanedUrl, msg.removedKeys || []);
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'CLEARLINK_SYNC_ALLOWLIST') {
      await syncAllowlistDynamicRules(msg.allowlistedDomains || []);
      sendResponse({ ok: true });
      return;
    }

    if (msg.type === 'CLEARLINK_SET_ENABLED') {
      const enabled = !!msg.enabled;
      await chrome.declarativeNetRequest.updateEnabledRulesets(
        enabled
          ? { enableRulesetIds: ['tracking_params'] }
          : { disableRulesetIds: ['tracking_params'] }
      );
      if (!enabled) {
        await chrome.action.setBadgeText({ text: 'OFF' });
        await chrome.action.setBadgeBackgroundColor({ color: '#64748b' });
      } else {
        const { clearlinkStats } = await chrome.storage.local.get('clearlinkStats');
        const todayCount = clearlinkStats?.todayStripped || 0;
        await chrome.action.setBadgeText({ text: todayCount > 0 ? String(todayCount) : '' });
        await chrome.action.setBadgeBackgroundColor({ color: '#10b981' });
      }
      sendResponse({ ok: true });
      return;
    }

    sendResponse({ ok: false });
  })();
  return true;
});

