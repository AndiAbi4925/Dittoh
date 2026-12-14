import fs from "node:fs";
import path from "node:path";

export function createPageDriver(cdp) {
  let consoleErrors = [];
  let pageExceptions = [];

  cdp.on("Runtime.exceptionThrown", (params) => {
    const desc =
      params.exceptionDetails?.exception?.description ||
      params.exceptionDetails?.text ||
      "Uncaught exception";
    pageExceptions.push(desc);
  });

  cdp.on("Runtime.consoleAPICalled", (params) => {
    if (params.type === "error") {
      const text = (params.args ?? [])
        .map((a) => a.value ?? a.description ?? "")
        .join(" ")
        .trim();
      if (text) {
        consoleErrors.push(text);
      }
    }
  });

  function resetErrors() {
    consoleErrors = [];
    pageExceptions = [];
  }

  function getErrors() {
    return {
      consoleErrors: [...consoleErrors],
      pageExceptions: [...pageExceptions],
    };
  }

  async function setViewport(width, height, deviceScaleFactor = 1, mobile = false) {
    await cdp.send("Emulation.setDeviceMetricsOverride", {
      width,
      height,
      deviceScaleFactor,
      mobile,
    });
  }

  async function evalJs(expression) {
    const res = await cdp.send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (res.exceptionDetails) {
      throw new Error(
        res.exceptionDetails.exception?.description ||
          res.exceptionDetails.text ||
          "Evaluation failed"
      );
    }
    return res.result?.value;
  }

  async function waitForCondition(predicateExpr, timeoutMs = 10000) {
    const deadline = Date.now() + timeoutMs;
    while (Date.now() < deadline) {
      const ok = await evalJs(`Boolean(${predicateExpr})`);
      if (ok) return true;
      await new Promise((r) => setTimeout(r, 120));
    }
    throw new Error(`Timed out waiting for condition: ${predicateExpr}`);
  }

  async function goto(url, settleMs = 700) {
    resetErrors();
    const loadPromise = new Promise((resolve) => {
      const off = cdp.on("Page.loadEventFired", () => {
        off();
        resolve();
      });
      setTimeout(() => {
        off();
        resolve();
      }, 15000);
    });
    await cdp.send("Page.navigate", { url });
    await loadPromise;
    await evalJs("document.fonts ? document.fonts.ready.then(() => true) : true");
    await new Promise((r) => setTimeout(r, settleMs));
  }

  async function clickSelector(selector) {
    const clicked = await evalJs(`(() => {
      const el = document.querySelector(${JSON.stringify(selector)});
      if (!el) return false;
      el.scrollIntoView({ block: "center", behavior: "instant" });
      el.click();
      return true;
    })()`);
    if (!clicked) {
      throw new Error(`Selector not found to click: ${selector}`);
    }
    await new Promise((r) => setTimeout(r, 200));
  }

  async function clickButtonByText(textSubstring) {
    const clicked = await evalJs(`(() => {
      const needle = ${JSON.stringify(textSubstring.toLowerCase())};
      const nodes = Array.from(document.querySelectorAll("button, a, [role='button']"))
        .filter((el) => (el.textContent || "").toLowerCase().includes(needle))
        .sort((a, b) => (a.textContent || "").length - (b.textContent || "").length);
      const match = nodes[0];
      if (!match) return false;
      match.scrollIntoView({ block: "center", behavior: "instant" });
      match.click();
      return true;
    })()`);
    if (!clicked) {
      throw new Error(`Button/link not found containing text: "${textSubstring}"`);
    }
    await new Promise((r) => setTimeout(r, 220));
  }

  async function collectDomAudit() {
    const dom = await evalJs(`(() => {
      const docEl = document.documentElement;
      const bodyTextLen = (document.body?.innerText || "").trim().length;
      const brokenImages = Array.from(document.querySelectorAll("img"))
        .filter((img) => !img.complete || img.naturalWidth === 0)
        .map((img) => img.getAttribute("src") || "(inline)");
      const canvases = Array.from(document.querySelectorAll("canvas")).map((c) => ({
        w: c.width,
        h: c.height,
      }));
      const svgs = document.querySelectorAll("svg").length;
      return {
        title: document.title,
        pathname: window.location.pathname,
        hash: window.location.hash,
        theme: docEl.getAttribute("data-theme") || "light",
        clientWidth: docEl.clientWidth,
        scrollWidth: docEl.scrollWidth,
        bodyTextLen,
        brokenImages,
        canvases,
        svgs,
        plateFrames: document.querySelectorAll("[data-plate-frame]").length,
      };
    })()`);
    return { ...dom, ...getErrors() };
  }

  async function capturePng(outFile, options = { fullPage: false }) {
    fs.mkdirSync(path.dirname(outFile), { recursive: true });
    const params = { format: "png" };
    if (options.fullPage) {
      const metrics = await cdp.send("Page.getLayoutMetrics");
      const content = metrics.cssContentSize || metrics.contentSize;
      params.captureBeyondViewport = true;
      params.clip = {
        x: 0,
        y: 0,
        width: Math.ceil(content.width),
        height: Math.min(8000, Math.ceil(content.height)),
        scale: 1,
      };
    }
    const { data } = await cdp.send("Page.captureScreenshot", params);
    fs.writeFileSync(outFile, Buffer.from(data, "base64"));
    return outFile;
  }

  return {
    setViewport,
    evalJs,
    waitForCondition,
    goto,
    clickSelector,
    clickButtonByText,
    collectDomAudit,
    capturePng,
    getErrors,
    resetErrors,
  };
}
