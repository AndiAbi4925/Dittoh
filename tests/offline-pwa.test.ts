import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "@/app/manifest";
import {
  OFFLINE_CORE_ASSETS,
  OFFLINE_SHELL_CACHE,
  OFFLINE_SHELL_ROUTES,
  OFFLINE_WASM_CACHE,
  OFFLINE_WASM_PACK_ASSETS,
  isCacheablePublicPath,
} from "@/lib/pwa/offline-config";

const PROJECT_ROOT = process.cwd();
const PUBLIC_DIR = path.join(PROJECT_ROOT, "public");

describe("Offline PWA configuration", () => {
  it("exposes a valid standalone Web App Manifest with PNG and SVG icons", () => {
    const data = manifest();
    expect(data.short_name).toBe("Dittoh");
    expect(data.display).toBe("standalone");
    expect(data.start_url).toBe("/");
    expect(data.scope).toBe("/");

    const icons = data.icons ?? [];
    expect(icons.some((icon) => icon.src === "/pwa-icon-192.png")).toBe(true);
    expect(icons.some((icon) => icon.src === "/pwa-icon-512.png")).toBe(true);
    expect(icons.some((icon) => icon.src === "/icon.svg")).toBe(true);
  });

  it("blocks private/admin and API routes from offline caching while allowing studio routes", () => {
    expect(isCacheablePublicPath("/")).toBe(true);
    expect(isCacheablePublicPath("/templates")).toBe(true);
    expect(isCacheablePublicPath("/studio/image/sticker")).toBe(true);
    expect(isCacheablePublicPath("/studio/image/vectorize")).toBe(true);
    expect(isCacheablePublicPath("/studio/audio/audiogram")).toBe(true);
    expect(isCacheablePublicPath("/studio/pdf/ocr")).toBe(true);
    expect(isCacheablePublicPath("/studio/social/mockups")).toBe(true);
    expect(isCacheablePublicPath("/studio/social/chat")).toBe(true);
    expect(isCacheablePublicPath("/studio/design/charts")).toBe(true);
    expect(isCacheablePublicPath("/studio/design/isometric")).toBe(true);
    expect(isCacheablePublicPath("/convert/photo")).toBe(true);
    expect(isCacheablePublicPath("/text")).toBe(true);
    expect(isCacheablePublicPath("/video")).toBe(true);
    expect(isCacheablePublicPath("/guide")).toBe(true);

    expect(isCacheablePublicPath("/api/telemetry")).toBe(false);
    expect(isCacheablePublicPath("/api/health")).toBe(false);
    expect(isCacheablePublicPath("/admin")).toBe(false);
    expect(isCacheablePublicPath("/admin/settings")).toBe(false);
  });

  it("ships every static PWA icon and WASM offline pack asset on disk", () => {
    const generatedRoutes = new Set(["/manifest.webmanifest", "/icon.svg"]);

    for (const asset of OFFLINE_CORE_ASSETS) {
      if (generatedRoutes.has(asset)) {
        continue;
      }
      const absPath = path.join(PUBLIC_DIR, asset.replace(/^\//, ""));
      expect(fs.existsSync(absPath), `Missing core asset: ${asset}`).toBe(true);
    }

    for (const asset of OFFLINE_WASM_PACK_ASSETS) {
      const absPath = path.join(PUBLIC_DIR, asset.replace(/^\//, ""));
      expect(fs.existsSync(absPath), `Missing WASM/guide asset: ${asset}`).toBe(
        true
      );
    }
  });

  it("ships public/sw.js synced with cache names, shell routes, and API/admin exclusions", () => {
    const swPath = path.join(PUBLIC_DIR, "sw.js");
    expect(fs.existsSync(swPath)).toBe(true);
    const swSource = fs.readFileSync(swPath, "utf8");

    expect(swSource).toContain(OFFLINE_SHELL_CACHE);
    expect(swSource).toContain(OFFLINE_WASM_CACHE);
    expect(swSource).toContain('pathname.startsWith("/api/")');
    expect(swSource).toContain('pathname === "/admin"');
    expect(swSource).toContain("CACHE_WASM_PACK");
    expect(swSource).toContain("CHECK_OFFLINE_STATUS");
    expect(swSource).toContain("turbopack-worker-");

    for (const route of OFFLINE_SHELL_ROUTES) {
      expect(swSource, `SW missing shell route ${route}`).toContain(`"${route}"`);
    }
  });
});
