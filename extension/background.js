import { openStudioWithCapture } from "./src/bridge-injector.js";
import {
  DEFAULT_DITTOH_ORIGIN,
  DITTOH_CAPTURE_TARGETS,
  resolveTargetById,
} from "./src/studios.js";

const ROOT_MENU_ID = "dittoh-send-image-root";

chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.removeAll(() => {
    chrome.contextMenus.create({
      id: ROOT_MENU_ID,
      title: "Send image to Dittoh (Local)",
      contexts: ["image"],
    });

    for (const target of DITTOH_CAPTURE_TARGETS) {
      chrome.contextMenus.create({
        id: `dittoh-ctx-${target.id}`,
        parentId: ROOT_MENU_ID,
        title: target.label,
        contexts: ["image"],
      });
    }
  });
});

async function fetchImageAsDataUrl(srcUrl) {
  const res = await fetch(srcUrl);
  if (!res.ok) {
    throw new Error(`Could not fetch image (${res.status})`);
  }
  const blob = await res.blob();
  const buffer = await blob.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  let binary = "";
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  const mime = blob.type && blob.type.startsWith("image/") ? blob.type : "image/png";
  return `data:${mime};base64,${btoa(binary)}`;
}

chrome.contextMenus.onClicked.addListener(async (info) => {
  if (!info.srcUrl || typeof info.menuItemId !== "string") return;
  if (!info.menuItemId.startsWith("dittoh-ctx-")) return;

  const targetId = info.menuItemId.replace("dittoh-ctx-", "");
  const target = resolveTargetById(targetId);

  const stored = await chrome.storage.local.get(["dittohOrigin"]);
  const baseOrigin = stored.dittohOrigin || DEFAULT_DITTOH_ORIGIN;

  try {
    const dataUrl = await fetchImageAsDataUrl(info.srcUrl);
    await openStudioWithCapture({
      baseOrigin,
      target,
      dataUrl,
      fileName: `web-capture-${target.id}.png`,
      sourceUrl: info.pageUrl || info.srcUrl,
    });
  } catch {
    // Fallback: open studio directly if site blocks image read
    await chrome.tabs.create({ url: `${baseOrigin}${target.href}` });
  }
});
