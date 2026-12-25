/**
 * ClearLink URL Tracking Parameter Cleaner (Pure ES Module)
 * Battle-tested across Amazon, YouTube, X/Twitter, Instagram, LinkedIn, Substack, Spotify, Mailchimp, and general web.
 */

export const GLOBAL_EXACT_PARAMS = new Set([
  'fbclid', 'gclid', 'gbraid', 'wbraid', 'dclid', 'msclkid', 'twclid', 'ttclid',
  'yclid', 'ymclid', 'mc_cid', 'mc_eid', 'igsh', 'igshid', '_hsenc', '_hsmi',
  'hsctatracking', '__hstc', '__hsfp', '__hssc', 'mkt_tok', 'vero_id', 'vero_conv',
  'oly_anon_id', 'oly_enc_id', 'rb_clickid', 's_cid', 'wickedid', 'icid', 'ncid',
  'sr_share', 'spm', 'scm', 'aff_platform', 'aff_trace_key', 'guccounter',
  'guce_referrer', 'guce_referrer_sig', 'gclsrc', 'gad_source', 'ef_id',
  's_kwcid', 'ml_subscriber', 'ml_subscriber_hash', 'ck_subscriber_id',
  'sc_cid', 'wt_mc', 'wt.mc_id', 'elqtrackid', 'elq', 'elqaid', 'elqat',
  'campaign_id', 'ad_id', 'adset_id', 'fb_action_ids', 'fb_action_types',
  'fb_source', 'fb_ref', 'action_object_map', 'action_type_map', 'action_ref_map',
  'ref_src', 'ref_url', 'share_id', 'utm', 'ns_mchannel', 'ns_source', 'ns_campaign'
]);

export const GLOBAL_PREFIXES = [
  'utm_', 'hsa_', 'mtm_', 'pk_', 'piwik_', 'matomo_', 'pf_rd_', 'pd_rd_', 'at_'
];

const SITE_SPECIFIC_PARAMS = [
  { domains: ['youtube.com', 'youtu.be', 'music.youtube.com'], params: new Set(['si', 'pp', 'feature', 'kw']) },
  { domains: ['open.spotify.com', 'spotify.com'], params: new Set(['si', 'pt', 'nd', 'dlsi']) },
  { domains: ['x.com', 'twitter.com'], params: new Set(['s', 't', 'mx', 'cn', 'ref_src', 'ref_url']) },
  { domains: ['instagram.com'], params: new Set(['igsh', 'igshid', 'img_index']) },
  { domains: ['linkedin.com'], params: new Set(['trk', 'trkinfo', 'lipi', 'licu', 'rcm', 'trackingid', 'midtoken', 'midsig', 'otptoken']) },
  { domains: ['tiktok.com'], params: new Set(['is_from_webapp', 'sender_device', 'sender_web_id', '_r', '_t']) },
  { domains: ['reddit.com', 'old.reddit.com'], params: new Set(['rdt', 'share_id', 'utm_name', 'context']) },
  { domains: ['substack.com'], params: new Set(['r', 'triedredirect', 'publication_id', 'post_id', 'isFreemail']) },
  { domains: ['ebay.com', 'ebay.ca', 'ebay.co.uk'], params: new Set(['_trkparms', '_trksid', 'mkcid', 'mkrid', 'campid', 'toolid', 'customid']) },
  { domains: ['aliexpress.com'], params: new Set(['algo_pvid', 'algo_exp_id', 'btsid', 'ws_ab_test', 'spm', 'scm', 'pdp_npi']) },
  {
    domains: ['amazon.com', 'amazon.ca', 'amazon.co.uk', 'amazon.de', 'amazon.fr', 'amazon.in', 'amazon.co.jp', 'amazon.com.au'],
    params: new Set([
      'qid', 'sr', 'sprefix', 'crid', 'dib', 'dib_tag', 'keywords', 'ref', 'ref_',
      'tag', 'linkcode', 'linkid', 'ascsubtag', 'psc', 'th', 'content-id',
      'dchild', 'encoding', '_encoding', 'smid', 'sp_csd', 'ie', 'psc'
    ])
  }
];

const SENSITIVE_DOMAINS = [
  'accounts.google.com',
  'login.microsoftonline.com',
  'appleid.apple.com',
  'checkout.stripe.com',
  'paypal.com',
  'auth0.com',
  'okta.com'
];

const SENSITIVE_PATH_PATTERN = /(\/oauth|\/authorize|\/auth\/callback|\/sso|\/signin|\/login|\/checkout|\/payment|\/reset-password)/i;

