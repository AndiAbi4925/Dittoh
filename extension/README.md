# Dittoh Local Capture — Chrome / Chromium MV3 Extension

Capture the active browser tab or right-click any web image and send it straight into Dittoh's local studios (**Device Mockups**, **Sticker Cutter**, **AI Background Remover**, **SVG Vectorizer**, **Halftone & Riso**, or **Photo -> ASCII**) with zero external servers.

## Install Locally (Load Unpacked)

1. Open `chrome://extensions` (works in Chrome, Arc, Brave, and Edge).
2. Enable **Developer mode** in the top-right corner.
3. Click **Load unpacked** and select this `extension/` folder.
4. Pin **Dittoh Local Capture** to your toolbar.

## Using with Local Development (`localhost:3000`)

Open the extension popup and set **Target host** to `http://localhost:3000` (saved in `chrome.storage.local`).

## Packaging for Distribution

From the Dittoh repo root, run:

```bash
npm run pack:extension
```

This creates `.qa-artifacts/dittoh-chrome-extension.zip` ready for Chrome Web Store upload.

## Privacy Guarantee

- Zero analytics, zero telemetry, zero remote uploads.
- Captured PNG data is transferred locally via same-origin `window.postMessage` directly into your Dittoh tab's browser RAM.
