# Dittoh Launch Kit

Direct, concrete launch copy following `petergyang/no-ai-slop` principles (zero hype buzzwords, zero em-dashes, concrete numbers and mechanisms).

---

## 1. Pre-Launch Checklist

1. **Promote Latest Production Build on Vercel**:
   - Confirm commit `main` is promoted to `https://dittoh.vercel.app` in Vercel Dashboard (`Deployments` -> latest `Ready` build -> **Promote to Production**, and verify `Auto-assign Custom Production Domains` is enabled under `Settings -> Environments`).
2. **Verify Live OpenGraph Card**:
   - Check `https://dittoh.vercel.app/opengraph-image` returns a crisp `1200x630` warm-paper OP-1 preview PNG.
3. **Run Final Local Verification**:
   - `npm run typecheck && npm test && npm run build && npm run test:e2e`
4. **Showcase Assets Ready in `portfolio-assets/v4-showcase/`**:
   - `01-home-hero-light-desktop.png` (Hero + live OP-1 isometric deck, Light)
   - `02-home-hero-dark-desktop.png` (Hero + matte espresso field theme, Dark)
   - `03-home-manifesto-exploded.png` (4-layer explodable local engine chassis)
   - `04-guide-anatomy-plates.png` (Air-gapped workbench interactive SVG plate)
   - `05-isometric-lab-studio.png` (Isometric Diagram Lab + Spec Sheet PDF + Recipes)
   - `06-templates-gallery.png` (Zero-upload starter recipe gallery)
   - `07-motion-charts-studio.png` (Motion Chart & Data Card Lab)
   - `08-home-mobile-390.png` (390px mobile responsive hero & telemetry strip)
   - `09-svg-vectorizer-studio.png` (Image-to-SVG Vectorizer & Path Tracer)
   - `10-audiogram-lab-studio.png` (Podcast Audiogram & Waveform Maker)
   - `11-pdf-ocr-studio.png` (Local PDF OCR & Searchable Text Layer)

---

## 2. Product Hunt Copy

- **Name**: Dittoh
- **Tagline (58 chars)**: 33 local creative studios in your browser. 0 KB uploaded.
- **Short Description**:
  > Edit video captions with on-device Whisper, remove backgrounds with U-2-Net, trace photos to Vector SVG, build exploded isometric diagrams, animate motion charts, impose printable zines, and convert 13 document formats to Markdown. Runs locally in browser RAM, exports HD / 2K / 4K / SVG / A4 Spec PDFs, and works offline on a plane.
- **First Maker Comment**:
  > Hey Product Hunt! I built Dittoh because simple daily creative tasks (cutting a sticker, captioning a 30-second clip, merging a PDF, grabbing an isometric architecture plate, or converting a DOCX to Markdown) shouldn't require five separate subscriptions or uploading private files to random servers.
  >
  > Everything runs locally using WebAssembly, ONNX Runtime Web, WebAudio, and Canvas:
  > - **0 KB uploaded** for all local studios (turn on Airplane Mode after install to test it yourself)
  > - **4K PNG, Vector SVG, WebM, and A4/Letter Editorial Spec Sheet PDF** exports unlocked for free
  > - **Instant 1-click studio chaining** (pipe an AI cutout straight into Sticker Lab, then into a Device Mockup without downloading in between)
  > - **Zero-backend `#recipe=` links & `.dittoh.json` files** to save and share setups
  > - **Open-source Chrome MV3 extension** (`extension/`) to send any tab screenshot or web image straight into a studio
  >
  > Try opening `/guide` to flip the physical Air-Gap switch on the interactive isometric workbench, or jump straight into `/templates` to launch any studio preloaded. Would love your feedback on which local studio to push further next!

---

## 3. X (Twitter) Launch Thread

**Post 1 (Attach `01-home-hero-light-desktop.png` + `05-isometric-lab-studio.png`)**:
> I built Dittoh: 33 creative studios that run 100% locally in your browser with 0 KB uploaded.
>
> - Auto video captions (local Whisper ONNX)
> - AI background cutout (U-2-Net)
> - Isometric Diagram & Exploded Plate Lab
> - Motion Charts, Stickers, Vector SVG Tracer, Podcast Audiograms, PDF OCR & 13-format File -> Markdown
>
> Free HD/2K/4K/SVG/PDF exports. Works offline as a PWA: https://dittoh.vercel.app

**Post 2 (Attach `03-home-manifesto-exploded.png` + `04-guide-anatomy-plates.png`)**:
> Inspired by Teenage Engineering's OP-1 hardware and technical drafting plates:
>
> Every studio has weighted rotary encoder dials, a 4-corner live telemetry plate, and 1-click A4/US Letter Editorial Spec Sheet PDF export.
>
> Open `/guide` to flip the Air-Gap switch and inspect how local browser storage + WASM runtimes work on your machine.

**Post 3 (Attach `07-motion-charts-studio.png` + `02-home-hero-dark-desktop.png`)**:
> Zero-backend workflows built in:
>
> 1. Click "Send to Studio ->" to pipe any canvas straight into Sticker Lab, Mockups, Halftone, or PDF without downloading first.
> 2. Click "Recipe / Share" to encode your chart, chat story, or isometric scene into a `#recipe=` URL or `.dittoh.json` file.
> 3. Load the included Chrome extension to capture any tab straight into a Device Mockup in one click.

---

## 4. LinkedIn Post

> Tired of paying $29/mo or uploading client drafts to random web servers just to resize, caption, trace, or convert files?
>
> I shipped **Dittoh**, a local-first creative workspace with 33 browser-native studios (Whisper video captions, U-2-Net background removal, PDF OCR & signing, 13-format File-to-Markdown, Isometric Exploded Diagrams, Image-to-SVG Vectorizer, Podcast Audiograms, Motion Charts, and Print Zine Imposition).
>
> Highlights from the engineering side:
> - **Zero uploads**: every engine runs in browser memory via WebAssembly, ONNX Runtime Web, Canvas, and WebAudio, backed by a Service Worker cache for offline plane use.
> - **Zero paywalls**: 4K PNG, editable Vector SVG, animated WebM, and printable A4/Letter editorial spec sheets all render on-device.
> - **Automated craft & QA**: 221 Vitest unit tests plus a zero-dependency headless Chrome DevTools Protocol E2E suite verifying 0 horizontal overflow on 390px mobile and live studio pipelines on every commit.
>
> Try it directly in your browser (no signup required): https://dittoh.vercel.app
