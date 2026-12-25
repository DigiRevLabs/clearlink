import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { cleanUrl } from '../shared/cleaner.js';

test('strips utm, fbclid, gclid, and preserves functional query params and hash', () => {
  const dirty = 'https://example.com/search?q=swift+6&page=2&utm_source=newsletter&utm_medium=email&fbclid=IwAR123&gclid=abc#results';
  const res = cleanUrl(dirty);
  assert.equal(res.valid, true);
  assert.equal(res.changed, true);
  assert.equal(res.cleanedUrl, 'https://example.com/search?q=swift+6&page=2#results');
  assert.equal(res.removedParams.length, 4);
});

test('canonicalizes Amazon product links to /dp/ASIN and strips tracking junk', () => {
  const amazon = 'https://www.amazon.com/Apple-MacBook-Pro-14-inch/dp/B0D1XD1ZV3/ref=sr_1_1?crid=123&dib=xyz&keywords=macbook&qid=1700000&sprefix=mac&sr=8-1&tag=aff-20';
  const res = cleanUrl(amazon, { shortenAmazon: true });
  assert.equal(res.changed, true);
  assert.equal(res.cleanedUrl, 'https://www.amazon.com/dp/B0D1XD1ZV3');

  const keepSlug = cleanUrl(amazon, { shortenAmazon: false });
  assert.equal(keepSlug.changed, true);
  assert.equal(keepSlug.cleanedUrl, 'https://www.amazon.com/Apple-MacBook-Pro-14-inch/dp/B0D1XD1ZV3');
});

test('cleans YouTube, X/Twitter, Instagram, Spotify, and LinkedIn while keeping media timestamps', () => {
  const yt = cleanUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s&si=SecretShare123&pp=ygU');
  assert.equal(yt.cleanedUrl, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=42s');

  const xPost = cleanUrl('https://x.com/digirevlabs/status/1234567890?s=20&t=AbCdEfGh&ref_src=twsrc');
  assert.equal(xPost.cleanedUrl, 'https://x.com/digirevlabs/status/1234567890');

  const ig = cleanUrl('https://www.instagram.com/p/C1234567/?igsh=MzRlODBiNWFlZA==&utm_source=ig_web');
  assert.equal(ig.cleanedUrl, 'https://www.instagram.com/p/C1234567/');

  const spotify = cleanUrl('https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT?si=abcdef123456');
  assert.equal(spotify.cleanedUrl, 'https://open.spotify.com/track/4cOdK2wGLETKBW3PvgPWqT');

  const li = cleanUrl('https://www.linkedin.com/in/digirevlabs/?trk=public_profile&lipi=urn%3Ali');
  assert.equal(li.cleanedUrl, 'https://www.linkedin.com/in/digirevlabs/');
});

test('never modifies OAuth, checkout, allowlisted domains, or malformed URLs', () => {
  const oauth = cleanUrl('https://accounts.google.com/o/oauth2/auth?client_id=123&utm_source=keep');
  assert.equal(oauth.changed, false);
  assert.equal(oauth.skippedReason, 'sensitive-auth-or-checkout');

  const checkout = cleanUrl('https://shop.example.com/checkout?session=1&utm_campaign=cart');
  assert.equal(checkout.changed, false);

  const allow = cleanUrl('https://news.example.com/post?utm_source=abc', { allowlistedDomains: ['example.com'] });
  assert.equal(allow.changed, false);
  assert.equal(allow.skippedReason, 'allowlisted');

  const bad = cleanUrl('not a url');
  assert.equal(bad.valid, false);
  assert.equal(bad.changed, false);
});

test('validates declarativeNetRequest rules JSON structure', () => {
  const rulesPath = path.resolve(process.cwd(), 'rules/tracking-rules.json');
  const rules = JSON.parse(fs.readFileSync(rulesPath, 'utf8'));
  assert.ok(Array.isArray(rules) && rules.length >= 5);
  const ids = new Set(rules.map((r) => r.id));
  assert.equal(ids.size, rules.length);
  for (const r of rules) {
    assert.equal(r.action.type, 'redirect');
    assert.ok(Array.isArray(r.action.redirect.transform.queryTransform.removeParams));
  }
});
