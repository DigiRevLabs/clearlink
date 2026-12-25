# ClearLink — by [DigiRevLabs](https://digirevlabs.com)

> **Part of the [DigiRevLabs](https://digirevlabs.com) Open-Source Suite** — Explore more native apps, browser tools, and retro games at **[digirevlabs.com](https://digirevlabs.com)**.

Automatically strip ugly 300-character tracking URLs (`utm_*`, `fbclid`, `gclid`, `igsh`, `si`, `mc_eid`, Amazon `ref`/`pd_rd_*`/`qid`, X `s`/`t`, LinkedIn `trk`) on navigation and copy. 100% offline Manifest V3 Chrome extension.

## Features
- **Zero-Latency Network Stripping:** Native Chrome Manifest V3 `declarativeNetRequest` rules remove 60+ tracking parameters before pages even load
- **Auto-Clean on Copy & Right-Click:** Automatically strips trackers when copying links (`Cmd/Ctrl+C`) and adds **"Copy Clean Link"** to right-click menus
- **Smart Amazon Shortener:** Turns bloated Amazon product URLs into crisp `https://www.amazon.com/dp/<ASIN>` links
- **OAuth & Checkout Safe:** Automatically skips SSO, login, and payment checkout URLs so it never breaks logins
- **Popup Inspector & Sandbox:** See stripped parameters highlighted in real time, copy clean URLs in 1 click, or paste any dirty URL to clean it

## Install & Test
```bash
node --test tests/clearlink.test.mjs
swift scripts/generate-icons.swift icons
bash scripts/pack.sh 0.1.0
```
Then open `chrome://extensions` → **Developer mode** → **Load unpacked** → select `clearlink`.

## License
MIT License — Copyright (c) 2026 [DigiRevLabs](https://digirevlabs.com).
