(() => {
  if (window.__clearlinkContentInstalled) return;
  window.__clearlinkContentInstalled = true;

  const GLOBAL_EXACT = new Set([
    'fbclid', 'gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'twclid', 'ttclid',
    'yclid', 'ymclid', 'mc_cid', 'mc_eid', 'igsh', 'igshid', '_hsenc', '_hsmi',
    'hsctatracking', '__hstc', '__hsfp', '__hssc', 'mkt_tok', 'vero_id', 'vero_conv',
    'oly_anon_id', 'oly_enc_id', 'rb_clickid', 's_cid', 'wickedid', 'icid', 'ncid',
    'sr_share', 'spm', 'scm', 'aff_platform', 'aff_trace_key', 'ref_src', 'ref_url', 'share_id'
  ]);
  const GLOBAL_PREFIXES = ['utm_', 'hsa_', 'mtm_', 'pk_', 'piwik_', 'matomo_', 'pf_rd_', 'pd_rd_'];
  const SITE_RULES = [
    { domains: ['youtube.com', 'youtu.be'], params: new Set(['si', 'pp', 'feature', 'kw']) },
    { domains: ['open.spotify.com', 'spotify.com'], params: new Set(['si', 'pt', 'nd', 'dlsi']) },
    { domains: ['x.com', 'twitter.com'], params: new Set(['s', 't', 'mx', 'ref_src', 'ref_url']) },
    { domains: ['instagram.com'], params: new Set(['igsh', 'igshid']) },
    { domains: ['linkedin.com'], params: new Set(['trk', 'trkinfo', 'lipi', 'licu', 'rcm', 'trackingid']) },
    { domains: ['amazon.com', 'amazon.ca', 'amazon.co.uk', 'amazon.de', 'amazon.fr', 'amazon.in', 'amazon.co.jp', 'amazon.com.au'], params: new Set(['qid', 'sr', 'sprefix', 'crid', 'dib', 'dib_tag', 'keywords', 'ref', 'ref_', 'tag', 'linkcode', 'linkid', 'psc', 'th']) }
  ];
  const SENSITIVE_PATH = /(\/oauth|\/authorize|\/auth\/callback|\/sso|\/signin|\/login|\/checkout|\/payment)/i;

  let cachedSettings = { enabled: true, cleanOnCopy: true, shortenAmazon: true, allowlistedDomains: [], extraParams: [] };

  chrome.storage.local.get('clearlinkSettings').then(({ clearlinkSettings }) => {
    if (clearlinkSettings) cachedSettings = { ...cachedSettings, ...clearlinkSettings };
  });

  chrome.storage.onChanged.addListener((changes, area) => {
    if (area === 'local' && changes.clearlinkSettings?.newValue) {
      cachedSettings = { ...cachedSettings, ...changes.clearlinkSettings.newValue };
    }
  });

  function domainMatch(host, target) {
    return host === target || host.endsWith(`.${target}`);
  }

  function cleanSingleUrl(raw, settings) {
    const trimmed = String(raw || '').trim();
    if (!/^https?:\/\/\S+$/i.test(trimmed)) return null;
    let url;
    try { url = new URL(trimmed); } catch { return null; }
    const host = url.hostname.toLowerCase();
    if ((settings.allowlistedDomains || []).some((d) => d && domainMatch(host, d.toLowerCase()))) return null;
    if (SENSITIVE_PATH.test(url.pathname)) return null;

    const siteParams = new Set();
    for (const r of SITE_RULES) {
      if (r.domains.some((d) => domainMatch(host, d))) {
        for (const p of r.params) siteParams.add(p);
      }
    }
    const extraSet = new Set((settings.extraParams || []).map((p) => String(p).toLowerCase()));

    const removed = [];
    const kept = [];
    for (const [k, v] of url.searchParams.entries()) {
      const l = k.toLowerCase();
      if (GLOBAL_EXACT.has(l) || GLOBAL_PREFIXES.some((pre) => l.startsWith(pre)) || siteParams.has(l) || extraSet.has(l)) {
        removed.push(k);
      } else {
        kept.push([k, v]);
      }
    }

    const next = new URL(url.origin + url.pathname + url.hash);
    for (const [k, v] of kept) next.searchParams.append(k, v);

    if (/(^|\.)amazon\.(com|ca|co\.uk|de|fr|in|co\.jp|com\.au)$/i.test(host)) {
      const asin = next.pathname.match(/\/(?:dp|gp\/product)\/([A-Z0-9]{10})(?:[/?]|$)/i);
      if (settings.shortenAmazon && asin && next.pathname !== `/dp/${asin[1].toUpperCase()}`) {
        removed.push('amazon_ref');
        next.pathname = `/dp/${asin[1].toUpperCase()}`;
      }
    }

    const cleanedUrl = next.toString();
    if (!removed.length || cleanedUrl === url.toString()) return null;
    return { originalUrl: url.toString(), cleanedUrl, removedKeys: removed };
  }

  function showToast(text) {
    const old = document.getElementById('__clearlink_toast');
    if (old) old.remove();
    const host = document.createElement('div');
    host.id = '__clearlink_toast';
    host.style.cssText = 'position:fixed;bottom:22px;right:22px;z-index:2147483647;pointer-events:none;';
    const shadow = host.attachShadow({ mode: 'open' });
    const pill = document.createElement('div');
    pill.textContent = text;
    pill.style.cssText = 'background:#0b0e14;color:#f2f5fa;border:1px solid rgba(16,185,129,0.55);padding:9px 15px;border-radius:999px;font:600 12px/1.3 ui-monospace,SFMono-Regular,Menlo,monospace;box-shadow:0 12px 28px rgba(0,0,0,0.5);';
    shadow.appendChild(pill);
    document.documentElement.appendChild(host);
    setTimeout(() => host.remove(), 2000);
  }

  // Automatically clean copied URLs if enabled
  document.addEventListener('copy', (event) => {
    if (!cachedSettings.enabled || !cachedSettings.cleanOnCopy) return;
    const selection = window.getSelection()?.toString()?.trim();
    if (!selection) return;
    const res = cleanSingleUrl(selection, cachedSettings);
    if (!res) return;
    if (event.clipboardData) {
      event.preventDefault();
      event.clipboardData.setData('text/plain', res.cleanedUrl);
      showToast(`ClearLink stripped ${res.removedKeys.length} tracker${res.removedKeys.length === 1 ? '' : 's'}`);
      chrome.runtime.sendMessage({
        type: 'CLEARLINK_RECORD_CLEAN',
        count: res.removedKeys.length,
        originalUrl: res.originalUrl,
        cleanedUrl: res.cleanedUrl,
        removedKeys: res.removedKeys
      }).catch(() => {});
    }
  });

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (msg.type === 'CLEARLINK_WRITE_AND_TOAST') {
      navigator.clipboard.writeText(msg.cleanedUrl).then(() => {
        showToast(
          msg.removedCount > 0
            ? `Copied clean link (${msg.removedCount} tracker${msg.removedCount === 1 ? '' : 's'} removed)`
            : 'Copied clean link (already clean!)'
        );
        sendResponse({ ok: true });
      }).catch(() => sendResponse({ ok: false }));
      return true;
    }
    return false;
  });
})();
