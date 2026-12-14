import { openStudioWithCapture } from "./src/bridge-injector.js";
import { DEFAULT_DITTOH_ORIGIN, DITTOH_CAPTURE_TARGETS } from "./src/studios.js";

const targetsRoot = document.getElementById("targets");
const originInput = document.getElementById("origin-input");
const statusEl = document.getElementById("status");

async function init() {
  const stored = await chrome.storage.local.get(["dittohOrigin"]);
  if (stored.dittohOrigin) {
    originInput.value = stored.dittohOrigin;
  }

  originInput.addEventListener("change", () => {
    const val = originInput.value.trim().replace(/\/+$/, "") || DEFAULT_DITTOH_ORIGIN;
    originInput.value = val;
    void chrome.storage.local.set({ dittohOrigin: val });
  });

  for (const target of DITTOH_CAPTURE_TARGETS) {
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = "target-btn";
    btn.innerHTML = `<span class="target-dot" style="background:${target.channel}"></span><span>${target.shortLabel}</span>`;
    btn.addEventListener("click", () => void handleCapture(target));
    targetsRoot.appendChild(btn);
  }
}

async function handleCapture(target) {
  statusEl.textContent = `Capturing visible tab for ${target.label}...`;
  try {
    const [activeTab] = await chrome.tabs.query({
      active: true,
      currentWindow: true,
    });
    const dataUrl = await chrome.tabs.captureVisibleTab(undefined, {
      format: "png",
    });
    const baseOrigin =
      originInput.value.trim().replace(/\/+$/, "") || DEFAULT_DITTOH_ORIGIN;
    const hostSlug = activeTab?.url
      ? new URL(activeTab.url).hostname.replace(/[^a-z0-9]+/gi, "-")
      : "tab";
    await openStudioWithCapture({
      baseOrigin,
      target,
      dataUrl,
      fileName: `${hostSlug}-capture.png`,
      sourceUrl: activeTab?.url,
    });
    window.close();
  } catch (err) {
    statusEl.textContent =
      err instanceof Error
        ? `Could not capture this tab: ${err.message}`
        : "Cannot capture restricted browser pages (chrome://).";
  }
}

void init();
