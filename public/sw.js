/* Dittoh Offline-First Service Worker */
const SHELL_CACHE = "dittoh-shell-v22";
const WASM_CACHE = "dittoh-wasm-v1";

const SHELL_ROUTES = [
  "/",
  "/tools",
  "/templates",
  "/convert",
  "/convert/photo",
  "/convert/background",
  "/convert/style",
  "/convert/export",
  "/text",
  "/video",
  "/studio/pdf",
  "/studio/pdf/from-image",
  "/studio/pdf/to-image",
  "/studio/pdf/organize",
  "/studio/pdf/compress",
  "/studio/pdf/annotate",
  "/studio/pdf/sign",
  "/studio/pdf/security",
  "/studio/pdf/ocr",
  "/studio/docs/to-markdown",
  "/studio/docs/latex",
  "/studio/image/background",
  "/studio/image/sticker",
  "/studio/image/vectorize",
  "/studio/image/compress",
  "/studio/image/exif",
  "/studio/image/halftone",
  "/studio/video/captions",
  "/studio/video/compress",
  "/studio/video/trim",
  "/studio/audio/studio",
  "/studio/audio/audiogram",
  "/studio/design/colour",
  "/studio/design/mockup",
  "/studio/social/mockups",
  "/studio/social/chat",
  "/studio/design/charts",
  "/studio/design/isometric",
  "/studio/design/assets",
  "/studio/print/zine",
  "/studio/media/fetch",
  "/guide",
  "/privacy",
  "/terms",
];

const CORE_ASSETS = [
  "/theme-init.js",
  "/icon.svg",
  "/manifest.webmanifest",
  "/pwa-icon-192.png",
  "/pwa-icon-512.png",
  "/apple-touch-icon.png",
  "/wasm/pdf/pdf.worker.min.mjs",
  "/wasm/pixel/dittoh_pixel.wasm",
];

const WASM_PACK_ASSETS = [
  "/wasm/models/u2netp.onnx",
  "/wasm/ort/ort-wasm-simd-threaded.mjs",
  "/wasm/ort/ort-wasm-simd-threaded.wasm",
  "/wasm/libraw/libraw.js",
  "/wasm/libraw/libraw.wasm",
  "/wasm/libraw/worker.js",
  "/wasm/ffmpeg/const.js",
  "/wasm/ffmpeg/errors.js",
  "/wasm/ffmpeg/ffmpeg-core.js",
  "/wasm/ffmpeg/ffmpeg-core.wasm",
  "/wasm/ffmpeg/worker.js",
  "/guide/step-1-upload.gif",
  "/guide/step-2-background.gif",
  "/guide/step-3-style.gif",
  "/guide/step-4-save.gif",
];

function isExcludedPath(pathname) {
  return (
    pathname.startsWith("/api/") ||
    pathname === "/admin" ||
    pathname.startsWith("/admin/") ||
    pathname === "/sw.js"
  );
}

function isImmutableStaticPath(pathname) {
  return (
    pathname.startsWith("/_next/static/") ||
    pathname.startsWith("/wasm/") ||
    pathname.startsWith("/guide/") ||
    pathname === "/theme-init.js" ||
    pathname === "/icon.svg" ||
    pathname === "/manifest.webmanifest" ||
    pathname.startsWith("/pwa-icon-") ||
    pathname === "/apple-touch-icon.png"
  );
}

