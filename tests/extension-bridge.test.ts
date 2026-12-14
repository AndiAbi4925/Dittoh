import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  clearHandoffFiles,
  consumeHandoffFiles,
} from "@/lib/tools/artifact-handoff";
import {
  dataUrlToCaptureFile,
  DITTOH_EXT_MESSAGE_TYPE,
  parseExtensionCapturePayload,
  stageExtensionCapture,
} from "@/lib/tools/extension-bridge";

const TINY_PNG_DATA_URL =
  "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==";

describe("Dittoh MV3 Chrome Extension bridge and distribution integrity", () => {
  it("parses valid image captures, rejects unsupported MIME types, and stages File into handoff bus", () => {
    clearHandoffFiles();
    const parsed = parseExtensionCapturePayload({
      type: DITTOH_EXT_MESSAGE_TYPE,
      dataUrl: TINY_PNG_DATA_URL,
      fileName: "tab-shot.png",
      targetToolId: "design-mockup",
      sourceUrl: "https://example.com",
    });
    expect(parsed.ok).toBe(true);
    if (!parsed.ok) return;

    const file = stageExtensionCapture(parsed.payload);
    expect(file.name).toBe("tab-shot.png");
    expect(file.type).toBe("image/png");
    expect(file.size).toBeGreaterThan(20);

    const consumed = consumeHandoffFiles("design-mockup");
    expect(consumed).toHaveLength(1);
    expect(consumed[0]?.name).toBe("tab-shot.png");

    const badMime = parseExtensionCapturePayload({
      type: DITTOH_EXT_MESSAGE_TYPE,
      dataUrl: "data:image/svg+xml;base64,PHN2Zz48L3N2Zz4=",
      fileName: "bad.svg",
      targetToolId: "design-mockup",
    });
    expect(badMime.ok).toBe(false);

    const decoded = dataUrlToCaptureFile(TINY_PNG_DATA_URL, "tiny.png");
    expect(decoded.type).toBe("image/png");
  });

  it("ships valid MV3 extension manifest, icons, CI workflow E2E step, README, and Launch Kit", () => {
    const root = path.resolve(import.meta.dirname, "..");
    const manifestPath = path.join(root, "extension/manifest.json");
    const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8")) as {
      manifest_version: number;
      permissions: string[];
      background: { service_worker: string };
      action: { default_popup: string };
    };

    expect(manifest.manifest_version).toBe(3);
    expect(manifest.permissions).toContain("activeTab");
    expect(manifest.permissions).toContain("contextMenus");
    expect(manifest.background.service_worker).toBe("background.js");
    expect(manifest.action.default_popup).toBe("popup.html");

    const requiredFiles = [
      "extension/background.js",
      "extension/popup.html",
      "extension/popup.css",
      "extension/popup.js",
      "extension/src/studios.js",
      "extension/src/bridge-injector.js",
      "extension/icons/icon-16.png",
      "extension/icons/icon-48.png",
      "extension/icons/icon-128.png",
      "extension/README.md",
      "docs/LAUNCH_KIT.md",
      "scripts/package-extension.mjs",
    ];
    for (const rel of requiredFiles) {
      expect(fs.existsSync(path.join(root, rel)), `${rel} must exist`).toBe(
        true
      );
    }

    const ciYaml = fs.readFileSync(
      path.join(root, ".github/workflows/ci.yml"),
      "utf8"
    );
    expect(ciYaml).toContain("npm run test:e2e");
    expect(ciYaml).toContain("npm run audit:storage");
  });
});
