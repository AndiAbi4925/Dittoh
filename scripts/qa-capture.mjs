#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { evaluateRouteAudit, summarizeAuditRun } from "./qa/audit-rules.mjs";
import { launchHeadlessChrome } from "./qa/cdp-client.mjs";
import { createPageDriver } from "./qa/page-driver.mjs";
import { ALL_QA_ROUTES, PRIMARY_QA_ROUTES } from "./qa/routes-manifest.mjs";
import { ensureQaServer } from "./qa/server-runner.mjs";

const args = process.argv.slice(2);
const outArgIdx = args.indexOf("--out");
const outDir = path.resolve(
  process.cwd(),
  outArgIdx >= 0 && args[outArgIdx + 1] ? args[outArgIdx + 1] : ".qa-artifacts"
);
const saveScreenshots = !args.includes("--no-screenshots");
const mobileOnly = args.includes("--mobile-only");

function slugifyRoute(route) {
  return route === "/" ? "home" : route.replace(/^\//, "").replace(/[^a-z0-9]+/gi, "-");
}

async function main() {
  fs.mkdirSync(outDir, { recursive: true });
  const server = await ensureQaServer();
  const chrome = await launchHeadlessChrome();
  const driver = createPageDriver(chrome);
  const results = [];

  try {
    const passes = mobileOnly
      ? [{ label: "mobile-390", w: 390, h: 844, mobile: true, routes: PRIMARY_QA_ROUTES }]
      : [
          { label: "desktop-1440", w: 1440, h: 900, mobile: false, routes: ALL_QA_ROUTES },
          { label: "mobile-390", w: 390, h: 844, mobile: true, routes: PRIMARY_QA_ROUTES },
        ];

    for (const pass of passes) {
      await driver.setViewport(pass.w, pass.h, 1, pass.mobile);
      for (const route of pass.routes) {
        await driver.goto(`${server.baseUrl}${route}`, 650);
        const raw = await driver.collectDomAudit();
        const evaluated = evaluateRouteAudit(route, pass.label, raw);
        results.push(evaluated);

        if (saveScreenshots) {
          const shotName = `${pass.label}-${slugifyRoute(route)}.png`;
          await driver.capturePng(path.join(outDir, shotName));
        }

        const icon = evaluated.passed ? "PASS" : "FAIL";
        const detail = evaluated.passed
          ? `w=${raw.scrollWidth}/${raw.clientWidth} svg=${raw.svgs} canvas=${raw.canvases.length}`
          : evaluated.issues.join(" ; ");
        console.log(`[${icon}] (${pass.label}) ${route} -> ${detail}`);
      }
    }

    const summary = summarizeAuditRun(results);
    const reportPath = path.join(outDir, "qa-report.json");
    fs.writeFileSync(
      reportPath,
      JSON.stringify({ generatedAt: new Date().toISOString(), summary, results }, null, 2)
    );
    console.log(
      `\nQA Capture Summary: ${summary.passed}/${summary.total} checks passed (report: ${reportPath})`
    );
    if (!summary.allPassed) {
      process.exitCode = 1;
    }
  } finally {
    await chrome.close();
    await server.stop();
  }
}

main().catch((err) => {
  console.error("qa-capture failed:", err);
  process.exit(1);
});
