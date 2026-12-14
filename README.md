# Dittoh

**A local-first creative instrument in your browser.** Edit video, PDFs, stickers, isometric technical plates, motion charts, vector SVGs, podcast audiograms, and Markdown docs completely on-device with zero uploads and offline PWA support.

Live app: [https://dittoh.vercel.app](https://dittoh.vercel.app)

---

## Core Design & Engineering Principles

- **100% Client-Side Local Engines (0 KB Uploaded)**: On-device Whisper captions, U-2-Net ONNX background removal, LibRAW camera decoding, FFmpeg WASM video/audio trimming, PDF.js / `@cantoo/pdf-lib` PDF editing & OCR, pure TypeScript isometric SVG drafting, and 4K Canvas exports run strictly inside browser RAM. (Only the explicitly badged **Media Fetch** studio uses a same-origin network proxy.)
- **OP-1 Hardware x Warm Editorial Design System**: Unified 36-degree warm-paper & espresso-ink palette, 4 OP-1 rotary encoder channels (Orange / Blue / Green / Ochre), Anatomy-style 4-corner `StudioPlateFrame` drafting plates, 60fps+ sub-stepped spring physics (`tactile-loop.ts`), and all 17 UI Craft Values enforced by automated unit tests (`tests/craft-values.test.ts`).
- **Offline-First PWA**: Installable standalone Web App with Service Worker route/WASM caching (`public/sw.js`) and a built-in **Local Device Storage Manager** (`/guide#offline-storage`).
- **Zero-Backend Workflows**: Shareable `#recipe=` URL hashes and `.dittoh.json` recipe files, instant 1-click cross-studio **Send to Studio ->** pipelines, multi-file **Batch ZIP** exports, printable **A4 / US Letter Editorial Spec Sheet PDFs**, and a companion **Chrome MV3 Extension** (`extension/`).

---

## Studio Roster (4 OP-1 Channels)

| Channel | Studios |
| :--- | :--- |
| **CH 01 · Photo & ASCII** | Sticker & Stamp Cutter Lab, AI Background Remover (U-2-Net), Image-to-SVG Vectorizer, Halftone & Risograph Lab, Image Compressor, EXIF Scrubber, Photo -> ASCII, Video -> ASCII, Text Banner |
| **CH 02 · PDF & Docs** | PDF Suite Hub, Local PDF OCR & Searchable Text, File -> Markdown (13 formats), Images -> PDF, PDF -> Images, Merge & Split, Compress PDF, Sign PDF, Annotate & Stamp, Lock & Unlock |
| **CH 03 · Design & Print** | Isometric Diagram & Exploded Plate Lab, Motion Chart & Data Card Lab, Colour Atlas (OKLCH & WCAG), Device / CamLab / FolderLab Mockups, QR & Brand Asset Suite, Print Zine & Booklet Imposer |
| **CH 04 · Video, Audio & Social** | Whisper Auto Video Captions, Podcast Audiogram & Waveform Maker, Social Mockups & iOS Widgets, Animated Chat Story Studio, Video Compress, Trim & GIF, Audio & LUFS Studio, Media Fetch *(Network Assist)* |

Plus **28+ zero-upload starter recipes** on `/templates` and **3 interactive Anatomy mechanical plates** on `/guide`.

---

## Local Setup

```bash
npm install
cp env.example .env.local
npm run db:generate
npm run dev
```

Open `http://localhost:3000`. All local creative studios work without setting database credentials (the app boots cleanly in client-only mode unless `/admin` Neon + GitHub OAuth variables are supplied).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start Next.js development server |
| `npm run build` | Generate Prisma client and build production bundle |
| `npm run typecheck` | Run strict TypeScript check (`tsc --noEmit`) |
| `npm run lint` | Run ESLint across the repository |
| `npm test` | Run Vitest unit & integration test suite |
| `npm run test:e2e` | Run real headless Chrome CDP E2E smoke journeys |
| `npm run qa:capture` | Audit desktop (`1440px`) + mobile (`390px`) routes for overflow, errors & broken images |
| `npm run qa:showcase` | Generate 2x Retina showcase screenshots into `portfolio-assets/v4-showcase/` |
| `npm run audit:storage` | Audit `public/` and `.next/static/` bundle & deployment storage footprint |
| `npm run pack:extension` | Package the MV3 Chrome Extension (`extension/`) into a distributable `.zip` |

---

## Chrome / Chromium Extension (`extension/`)

Capture any visible browser tab or right-click any web image and send it straight into Dittoh's Device Mockups, Sticker Lab, Halftone & Riso, AI Cutout, or SVG Vectorizer locally. See [`extension/README.md`](./extension/README.md) for 30-second unpacked setup instructions.
