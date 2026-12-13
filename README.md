<div align="center">

<img src="icon.svg" width="88" alt="QRPocket icon">

# QRPocket

**An Apple-Wallet-style deck of QR cards — Wi-Fi, contact, Telegram, emergency ICE — generated and PIN-locked 100% on your phone.**

[![Try it live on your phone](https://img.shields.io/badge/▶_Try_live_on_your_phone-a78bfa?style=for-the-badge&labelColor=000)](https://iliyaghobady403-ops.github.io/qrpocket/)

[![CI](https://github.com/iliyaghobady403-ops/qrpocket/actions/workflows/ci.yml/badge.svg)](https://github.com/iliyaghobady403-ops/qrpocket/actions/workflows/ci.yml)
![PWA](https://img.shields.io/badge/PWA-installable-a78bfa?labelColor=18181b)
![Offline](https://img.shields.io/badge/offline-100%25-34d399?labelColor=18181b)
![Dependencies](https://img.shields.io/badge/dependencies-0-a1a1aa?labelColor=18181b)
[![License: MIT](https://img.shields.io/badge/license-MIT-fafafa?labelColor=18181b)](LICENSE)
[![Made by @qyyur](https://img.shields.io/badge/made_by-@qyyur-229ED9?logo=telegram&labelColor=18181b)](https://t.me/qyyur)

<img src="docs/screenshots/mobile-hero.png" width="260" alt="QRPocket — Wallet deck"> <img src="docs/screenshots/mobile-fullscreen.png" width="260" alt="QRPocket — Full-screen scan mode"> <img src="docs/screenshots/mobile-create.png" width="260" alt="QRPocket — Create a card with live preview">

<sub>Real screenshots, iPhone-size viewport (390×844 @2x), captured by the headless smoke test.</sub>

</div>

---

## What is QRPocket?

QRPocket is a **free, open-source, mobile-first Progressive Web App** — free offline QR wallet PWA: Wi-Fi auto-join, vCard, Telegram/Instagram/WhatsApp & emergency ICE cards, AES-256 PIN lock. Open the link on your phone, it runs instantly, and you can add it to your Home Screen to use it like a native app, **even with no internet**. No App Store, no account, no ads, no tracking.

👉 **Live app:** https://iliyaghobady403-ops.github.io/qrpocket/

## Features

- **Swipeable card deck** with big, scannable QR codes — tap for a **full-screen white QR** with screen wake-lock and swipe to the next card.
- **12 card types**: Wi-Fi auto-join (WPA/WEP/open/hidden), vCard 3.0 contact, Telegram, Instagram, X, WhatsApp, link, email, call, **Emergency ICE** (blood type, allergies, ICE contact), crypto address, free text.
- **Own ISO/IEC 18004 QR encoder** — versions 1–40, ECC L/M/Q/H with automatic ECC boost and mask selection, UTF-8 (Persian/emoji) — verified against the ISO Reed-Solomon worked example.
- **PIN-locked private cards** — PBKDF2-SHA256 (210k) + AES-256-GCM via WebCrypto, auto-lock 60 s after you leave the app.
- **Encrypted backup** — export/import every card as one password-protected JSON file; move to a new phone with no account.
- **Share / download** — PNG, SVG or payload text via the native share sheet.
- **Live preview** while you type, 8 gradient themes, zero network after first load.

## 📲 Add to Home Screen (2 steps)

| iPhone / iPad (Safari) | Android (Chrome) |
|---|---|
| 1. Open **https://iliyaghobady403-ops.github.io/qrpocket/** · 2. Tap **Share ↑ → Add to Home Screen** | 1. Open **https://iliyaghobady403-ops.github.io/qrpocket/** · 2. Tap **⋮ → Install app** |

After the first visit everything is cached by the service worker, so it opens in airplane mode.

## QRPocket vs typical App Store apps

| | **QRPocket** | Typical paid / ad-supported apps |
|---|---|---|
| Price | **Free, MIT** | Free with ads or $3–$8/mo |
| QR made on device | **✅ own encoder** | Often server-generated "dynamic" QR |
| Dynamic-QR expiry trap | **Never — static codes** | Codes stop working when you stop paying |
| Tracks scans / you | **No** | Often |
| PIN-encrypted cards | **✅ AES-256-GCM** | Rare |
| Emergency ICE card | **✅** | Rare |
| Install | **Browser → Home Screen** | App Store account |

## How it works

`src/qr.js` is a compact, dependency-free QR encoder (Reed-Solomon over GF(256), block interleaving, zig-zag placement, 8-mask penalty scoring, BCH format/version bits). `src/payloads.js` builds standard Wi-Fi/vCard/deep-link payloads, and `src/vault.js` wraps WebCrypto PBKDF2 + AES-GCM.

Everything is plain ES modules — no framework, no build step, no runtime dependencies. `index.html` + `app.js` + `src/*.js` + `sw.js` (offline cache) + `manifest.json`.

## Run locally

```bash
git clone https://github.com/iliyaghobady403-ops/qrpocket.git
cd qrpocket
npm test                       # unit tests (node --test, zero deps)
python3 -m http.server 8080    # open http://localhost:8080
# optional: headless mobile smoke test + screenshots
npm i -D playwright-core && npx playwright install chromium
BASE=http://localhost:8080/ npm run smoke
```

**Tests:** 15 `node --test` unit tests (ISO 18004 Reed-Solomon vector, capacity tables, format-bit BCH validity across versions, mask penalty, UTF-8, payload escaping, vCard, ICE, AES-GCM vault round-trip & wrong-PIN rejection) + a headless Chromium 390×844 smoke test. The rendered QR was also decoded from the screenshot with OpenCV during development.

## FAQ

<details><summary><b>Will my QR codes ever stop working?</b></summary>

No. QRPocket makes static QR codes — the data is inside the code itself, not behind a redirect server, so they work forever with any camera.

</details>
<details><summary><b>How do Wi-Fi QR codes work?</b></summary>

They use the standard `WIFI:T:WPA;S:<ssid>;P:<password>;;` payload. iPhone and Android cameras show “Join network” when scanned. Special characters are escaped correctly.

</details>
<details><summary><b>How secure is the PIN lock?</b></summary>

Private cards are encrypted with AES-256-GCM using a key derived from your PIN by PBKDF2-SHA256 with 210,000 iterations and a random salt. Only ciphertext is stored in localStorage. Use a passphrase for stronger protection.

</details>
<details><summary><b>Where is my data stored?</b></summary>

Only in your browser's localStorage on this device. Use the encrypted backup to move it.

</details>
<details><summary><b>Can I print the codes?</b></summary>

Yes — download PNG (high-res) or SVG (infinitely sharp) from the ••• menu.

</details>

## Privacy

QRPocket has **no backend**. It makes no network requests after the first load, uses no analytics and stores data only in your browser on your device.

## Contributing

Issues and PRs are welcome. Please keep it dependency-free, offline-first and mobile-first, and run `npm test` before opening a PR.

## License & credits

MIT © 2026 — **Created by [@qyyur](https://t.me/qyyur)** (Telegram). If QRPocket helped you, a ⭐ on GitHub helps others find it.
