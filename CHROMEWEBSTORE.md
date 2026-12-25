# Chrome Web Store Listing — ClearLink

> Last Updated: 2026-12-25

## Store Listing

**Extension Name**
ClearLink — Automatic Tracking Parameter Stripper

**Short Description**
Automatically strips utm_*, fbclid, gclid, igsh, si, Amazon ref tags, and 60+ tracking parameters on navigation and copy. 100% offline.

**Detailed Description**
ClearLink removes tracking junk from URLs automatically so you browse and share clean links everywhere.

Key features:
Strips utm_*, fbclid, gclid, msclkid, igsh, YouTube and Spotify si, X/Twitter s and t, LinkedIn trk, Mailchimp mc_eid, and Amazon tracking parameters at the network level using Chrome Manifest V3 declarativeNetRequest
Optional automatic cleaning when copying URLs and right-click Copy Clean Link context menu
Optional Amazon shortener converting long product links to clean /dp/ASIN URLs
Automatically skips OAuth, login, and checkout flows plus per-site Pause allowlist
Popup inspector with live stripped-parameter badges and a Paste & Clean sandbox

Privacy by design:
ClearLink runs 100% locally in your browser with zero analytics, zero external servers, and zero data collection.

Support and open-source code:
https://github.com/DigiRevLabs/clearlink

**Category**
Productivity

**Single Purpose**
Removes tracking query parameters from web URLs locally during navigation and link copying.

**Primary Language**
English

## Graphics & Assets

| Asset | Dimensions | Status | Filename |
|-------|-----------|--------|----------|
| Store Icon [REQUIRED] | 128×128 PNG | ✅ Ready | `icons/icon-128.png` |
| Screenshot 1 [REQUIRED] | 1280×800 | ⬜ Capture before upload | — |

## Permissions Justification

| Permission | Type | Justification |
|------------|------|---------------|
| `declarativeNetRequest` | permissions | Strips known tracking query parameters from main-frame navigations natively inside Chrome without reading page contents. |
| `declarativeNetRequestFeedback` | permissions | Enables inspecting matched rules for debugging and accurate local stats. |
| `storage` | permissions | Stores user preferences (master shield toggle, copy-cleaning toggle, Amazon shortener, site allowlist) and local stripped-parameter counters in `chrome.storage.local`. |
| `tabs` | permissions | Reads the active tab's URL inside the popup to show stripped tracking parameters and provide 1-click Copy Clean URL. |
| `contextMenus` | permissions | Adds right-click "Copy Clean Link" and "Copy Clean Page URL" actions. |
| `clipboardWrite` | permissions | Writes cleaned URLs to the clipboard when requested via popup or context menu. |
| `http://*/*`, `https://*/*` | host_permissions | Required by `declarativeNetRequest` query-parameter redirect rules and the optional copy-event URL cleaner across visited sites. |

## Privacy & Data Use

**Does the extension collect user data?** No

- [x] Data is NOT sold to third parties
- [x] Data is NOT used for purposes unrelated to the extension's core functionality
- [x] Data is NOT used for creditworthiness or lending purposes

## Privacy Policy

**Privacy Policy URL**: `https://digirevlabs.com/privacy`

## Distribution

**Visibility**: Public
**Regions**: All regions
**Pricing**: Free

## Developer Info

**Publisher Name**: DigiRevLabs
**Contact Email**: hello@digirevlabs.com
**Support URL**: https://github.com/DigiRevLabs/clearlink/issues
**Homepage URL**: https://digirevlabs.com/projects/clearlink

## Version History

| Version | Date | Changes | Status |
|---------|------|---------|--------|
| 0.1.0 | 2026-12-25 | Initial release with DNR rules, copy auto-cleaner, Amazon shortener, and popup inspector | Draft |
