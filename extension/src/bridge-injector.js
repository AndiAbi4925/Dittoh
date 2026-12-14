/**
 * Opens the chosen Dittoh studio tab and delivers the captured image dataUrl
 * strictly same-origin via window.postMessage after the page finishes loading.
 */
export async function openStudioWithCapture({
  baseOrigin,
  target,
  dataUrl,
  fileName,
  sourceUrl,
}) {
  const cleanOrigin = (baseOrigin || "https://dittoh.vercel.app").replace(
    /\/+$/,
    ""
  );
  const fullUrl = `${cleanOrigin}${target.href}`;
  const createdTab = await chrome.tabs.create({ url: fullUrl });
  const tabId = createdTab.id;
  if (!tabId) return;

  await new Promise((resolve) => {
    const onUpdated = (updatedId, info) => {
      if (updatedId === tabId && info.status === "complete") {
        chrome.tabs.onUpdated.removeListener(onUpdated);
        resolve();
      }
    };
    chrome.tabs.onUpdated.addListener(onUpdated);
    setTimeout(() => {
      chrome.tabs.onUpdated.removeListener(onUpdated);
      resolve();
    }, 10000);
  });

  await chrome.scripting.executeScript({
    target: { tabId },
    args: [
      {
        type: "DITTOH_EXT_CAPTURE",
        dataUrl,
        fileName,
        targetToolId: target.id,
        sourceUrl,
      },
    ],
    func: (payload) => {
      let acked = false;
      const onAck = (evt) => {
        if (
          evt.origin === window.location.origin &&
          evt.data &&
          evt.data.type === "DITTOH_EXT_CAPTURE_ACK"
        ) {
          acked = true;
          window.removeEventListener("message", onAck);
        }
      };
      window.addEventListener("message", onAck);
      let attempts = 0;
      const send = () => {
        if (acked || attempts > 12) {
          window.removeEventListener("message", onAck);
          return;
        }
        attempts += 1;
        window.postMessage(payload, window.location.origin);
        window.setTimeout(send, 250);
      };
      send();
    },
  });
}
