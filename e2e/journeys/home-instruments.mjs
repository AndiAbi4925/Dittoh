import assert from "node:assert/strict";

export async function runHomeInstrumentsJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);
  await driver.goto(`${baseUrl}/`, 800);

  const initialAudit = await driver.collectDomAudit();
  assert.equal(initialAudit.pageExceptions.length, 0, "Zero page exceptions on /");
  assert.equal(initialAudit.consoleErrors.length, 0, "Zero console errors on /");
  assert.ok(
    initialAudit.scrollWidth <= initialAudit.clientWidth + 1,
    `Desktop / must not overflow sideways (${initialAudit.scrollWidth} > ${initialAudit.clientWidth})`
  );

  // Verify Hero OP-1 Isometric Deck is mounted and interactive
  await driver.clickButtonByText("Print 600");
  const telemetryAfterProfile = await driver.evalJs(`document.body.innerText`);
  assert.ok(
    telemetryAfterProfile.includes("600dpi"),
    "Clicking Print 600 profile updates live OP-1 hardware telemetry to 600dpi"
  );

  // Verify Local Manifesto Explodable 4-Layer Chassis
  await driver.clickButtonByText("Assemble Chassis");
  await driver.clickButtonByText("Explode 4 Layers");
  await driver.clickButtonByText("02 · 4K CANVAS + WASM");

  const manifestoText = await driver.evalJs(`document.body.innerText`);
  assert.ok(
    manifestoText.includes("3840x2160 unlocked"),
    "Selecting layer 02 updates ManifestoEnginePlate live readout"
  );
}
