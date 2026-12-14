#!/usr/bin/env node
import { launchHeadlessChrome } from "../scripts/qa/cdp-client.mjs";
import { createPageDriver } from "../scripts/qa/page-driver.mjs";
import { ensureQaServer } from "../scripts/qa/server-runner.mjs";
import { runCrossStudioHandoffJourney } from "./journeys/cross-studio-handoff.mjs";
import { runGuidePlatesJourney } from "./journeys/guide-plates.mjs";
import { runHomeInstrumentsJourney } from "./journeys/home-instruments.mjs";
import { runStudioCanvasesJourney } from "./journeys/studio-canvases.mjs";
import { runTemplatesAndIsometricJourney } from "./journeys/templates-and-isometric.mjs";
import { runThemeAndMobileJourney } from "./journeys/theme-and-mobile.mjs";

const JOURNEYS = [
  { name: "01 Home OP-1 Dials & Manifesto Chassis", run: runHomeInstrumentsJourney },
  { name: "02 /guide Anatomy Plates & Storage Manager", run: runGuidePlatesJourney },
  { name: "03 /templates Deep-Link, Spec PDF & #recipe=", run: runTemplatesAndIsometricJourney },
  { name: "04 9-Studio Live Canvas & StudioPlateFrame", run: runStudioCanvasesJourney },
  { name: "05 Cross-Studio 1-Click Handoff Pipeline", run: runCrossStudioHandoffJourney },
  { name: "06 Dark Mode Toggle & 390px Mobile Zero-Overflow", run: runThemeAndMobileJourney },
];

async function main() {
  const server = await ensureQaServer();
  const chrome = await launchHeadlessChrome();
  const driver = createPageDriver(chrome);
  let passed = 0;
  const failures = [];

  try {
    console.log(`Running ${JOURNEYS.length} Dittoh E2E Chrome journeys against ${server.baseUrl}\n`);
    for (const journey of JOURNEYS) {
      const t0 = Date.now();
      try {
        await journey.run(driver, server.baseUrl);
        passed += 1;
        console.log(`[PASS] ${journey.name} (${Date.now() - t0}ms)`);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        failures.push({ name: journey.name, message: msg });
        console.error(`[FAIL] ${journey.name} (${Date.now() - t0}ms)\n       ${msg}`);
      }
    }

    console.log(`\nE2E Summary: ${passed}/${JOURNEYS.length} journeys passed.`);
    if (failures.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await chrome.close();
    await server.stop();
  }
  process.exit(failures.length > 0 ? 1 : 0);
}

main().catch((err) => {
  console.error("E2E runner failed:", err);
  process.exit(1);
});
