import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  evaluateRouteAudit,
  summarizeAuditRun,
} from "../scripts/qa/audit-rules.mjs";
import {
  ALL_QA_ROUTES,
  PRIMARY_QA_ROUTES,
  SHOWCASE_SHOTS,
} from "../scripts/qa/routes-manifest.mjs";

describe("Headless Chrome QA capture rules and manifests", () => {
  it("passes clean route audits and catches horizontal overflow, broken images, and runtime errors", () => {
    const ok = evaluateRouteAudit("/", "desktop-1440", {
      clientWidth: 1440,
      scrollWidth: 1440,
      bodyTextLen: 420,
      brokenImages: [],
      pageExceptions: [],
      consoleErrors: [],
      svgs: 6,
      canvases: [],
      plateFrames: 1,
    });
    expect(ok.passed).toBe(true);
    expect(ok.issues).toEqual([]);

    const bad = evaluateRouteAudit("/guide", "mobile-390", {
      clientWidth: 390,
      scrollWidth: 445,
      bodyTextLen: 12,
      brokenImages: ["/missing.png"],
      pageExceptions: ["ReferenceError: boom"],
      consoleErrors: ["Failed to load"],
      svgs: 0,
      canvases: [],
      plateFrames: 0,
    });
    expect(bad.passed).toBe(false);
    expect(bad.issues).toHaveLength(5);

    const summary = summarizeAuditRun([ok, bad]);
    expect(summary).toEqual({
      total: 2,
      passed: 1,
      failed: 1,
      allPassed: false,
    });
  });

  it("covers all primary and flagship studio routes and ships all QA/E2E scripts on disk", () => {
    expect(PRIMARY_QA_ROUTES).toContain("/");
    expect(PRIMARY_QA_ROUTES).toContain("/guide");
    expect(PRIMARY_QA_ROUTES).toContain("/templates");
    expect(ALL_QA_ROUTES).toContain("/studio/design/isometric");
    expect(ALL_QA_ROUTES).toContain("/studio/design/charts");
    expect(ALL_QA_ROUTES).toContain("/studio/image/sticker");
    expect(SHOWCASE_SHOTS.length).toBeGreaterThanOrEqual(8);

    const requiredScripts = [
      "../scripts/qa-capture.mjs",
      "../scripts/qa-showcase.mjs",
      "../scripts/storage-audit.mjs",
      "../e2e/run-e2e.mjs",
    ];
    for (const rel of requiredScripts) {
      expect(
        fs.existsSync(path.resolve(import.meta.dirname, rel)),
        `${rel} should exist`
      ).toBe(true);
    }
  });
});
