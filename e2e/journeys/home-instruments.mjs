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

  // Verify free-style hero collage, spotlights, and browse filter tabs
  const homeText = await driver.evalJs(`document.body.innerText`);
  assert.ok(/your all in one/i.test(homeText), "Hero lead headline rendered");
  assert.ok(/creative tool/i.test(homeText), "Hero 4-font collage sticker rendered");
  assert.ok(/modify and convert/i.test(homeText), "PDF spotlight sticker rendered");
  assert.ok(/browse every creative tool/i.test(homeText), "Browse grid sticker rendered");
  assert.ok(!/offline ready|runs offline/i.test(homeText), "Zero offline copy on /");

  // Click a category filter tab on Browse Every Creative Tool
  await driver.clickButtonByText("PDF & Docs");
  const filteredText = await driver.evalJs(`document.body.innerText`);
  assert.ok(/file to markdown/i.test(filteredText), "Filtering by PDF & Docs displays doc studios");

  // Verify Local Manifesto Explodable 4-Layer Chassis on /guide
  await driver.goto(`${baseUrl}/guide`, 800);
  await driver.clickButtonByText("Assemble Chassis");
  await driver.clickButtonByText("Explode 4 Layers");
  await driver.clickButtonByText("02 / 4K CANVAS + WASM");

  const manifestoText = await driver.evalJs(`document.body.innerText`);
  assert.ok(
    /3840x2160 unlocked/i.test(manifestoText),
    "Selecting layer 02 updates ManifestoEnginePlate live readout"
  );
}
