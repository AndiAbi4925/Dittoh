import assert from "node:assert/strict";

export async function runCrossStudioHandoffJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);
  await driver.goto(`${baseUrl}/studio/design/isometric`, 800);

  // Send to Studio should be live immediately (no pre-download required)
  await driver.clickButtonByText("Send to Studio");
  await driver.clickButtonByText("Sticker");

  await driver.waitForCondition(
    `window.location.pathname === "/studio/image/sticker"`,
    8000
  );
  await new Promise((r) => setTimeout(r, 600));

  const audit = await driver.collectDomAudit();
  assert.equal(audit.pathname, "/studio/image/sticker", "Navigated to Sticker Lab via live handoff");
  assert.equal(audit.pageExceptions.length, 0, "Zero page errors after cross-studio handoff");
  assert.equal(audit.consoleErrors.length, 0, "Zero console errors after cross-studio handoff");
  const text = await driver.evalJs(`document.body.innerText`);
  assert.ok(
    text.includes("-2k.png") || text.includes("Loaded"),
    "Sticker Lab consumed the staged isometric handoff file"
  );
}