function domainMatches(hostname, targetDomain) {
  const h = hostname.toLowerCase();
  const t = targetDomain.toLowerCase();
  return h === t || h.endsWith(`.${t}`);
}

export function isAmazonDomain(hostname) {
  return /(^|\.)amazon\.(com|ca|co\.uk|de|fr|in|co\.jp|com\.au|es|it|nl|se)$/i.test(hostname);
}

export function extractAmazonASIN(pathname) {
  const match = pathname.match(/\/(?:dp|gp\/product|gp\/aw\/d|exec\/obidos\/ASIN)\/([A-Z0-9]{10})(?:[/?]|$)/i);
  return match ? match[1].toUpperCase() : null;
}

export function cleanUrl(rawInput, options = {}) {
  const opts = {
    shortenAmazon: true,
    allowlistedDomains: [],
    extraParams: [],
    ...options
  };

  const trimmed = String(rawInput || '').trim();
  if (!trimmed) {
    return { valid: false, changed: false, originalUrl: trimmed, cleanedUrl: trimmed, removedParams: [], skippedReason: 'empty' };
  }

  let parsed;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { valid: false, changed: false, originalUrl: trimmed, cleanedUrl: trimmed, removedParams: [], skippedReason: 'invalid' };
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    return { valid: true, changed: false, originalUrl: trimmed, cleanedUrl: trimmed, removedParams: [], skippedReason: 'non-http' };
  }

  const host = parsed.hostname.toLowerCase();

  // Respect user allowlist
  if ((opts.allowlistedDomains || []).some((d) => d && domainMatches(host, d.trim()))) {
    return { valid: true, changed: false, originalUrl: trimmed, cleanedUrl: trimmed, removedParams: [], skippedReason: 'allowlisted' };
  }

  // Never touch OAuth / SSO / payment checkout links
  if (SENSITIVE_DOMAINS.some((d) => domainMatches(host, d)) || SENSITIVE_PATH_PATTERN.test(parsed.pathname)) {
    return { valid: true, changed: false, originalUrl: trimmed, cleanedUrl: trimmed, removedParams: [], skippedReason: 'sensitive-auth-or-checkout' };
  }

  const extraSet = new Set((opts.extraParams || []).map((p) => String(p).trim().toLowerCase()).filter(Boolean));
  const siteParams = new Set();
  for (const rule of SITE_SPECIFIC_PARAMS) {
    if (rule.domains.some((d) => domainMatches(host, d))) {
      for (const p of rule.params) siteParams.add(p.toLowerCase());
    }
  }

  const removedParams = [];
  const keptEntries = [];

  for (const [key, value] of parsed.searchParams.entries()) {
    const lower = key.toLowerCase();
    const isGlobal = GLOBAL_EXACT_PARAMS.has(lower) || GLOBAL_PREFIXES.some((pre) => lower.startsWith(pre));
    const isSite = siteParams.has(lower);
    const isCustom = extraSet.has(lower);

    if (isGlobal || isSite || isCustom) {
      removedParams.push({ key, value });
    } else {
      keptEntries.push([key, value]);
    }
  }

  // Rebuild search params cleanly
  const nextUrl = new URL(parsed.origin + parsed.pathname + parsed.hash);
  for (const [k, v] of keptEntries) {
    nextUrl.searchParams.append(k, v);
  }

  // Amazon path canonicalization: strip /ref=... and optionally shorten to /dp/ASIN
  if (isAmazonDomain(host)) {
    const asin = extractAmazonASIN(nextUrl.pathname);
    if (opts.shortenAmazon && asin) {
      const targetPath = `/dp/${asin}`;
      if (nextUrl.pathname !== targetPath) {
        removedParams.push({ key: 'amazon_path_ref', value: nextUrl.pathname });
        nextUrl.pathname = targetPath;
      }
    } else if (/\/ref=[^/]+/i.test(nextUrl.pathname)) {
      removedParams.push({ key: 'path_ref', value: 'ref=...' });
      nextUrl.pathname = nextUrl.pathname.replace(/\/ref=[^/]+.*$/i, '');
    }
  }

  const cleanedUrl = nextUrl.toString();
  return {
    valid: true,
    changed: cleanedUrl !== parsed.toString() && removedParams.length > 0,
    originalUrl: parsed.toString(),
    cleanedUrl,
    removedParams,
    skippedReason: null
  };
}