function extractNextStaticAssets(html) {
  const found = new Set();
  const regex = /(\/_next\/static\/[^"'\\)\s]+?)(?=["'\\)\s])/g;
  let match;
  while ((match = regex.exec(html)) !== null) {
    if (match[1]) {
      found.add(match[1]);
    }
  }
  return Array.from(found);
}

function extractDynamicJsChunks(jsText) {
  const found = new Set();
  const regex = /["'](static\/chunks\/[^"'\s\\)]+\.(?:js|css))["']/g;
  let match;
  while ((match = regex.exec(jsText)) !== null) {
    if (match[1]) {
      found.add(`/_next/${match[1]}`);
    }
  }
  return Array.from(found);
}

function extractCssStaticAssets(cssText, cssUrl) {
  const found = new Set();
  const regex = /url\((['"]?)([^'")]+)\1\)/g;
  let match;
  while ((match = regex.exec(cssText)) !== null) {
    const raw = match[2];
    if (!raw || raw.startsWith("data:")) {
      continue;
    }
    try {
      const resolved = new URL(raw, new URL(cssUrl, self.location.origin));
      if (
        resolved.origin === self.location.origin &&
        resolved.pathname.startsWith("/_next/static/")
      ) {
        found.add(`${resolved.pathname}${resolved.search}`);
      }
    } catch {
      // Ignore malformed CSS URLs.
    }
  }
  return Array.from(found);
}

async function precacheShellAndChunks() {
  const cache = await caches.open(SHELL_CACHE);

  // Cache static core assets (put /wasm/ core workers into WASM_CACHE so fetch matches cleanly)
  const wasmCache = await caches.open(WASM_CACHE);
  await Promise.allSettled(
    CORE_ASSETS.map(async (url) => {
      try {
        const res = await fetch(url, { credentials: "same-origin" });
        if (res.ok) {
          const target = url.startsWith("/wasm/") ? wasmCache : cache;
          await target.put(url, res);
        }
      } catch {
        // Ignore single-asset failure during install.
      }
    })
  );

  // Cache HTML for every public route + discover all referenced /_next/static chunks
  const discoveredChunks = new Set();
  await Promise.allSettled(
    SHELL_ROUTES.map(async (route) => {
      try {
        const res = await fetch(route, { credentials: "same-origin" });
        if (res.ok) {
          const clone = res.clone();
          await cache.put(route, res);
          const contentType = clone.headers.get("content-type") || "";
          if (contentType.includes("text/html")) {
            const html = await clone.text();
            for (const asset of extractNextStaticAssets(html)) {
              discoveredChunks.add(asset);
            }
          }
        }
      } catch {
        // Ignore route precache errors so install still succeeds.
      }
    })
  );

  // Cache all discovered Next.js static JS/CSS/font bundles referenced by those pages
  const discoveredFontAssets = new Set();
  const discoveredDynamicChunks = new Set();
  await Promise.allSettled(
    Array.from(discoveredChunks).map(async (chunkUrl) => {
      try {
        const cleanUrl = chunkUrl.split("?")[0];
        const isCss = cleanUrl.endsWith(".css");
        const isJs = cleanUrl.endsWith(".js");
        const existing = await cache.match(chunkUrl, { ignoreSearch: true });
        if (existing) {
          if (isCss) {
            const cssText = await existing.clone().text();
            for (const fontAsset of extractCssStaticAssets(cssText, chunkUrl)) {
              discoveredFontAssets.add(fontAsset);
            }
          } else if (isJs) {
            const jsText = await existing.clone().text();
            for (const dynChunk of extractDynamicJsChunks(jsText)) {
              if (!discoveredChunks.has(dynChunk)) {
                discoveredDynamicChunks.add(dynChunk);
              }
            }
          }
          return;
        }
        const res = await fetch(chunkUrl, { credentials: "same-origin" });
        if (res.ok) {
          const clone = isCss || isJs ? res.clone() : null;
          await cache.put(chunkUrl, res);
          if (clone && isCss) {
            const cssText = await clone.text();
            for (const fontAsset of extractCssStaticAssets(cssText, chunkUrl)) {
              discoveredFontAssets.add(fontAsset);
            }
          } else if (clone && isJs) {
            const jsText = await clone.text();
            for (const dynChunk of extractDynamicJsChunks(jsText)) {
              if (!discoveredChunks.has(dynChunk)) {
                discoveredDynamicChunks.add(dynChunk);
              }
            }
          }
        }
      } catch {
        // Best-effort chunk precache.
      }
    })
  );

  // Cache lazy dynamic import() chunks (such as pdfjs-dist) discovered inside route bundles
  await Promise.allSettled(
    Array.from(discoveredDynamicChunks).map(async (dynUrl) => {
      try {
        const existing = await cache.match(dynUrl, { ignoreSearch: true });
        if (existing) {
          return;
        }
        const res = await fetch(dynUrl, { credentials: "same-origin" });
        if (res.ok) {
          await cache.put(dynUrl, res);
        }
      } catch {
        // Best-effort lazy chunk precache.
      }
    })
  );

  // Cache local @fontsource woff2/font files discovered inside stylesheets
  await Promise.allSettled(
    Array.from(discoveredFontAssets).map(async (fontUrl) => {
      try {
        const existing = await cache.match(fontUrl, { ignoreSearch: true });
        if (existing) {
          return;
        }
        const res = await fetch(fontUrl, { credentials: "same-origin" });
        if (res.ok) {
          await cache.put(fontUrl, res);
        }
      } catch {
        // Best-effort font precache.
      }
    })
  );
}

self.addEventListener("install", (event) => {
  event.waitUntil(
    precacheShellAndChunks().then(() => self.skipWaiting())
  );
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    (async () => {
      const keys = await caches.keys();
      await Promise.all(
        keys
          .filter((key) => key !== SHELL_CACHE && key !== WASM_CACHE)
          .map((key) => caches.delete(key))
      );
      await self.clients.claim();
    })()
  );
});

async function handleCacheFirst(request, cacheName) {
  const cache = await caches.open(cacheName);
  const cached =
    (await cache.match(request)) ||
    (await cache.match(request, { ignoreSearch: true }));
  if (cached) {
    return cached;
  }

  const networkRes = await fetch(request);
  if (networkRes && networkRes.ok) {
    await cache.put(request, networkRes.clone());
  }
  return networkRes;
}

async function handleNavigationNetworkFirst(request, pathname) {
  const cache = await caches.open(SHELL_CACHE);

  try {
    const networkRes = await fetch(request);
    if (networkRes && networkRes.ok) {
      const cloneForPath = networkRes.clone();
      await cache.put(pathname, cloneForPath);
      if (request.url !== new URL(pathname, self.location.origin).href) {
        await cache.put(request, networkRes.clone());
      }
    }
    return networkRes;
  } catch {
    const exactMatch = await cache.match(request);
    if (exactMatch) {
      return exactMatch;
    }
    const pathMatch =
      (await cache.match(pathname)) ||
      (await cache.match(pathname, { ignoreSearch: true }));
    if (pathMatch) {
      return pathMatch;
    }
    const homeFallback = await cache.match("/");
    if (homeFallback) {
      return homeFallback;
    }
    return new Response(
      "<!doctype html><html lang='en'><head><meta charset='utf-8'/><title>Dittoh Offline</title></head><body style='font-family:monospace;padding:32px;background:#f7f2ea;color:#1f1a14'><h1>Dittoh is offline</h1><p>Open Dittoh once while online to cache studio pages for offline use.</p></body></html>",
      {
        status: 503,
        headers: { "Content-Type": "text/html; charset=utf-8" },
      }
    );
  }
}

async function handleRscNetworkFirst(request, pathname) {
  const cache = await caches.open(SHELL_CACHE);
  try {
    const networkRes = await fetch(request);
    if (networkRes && networkRes.ok) {
      await cache.put(request, networkRes.clone());
    }
    return networkRes;
  } catch {
    const cached = await cache.match(request);
    if (cached) {
      return cached;
    }
    // Returning cached HTML (non-RSC content-type) tells Next.js App Router to
    // fall back to a full document navigation served from SHELL_CACHE cleanly.
    const htmlFallback =
      (await cache.match(pathname)) ||
      (await cache.match(pathname, { ignoreSearch: true }));
    if (htmlFallback) {
      return htmlFallback;
    }
    return Response.error();
  }
}

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") {
    return;
  }

  const url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  if (isExcludedPath(url.pathname)) {
    return;
  }

  // Never intercept Next.js/Turbopack worker entry scripts: responding through
  // a Service Worker strips the #params=... hash fragment from the worker's
  // self.location.href, crashing Turbopack's worker bootstrapper.
  if (
    url.pathname.includes("turbopack-worker-") ||
    ((request.destination === "worker" ||
      request.destination === "sharedworker") &&
      url.pathname.startsWith("/_next/static/"))
  ) {
    return;
  }

  if (url.pathname.startsWith("/wasm/")) {
    event.respondWith(handleCacheFirst(request, WASM_CACHE));
    return;
  }

  if (isImmutableStaticPath(url.pathname)) {
    event.respondWith(handleCacheFirst(request, SHELL_CACHE));
    return;
  }

  if (request.mode === "navigate") {
    event.respondWith(handleNavigationNetworkFirst(request, url.pathname));
    return;
  }

  if (request.headers.get("RSC") === "1" || url.searchParams.has("_rsc")) {
    event.respondWith(handleRscNetworkFirst(request, url.pathname));
    return;
  }

  event.respondWith(handleCacheFirst(request, SHELL_CACHE));
});

async function broadcastToClients(payload) {
  const allClients = await self.clients.matchAll({ includeUncontrolled: true });
  for (const client of allClients) {
    client.postMessage(payload);
  }
}

async function computeOfflineStatus() {
  const [shellCache, wasmCache] = await Promise.all([
    caches.open(SHELL_CACHE),
    caches.open(WASM_CACHE),
  ]);

  let shellCount = 0;
  for (const route of SHELL_ROUTES) {
    const match = await shellCache.match(route);
    if (match) {
      shellCount += 1;
    }
  }

  let wasmCount = 0;
  for (const asset of WASM_PACK_ASSETS) {
    const targetCache = asset.startsWith("/wasm/") ? wasmCache : shellCache;
    const match = await targetCache.match(asset);
    if (match) {
      wasmCount += 1;
    }
  }

  return {
    type: "OFFLINE_STATUS",
    shellCached: shellCount,
    shellTotal: SHELL_ROUTES.length,
    wasmCached: wasmCount,
    wasmTotal: WASM_PACK_ASSETS.length,
    shellReady: shellCount >= Math.min(4, SHELL_ROUTES.length),
    fullOfflineReady: wasmCount === WASM_PACK_ASSETS.length && shellCount >= SHELL_ROUTES.length - 1,
  };
}

self.addEventListener("message", (event) => {
  const data = event.data;
  if (!data || typeof data !== "object") {
    return;
  }

  if (data.type === "SKIP_WAITING") {
    self.skipWaiting();
    return;
  }

  if (data.type === "CHECK_OFFLINE_STATUS") {
    event.waitUntil(
      computeOfflineStatus().then((status) => {
        if (event.source && "postMessage" in event.source) {
          event.source.postMessage(status);
        } else {
          return broadcastToClients(status);
        }
      })
    );
    return;
  }

  if (data.type === "CACHE_WASM_PACK") {
    event.waitUntil(
      (async () => {
        await precacheShellAndChunks();
        const [shellCache, wasmCache] = await Promise.all([
          caches.open(SHELL_CACHE),
          caches.open(WASM_CACHE),
        ]);

        const total = WASM_PACK_ASSETS.length;
        let completed = 0;

        for (const asset of WASM_PACK_ASSETS) {
          const targetCache = asset.startsWith("/wasm/") ? wasmCache : shellCache;
          try {
            const existing = await targetCache.match(asset);
            if (!existing) {
              const res = await fetch(asset, { credentials: "same-origin" });
              if (res.ok) {
                await targetCache.put(asset, res);
              }
            }
          } catch {
            // Continue caching remaining assets; final status reflects exact count.
          }
          completed += 1;
          await broadcastToClients({
            type: "OFFLINE_PACK_PROGRESS",
            completed,
            total,
            current: asset,
          });
        }

        const status = await computeOfflineStatus();
        await broadcastToClients(status);
      })()
    );
  }
});
