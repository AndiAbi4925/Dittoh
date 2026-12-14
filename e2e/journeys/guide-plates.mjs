import assert from "node:assert/strict";

export async function runGuidePlatesJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);
  await driver.goto(`${baseUrl}/guide`, 800);

  const audit = await driver.collectDomAudit();
  assert.equal(audit.pageExceptions.length, 0, "Zero page exceptions on /guide");
  assert.equal(audit.consoleErrors.length, 0, "Zero console errors on /guide");
  assert.ok(audit.svgs >= 3, `Expected >= 3 Anatomy SVG plates on /guide, got ${audit.svgs}`);

  const text = await driver.evalJs(`document.body.innerText`);
  assert.ok(/fig 01/i.test(text), "Fig 01 Air-Gapped Workbench mounted");
  assert.ok(/fig 02/i.test(text), "Fig 02 OP-1 Omni-Router mounted");
  assert.ok(/fig 03/i.test(text), "Fig 03 Local 4K Export Press mounted");
  assert.ok(
    /local device storage manager/i.test(text),
    "Offline Storage Manager mounted inside /guide"
  );

  // Toggle Fig 01 Air-Gap switch and press Export Press SVG tier
  await driver.clickButtonByText("Reconnect Wire");
  await driver.clickButtonByText("Flip Air-Gap Switch");
  await driver.clickButtonByText("SVG");
  const afterInteract = await driver.collectDomAudit();
  assert.equal(afterInteract.pageExceptions.length, 0, "Zero errors after interacting with /guide plates");
}
