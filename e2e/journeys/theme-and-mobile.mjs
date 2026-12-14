import assert from "node:assert/strict";

const MOBILE_CHECK_ROUTES = [
  "/",
  "/tools",
  "/templates",
  "/guide",
  "/studio/design/isometric",
  "/studio/image/sticker",
  "/studio/design/charts",
];

export async function runThemeAndMobileJourney(driver, baseUrl) {
  await driver.setViewport(1440, 900, 1, false);
  await driver.goto(`${baseUrl}/`, 700);

  // Toggle Dark theme via SiteHeader theme switch
  const beforeTheme = await driver.evalJs(
    `document.documentElement.getAttribute("data-theme") || "light"`
  );
  await driver.evalJs(`(() => {
    const btn = Array.from(document.querySelectorAll("header button"))
      .find((b) => /dark|light|theme/i.test((b.getAttribute("aria-label") || "") + " " + (b.textContent || "")));
    if (btn) btn.click();
  })()`);
  await new Promise((r) => setTimeout(r, 250));
  const afterTheme = await driver.evalJs(
    `document.documentElement.getAttribute("data-theme") || "light"`
  );
  assert.notEqual(afterTheme, beforeTheme, "Theme toggle should flip data-theme cleanly");

  // Restore light theme before mobile pass
  await driver.evalJs(`document.documentElement.setAttribute("data-theme", "light")`);

  // Check zero horizontal overflow on 390x844 mobile across key routes
  await driver.setViewport(390, 844, 2, true);
  for (const route of MOBILE_CHECK_ROUTES) {
    await driver.goto(`${baseUrl}${route}`, 650);
    const audit = await driver.collectDomAudit();
    assert.equal(
      audit.pageExceptions.length,
      0,
      `Mobile page error on ${route}: ${audit.pageExceptions.join(" | ")}`
    );
    assert.ok(
      audit.scrollWidth <= audit.clientWidth + 1,
      `Mobile 390px horizontal overflow on ${route}: scrollWidth=${audit.scrollWidth} > clientWidth=${audit.clientWidth}`
    );
  }
}
