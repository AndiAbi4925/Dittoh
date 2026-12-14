import assert from "node:assert/strict";

export async function runTemplatesAndIsometricJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);
  await driver.goto(`${baseUrl}/templates`, 800);

  const tplAudit = await driver.collectDomAudit();
  assert.equal(tplAudit.pageExceptions.length, 0, "Zero errors on /templates");

  const cardCount = await driver.evalJs(
    `document.querySelectorAll("a[href*='?preset=']").length`
  );
  assert.ok(cardCount >= 28, `Expected >= 28 template preset links, got ${cardCount}`);

  // Deep-link into Isometric Diagram Lab with preset
  await driver.goto(`${baseUrl}/studio/design/isometric?preset=iso-op1-deck`, 800);
  const isoAudit = await driver.collectDomAudit();
  assert.equal(isoAudit.pageExceptions.length, 0, "Zero errors on /studio/design/isometric");
  assert.equal(isoAudit.consoleErrors.length, 0, "Zero console errors on Isometric Lab");
  assert.ok(isoAudit.plateFrames >= 1, "StudioPlateFrame mounted on Isometric Lab");

  // Open Spec Sheet PDF popover and verify A4/Letter choices
  await driver.clickButtonByText("Spec Sheet PDF");
  const dialogText = await driver.evalJs(`document.body.innerText`);
  assert.ok(dialogText.includes("US Letter"), "Spec Sheet PDF popover renders paper options");
  await driver.evalJs(`document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true }))`);

  // Open Recipe / Share popover and copy zero-backend #recipe= link
  await driver.clickButtonByText("Recipe / Share");
  await driver.clickButtonByText("Copy Share Link");
  await driver.waitForCondition(`window.location.hash.startsWith("#recipe=")`, 4000);
  const hash = await driver.evalJs(`window.location.hash`);
  assert.ok(hash.startsWith("#recipe="), `Expected #recipe= hash, got ${hash}`);
}
