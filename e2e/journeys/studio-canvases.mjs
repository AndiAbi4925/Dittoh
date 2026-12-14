import assert from "node:assert/strict";

const STUDIO_CANVAS_CHECKS = [
  { route: "/studio/image/sticker", expectCanvas: true, expectPlate: true },
  { route: "/studio/design/charts", expectCanvas: true, expectPlate: true },
  { route: "/studio/social/mockups", expectCanvas: true, expectPlate: true },
  { route: "/studio/social/chat", expectCanvas: true, expectPlate: true },
  { route: "/studio/image/halftone", expectCanvas: true, expectPlate: true },
  { route: "/studio/design/mockup", expectCanvas: true, expectPlate: true },
  { route: "/studio/design/assets", expectCanvas: true, expectPlate: true },
  { route: "/studio/design/colour", expectCanvas: false, expectPlate: true },
  { route: "/studio/print/zine", expectCanvas: false, expectPlate: true },
  { route: "/studio/image/vectorize", expectCanvas: false, expectPlate: true },
  { route: "/studio/audio/audiogram", expectCanvas: true, expectPlate: true },
  { route: "/studio/pdf/ocr", expectCanvas: false, expectPlate: true },
];

export async function runStudioCanvasesJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);

  for (const check of STUDIO_CANVAS_CHECKS) {
    await driver.goto(`${baseUrl}${check.route}`, 750);
    const audit = await driver.collectDomAudit();
    assert.equal(
      audit.pageExceptions.length,
      0,
      `Uncaught exception on ${check.route}: ${audit.pageExceptions.join(" | ")}`
    );
    assert.equal(
      audit.consoleErrors.length,
      0,
      `Console error on ${check.route}: ${audit.consoleErrors.join(" | ")}`
    );
    assert.ok(
      audit.scrollWidth <= audit.clientWidth + 1,
      `Overflow on ${check.route}: ${audit.scrollWidth} > ${audit.clientWidth}`
    );
    if (check.expectPlate) {
      assert.ok(
        audit.plateFrames >= 1,
        `Expected StudioPlateFrame on ${check.route}`
      );
    }
    if (check.expectCanvas) {
      const rendered = audit.canvases.some((c) => c.w > 0 && c.h > 0);
      assert.ok(
        rendered,
        `Expected rendered non-zero canvas on ${check.route}, got ${JSON.stringify(audit.canvases)}`
      );
    }
  }
}
