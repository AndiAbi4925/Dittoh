#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { launchHeadlessChrome } from "./qa/cdp-client.mjs";
import { createPageDriver } from "./qa/page-driver.mjs";
import { SHOWCASE_SHOTS } from "./qa/routes-manifest.mjs";
import { ensureQaServer } from "./qa/server-runner.mjs";

const outDir = path.resolve(process.cwd(), "portfolio-assets/v4-showcase");

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await ensureQaServer();
  const chrome = await launchHeadlessChrome();
  const driver = createPageDriver(chrome);

  try {
    for (const shot of SHOWCASE_SHOTS) {
      await driver.setViewport(
        shot.width,
        shot.height,
        2,
        Boolean(shot.mobile)
      );
      await driver.goto(`${server.baseUrl}${shot.route}`, 750);

      await driver.evalJs(`(() => {
        document.documentElement.setAttribute("data-theme", ${JSON.stringify(shot.theme)});
        localStorage.setItem("dittoh-theme", ${JSON.stringify(shot.theme)});
      })()`);

      if (shot.scrollSelector) {
        await driver.evalJs(`(() => {
          const el = document.querySelector(${JSON.stringify(shot.scrollSelector)});
          if (el) el.scrollIntoView({ block: "start", behavior: "instant" });
        })()`);
      } else if (typeof shot.scrollY === "number") {
        await driver.evalJs(`window.scrollTo(0, ${shot.scrollY})`);
      }

      await new Promise((r) => setTimeout(r, 450));
      const outPath = path.join(outDir, `${shot.name}.png`);
      await driver.capturePng(outPath);
      const stat = fs.statSync(outPath);
      console.log(
        `[SHOWCASE] ${shot.name}.png (${shot.width}x${shot.height}@2x, ${(stat.size / 1024).toFixed(0)} KB)`
      );
    }
    console.log(`\nSaved ${SHOWCASE_SHOTS.length} launch showcase assets to ${outDir}`);
  } finally {
    await chrome.close();
    await server.stop();
  }
}

main().catch((err) => {
  console.error("qa-showcase failed:", err);
  process.exit(1);
});
