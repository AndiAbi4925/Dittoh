"use client";

import QRCode from "qrcode";
import { useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { computeWcagContrast } from "@/lib/design/colour-engine";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { bundleFilesToZip, sanitizePdfStem } from "@/lib/pdf/pdf-operations";

type QrPayloadMode = "url" | "wifi" | "email" | "vcard";

const FAVICON_SIZES = [16, 32, 48, 180, 192, 512] as const;

export function QrFaviconStudio() {
  const [tab, setTab] = useState<"qr" | "favicon">("qr");

  // QR Designer state
  const qrCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const [payloadMode, setPayloadMode] = useState<QrPayloadMode>("url");
  const [urlText, setUrlText] = useState("https://dittoh.vercel.app");
  const [wifiSsid, setWifiSsid] = useState("StudioWiFi");
  const [wifiPass, setWifiPass] = useState("");
  const [wifiSec, setWifiSec] = useState<"WPA" | "WEP" | "nopass">("WPA");
  const [emailTo, setEmailTo] = useState("contact@dittoh.app");
  const [emailSubj, setEmailSubj] = useState("Hello from Dittoh");
  const [vcardName, setVcardName] = useState("Dittoh Studio");
  const [vcardPhone, setVcardPhone] = useState("");
  const [vcardEmail, setVcardEmail] = useState("contact@dittoh.app");

  const [fgHex, setFgHex] = useState("#000000");
  const [bgHex, setBgHex] = useState("#ffffff");
  const [ecc, setEcc] = useState<"L" | "M" | "Q" | "H">("M");
  const [logoBitmap, setLogoBitmap] = useState<ImageBitmap | null>(null);
  const [qrSvg, setQrSvg] = useState<string>("");

  // Favicon Generator state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconPreviews, setFaviconPreviews] = useState<
    Array<{ size: number; url: string; blob: Blob; name: string }>
  >([]);
  const [copiedHtml, setCopiedHtml] = useState(false);

  const favRef = useRef(faviconPreviews);
  useEffect(() => {
    favRef.current = faviconPreviews;
  }, [faviconPreviews]);

  useEffect(() => {
    return () => {
      logoBitmap?.close();
      for (const f of favRef.current) URL.revokeObjectURL(f.url);
    };
  }, [logoBitmap]);

  const qrContent = useMemo(() => {
    if (payloadMode === "wifi") {
      return `WIFI:T:${wifiSec};S:${wifiSsid};P:${wifiPass};;`;
    }
    if (payloadMode === "email") {
      return `mailto:${emailTo}?subject=${encodeURIComponent(emailSubj)}`;
    }
    if (payloadMode === "vcard") {
      return `BEGIN:VCARD\nVERSION:3.0\nFN:${vcardName}\nTEL:${vcardPhone}\nEMAIL:${vcardEmail}\nEND:VCARD`;
    }
    return urlText.trim() || "https://dittoh.vercel.app";
  }, [
    payloadMode,
    urlText,
    wifiSec,
    wifiSsid,
    wifiPass,
    emailTo,
    emailSubj,
    vcardName,
    vcardPhone,
    vcardEmail,
  ]);

  const qrContrast = useMemo(
    () => computeWcagContrast(fgHex, bgHex),
    [fgHex, bgHex]
  );

  useEffect(() => {
    let cancelled = false;
    const renderQr = async () => {
      try {
        const svgStr = await QRCode.toString(qrContent, {
          type: "svg",
          errorCorrectionLevel: logoBitmap ? "H" : ecc,
          margin: 2,
          color: { dark: fgHex, light: bgHex },
        });
        if (!cancelled) setQrSvg(svgStr);

        const canvas = qrCanvasRef.current;
        if (!canvas) return;
        await QRCode.toCanvas(canvas, qrContent, {
          width: 512,
          margin: 2,
          errorCorrectionLevel: logoBitmap ? "H" : ecc,
          color: { dark: fgHex, light: bgHex },
        });
        if (logoBitmap) {
          const ctx = canvas.getContext("2d");
          if (ctx) {
            const box = Math.round(canvas.width * 0.22);
            const x = Math.round((canvas.width - box) / 2);
            const y = Math.round((canvas.height - box) / 2);
            ctx.fillStyle = bgHex;
            ctx.fillRect(x - 8, y - 8, box + 16, box + 16);
            ctx.drawImage(logoBitmap, x, y, box, box);
          }
        }
      } catch {
        // Ignore transient invalid input
      }
    };
    void renderQr();
    return () => {
      cancelled = true;
    };
  }, [qrContent, fgHex, bgHex, ecc, logoBitmap]);

  const handleDownloadQrPng = async () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png")
    );
    if (!blob) return;
    triggerBlobDownload(blob, "dittoh-qr-code.png");
  };

  const handleDownloadQrSvg = () => {
    if (!qrSvg) return;
    triggerBlobDownload(
      new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" }),
      "dittoh-qr-code.svg"
    );
  };

  const buildFaviconSet = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    for (const f of favRef.current) URL.revokeObjectURL(f.url);
    setFaviconPreviews([]);
    setLogoFile(first);

    const bm = await createImageBitmap(first);
    const out: Array<{ size: number; url: string; blob: Blob; name: string }> =
      [];

    for (const size of FAVICON_SIZES) {
      const c = document.createElement("canvas");
      c.width = size;
      c.height = size;
      const ctx = c.getContext("2d");
      if (!ctx) continue;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";
      const scale = Math.min(size / bm.width, size / bm.height);
      const dw = bm.width * scale;
      const dh = bm.height * scale;
      ctx.drawImage(bm, (size - dw) / 2, (size - dh) / 2, dw, dh);
      const blob = await new Promise<Blob>((resolve, reject) =>
        c.toBlob(
          (b) => (b ? resolve(b) : reject(new Error("Icon render failed"))),
          "image/png"
        )
      );
      const name =
        size === 180
          ? "apple-touch-icon.png"
          : size === 192 || size === 512
            ? `pwa-icon-${size}.png`
            : `favicon-${size}x${size}.png`;
      out.push({ size, blob, url: URL.createObjectURL(blob), name });
      c.width = 0;
      c.height = 0;
    }

    bm.close();
    setFaviconPreviews(out);
  };

  const handleDownloadFaviconZip = async () => {
    if (faviconPreviews.length === 0 || !logoFile) return;
    const manifestJson = JSON.stringify(
      {
        name: sanitizePdfStem(logoFile.name, "My App"),
        short_name: sanitizePdfStem(logoFile.name, "App"),
        display: "standalone",
        background_color: "#ffffff",
        theme_color: "#000000",
        icons: [
          { src: "/pwa-icon-192.png", sizes: "192x192", type: "image/png" },
          { src: "/pwa-icon-512.png", sizes: "512x512", type: "image/png" },
        ],
      },
      null,
      2
    );

    const zip = await bundleFilesToZip([
      ...faviconPreviews.map((f) => ({ name: f.name, data: f.blob })),
      {
        name: "manifest.webmanifest",
        data: new TextEncoder().encode(manifestJson),
      },
    ]);
    triggerBlobDownload(
      zip,
      `${sanitizePdfStem(logoFile.name, "dittoh")}-favicon-pack.zip`
    );
  };

  const htmlSnippet = `<link rel="icon" type="image/png" sizes="32x32" href="/favicon-32x32.png" />\n<link rel="icon" type="image/png" sizes="16x16" href="/favicon-16x16.png" />\n<link rel="apple-touch-icon" sizes="180x180" href="/apple-touch-icon.png" />\n<link rel="manifest" href="/manifest.webmanifest" />`;

  return (
    <StudioShell
      toolId="design-assets"
      sectionLabel="Design Studio"
      sectionHref="/tools"
      title="QR Code & Favicon Icon Bundle Studio"
      description="Design scannable Swiss QR codes (URL, Wi-Fi, vCard, Email) with contrast checks and SVG/PNG exports, or generate complete Favicon & PWA icon bundles."
    >
      <div className="space-y-6">
        <div className="grid max-w-md grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab("qr")}
            className={`dittoh-btn border py-2.5 font-mono text-xs ${
              tab === "qr"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
            }`}
          >
            QR Code Designer
          </button>
          <button
            type="button"
            onClick={() => setTab("favicon")}
            className={`dittoh-btn border py-2.5 font-mono text-xs ${
              tab === "favicon"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
            }`}
          >
            Favicon &amp; PWA Icons
          </button>
        </div>

        {tab === "qr" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 lg:col-span-6">
              <div className="grid grid-cols-4 gap-1.5">
                {(
                  [
                    { id: "url", label: "URL / Text" },
                    { id: "wifi", label: "Wi-Fi" },
                    { id: "vcard", label: "vCard" },
                    { id: "email", label: "Email" },
                  ] as Array<{ id: QrPayloadMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayloadMode(m.id)}
                    className={`border py-1.5 font-mono text-[11px] ${
                      payloadMode === m.id
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {payloadMode === "url" && (
                <textarea
                  rows={3}
                  value={urlText}
                  onChange={(e) => setUrlText(e.target.value)}
                  placeholder="https://dittoh.vercel.app"
                  className="w-full border border-[#d4d4d4] p-2.5 font-mono text-xs"
                />
              )}

              {payloadMode === "wifi" && (
                <div className="space-y-2.5 font-mono text-xs">
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="Wi-Fi Network Name (SSID)"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    placeholder="Password"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                  <select
                    value={wifiSec}
                    onChange={(e) =>
                      setWifiSec(e.target.value as "WPA" | "WEP" | "nopass")
                    }
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </div>
              )}

              {payloadMode === "email" && (
                <div className="space-y-2.5 font-mono text-xs">
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="Recipient email"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                  <input
                    type="text"
                    value={emailSubj}
                    onChange={(e) => setEmailSubj(e.target.value)}
                    placeholder="Subject"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                </div>
              )}

              {payloadMode === "vcard" && (
                <div className="space-y-2.5 font-mono text-xs">
                  <input
                    type="text"
                    value={vcardName}
                    onChange={(e) => setVcardName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                  <input
                    type="tel"
                    value={vcardPhone}
                    onChange={(e) => setVcardPhone(e.target.value)}
                    placeholder="Phone"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                  <input
                    type="email"
                    value={vcardEmail}
                    onChange={(e) => setVcardEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full border border-[#d4d4d4] px-3 py-2"
                  />
                </div>
              )}

              <div className="grid grid-cols-2 gap-3 border-t border-[#e5e5e5] pt-3 font-mono text-xs">
                <label className="flex items-center justify-between border border-[#d4d4d4] px-2.5 py-2">
                  <span>Modules</span>
                  <input
                    type="color"
                    value={fgHex}
                    onChange={(e) => setFgHex(e.target.value)}
                    className="h-6 w-8"
                  />
                </label>
                <label className="flex items-center justify-between border border-[#d4d4d4] px-2.5 py-2">
                  <span>Background</span>
                  <input
                    type="color"
                    value={bgHex}
                    onChange={(e) => setBgHex(e.target.value)}
                    className="h-6 w-8"
                  />
                </label>
              </div>

              <div className="flex items-center justify-between font-mono text-xs">
                <span>Error correction</span>
                <div className="flex gap-1">
                  {(["L", "M", "Q", "H"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() => setEcc(lvl)}
                      className={`border px-2.5 py-1 ${
                        (logoBitmap ? "H" : ecc) === lvl
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[#e5e5e5] pt-3 font-mono text-xs">
                <span>Center logo (optional)</span>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer border border-[#d4d4d4] bg-[#f4f4f4] px-2.5 py-1 hover:border-[#000000]">
                    <span>Upload PNG</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        logoBitmap?.close();
                        setLogoBitmap(await createImageBitmap(f));
                        e.target.value = "";
                      }}
                    />
                  </label>
                  {logoBitmap && (
                    <button
                      type="button"
                      onClick={() => {
                        logoBitmap.close();
                        setLogoBitmap(null);
                      }}
                      className="text-[#d71921] underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-5 lg:col-span-6">
              <div className="flex items-center justify-between font-mono text-xs">
                <span>Live QR Preview</span>
                <span
                  className={`px-2 py-0.5 ${
                    qrContrast >= 4.5
                      ? "bg-[#000000] text-[#ffffff]"
                      : "bg-[#d71921] text-[#ffffff]"
                  }`}
                >
                  Contrast {qrContrast}:1{" "}
                  {qrContrast >= 4.5 ? "(Scannable)" : "(Low Contrast)"}
                </span>
              </div>

              <div className="flex justify-center border border-[#d4d4d4] bg-[#ffffff] p-4">
                <canvas
                  ref={qrCanvasRef}
                  data-theme-preserve="true"
                  className="h-64 w-64 border border-[#e5e5e5]"
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => void handleDownloadQrPng()}
                  className="dittoh-btn border border-[#000000] bg-[#000000] py-2.5 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                >
                  Download PNG (512px)
                </button>
                <button
                  type="button"
                  onClick={handleDownloadQrSvg}
                  className="dittoh-btn border border-[#000000] bg-[#ffffff] py-2.5 font-mono text-xs text-[#000000] hover:bg-[#f4f4f4]"
                >
                  Download Vector SVG
                </button>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <PdfDropzone
              accept="image/png,image/jpeg,image/webp,image/svg+xml"
              label={
                logoFile
                  ? `Generating icon suite from: ${logoFile.name}`
                  : "Drop a square logo (PNG, SVG, JPG, or WebP)"
              }
              hint="Builds 16, 32, 48, 180 Apple Touch, 192 & 512 PWA PNGs + manifest.webmanifest"
              buttonLabel={logoFile ? "Replace Logo" : "Choose Logo"}
              onFiles={(files) => void buildFaviconSet(files)}
            />

            {faviconPreviews.length > 0 && (
              <div className="space-y-5 rounded-[2px] border border-[#000000] bg-[#ffffff] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium uppercase">
                    Generated 6 Sizes + manifest.webmanifest
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDownloadFaviconZip()}
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-4 py-2 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                  >
                    Download Complete ZIP Bundle
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {faviconPreviews.map((item) => (
                    <div
                      key={item.size}
                      className="flex flex-col items-center gap-2 border border-[#e5e5e5] bg-[#f4f4f4] p-3"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-12 w-12 border border-[#d4d4d4] bg-[#ffffff] object-contain"
                      />
                      <span className="font-mono text-[10px] text-[#000000]">
                        {item.size}x{item.size}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-[#e5e5e5] pt-4">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span>HTML Head Tags</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(htmlSnippet);
                        setCopiedHtml(true);
                        window.setTimeout(() => setCopiedHtml(false), 1500);
                      }}
                      className="underline"
                    >
                      {copiedHtml ? "Copied!" : "Copy HTML"}
                    </button>
                  </div>
                  <pre className="overflow-x-auto border border-[#d4d4d4] bg-[#f4f4f4] p-3 font-mono text-[11px] text-[#000000]">
                    {htmlSnippet}
                  </pre>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
