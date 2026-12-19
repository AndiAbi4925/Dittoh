"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderDial } from "@/components/studio/Op1EncoderDial";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  canvasToSpecSheetPngBytes,
  downloadSpecSheetPdf,
} from "@/lib/export/spec-sheet-canvas";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { computeWcagContrast } from "@/lib/design/colour-engine";
import {
  QR_VISUAL_PRESETS,
  getQrPresetById,
  renderStylizedQrToCanvas,
  renderStylizedQrToSvg,
  toQrVisualRailItems,
  type QrEyeShape,
  type QrModuleShape,
  type QrStyleConfig,
} from "@/lib/design/qr-presets";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  canvasToPngBlob,
  copyCanvasToClipboard,
} from "@/lib/media/canvas-export";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { bundleFilesToZip, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { getToolById } from "@/lib/tools/registry";

type QrPayloadMode = "url" | "wifi" | "email" | "vcard";

const FAVICON_SIZES = [16, 32, 48, 180, 192, 512] as const;
const INITIAL_QR_PRESET = QR_VISUAL_PRESETS[1]!;

export function QrFaviconStudio() {
  const searchParams = useSearchParams();
  const initialQrPreset = useMemo(() => {
    const raw = searchParams.get("preset")?.trim().toLowerCase();
    return (raw ? getQrPresetById(raw) : undefined) ?? INITIAL_QR_PRESET;
  }, [searchParams]);

  const [tab, setTab] = useState<"qr" | "favicon">("qr");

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

  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialQrPreset.id
  );
  const [styleConfig, setStyleConfig] = useState<QrStyleConfig>({
    ...initialQrPreset.config,
  });
  const [logoBitmap, setLogoBitmap] = useState<ImageBitmap | null>(null);
  const [quality, setQuality] = useState<ExportQualityTier>("4K");
  const [exportingQr, setExportingQr] = useState(false);
  const [pressingQrPdf, setPressingQrPdf] = useState(false);
  const [copiedQr, setCopiedQr] = useState(false);
  const [exportedQrFile, setExportedQrFile] = useState<File | null>(null);

  // Favicon Generator state
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [faviconPreviews, setFaviconPreviews] = useState<
    Array<{ size: number; url: string; blob: Blob; name: string }>
  >([]);
  const [copiedHtml, setCopiedHtml] = useState(false);

  const railItems = useMemo(() => toQrVisualRailItems(), []);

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

  const applyPreset = (id: string) => {
    const found = getQrPresetById(id);
    if (!found) return;
    setSelectedPresetId(found.id);
    setStyleConfig({ ...found.config });
  };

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
    () => computeWcagContrast(styleConfig.fgHex, styleConfig.bgHex),
    [styleConfig.fgHex, styleConfig.bgHex]
  );

  const qrSvg = useMemo(() => {
    try {
      return renderStylizedQrToSvg(qrContent, styleConfig, Boolean(logoBitmap));
    } catch {
      return "";
    }
  }, [qrContent, styleConfig, logoBitmap]);

  useEffect(() => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    try {
      renderStylizedQrToCanvas(canvas, qrContent, styleConfig, 768, logoBitmap);
    } catch {
      // Ignore transient invalid payload while typing
    }
  }, [qrContent, styleConfig, logoBitmap]);

  const handleDownloadQrPng = async () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    setExportingQr(true);
    try {
      const blob = await canvasToPngBlob(canvas, quality, styleConfig.moduleShape === "square");
      if (!blob) return;
      const name = `dittoh-qr-${selectedPresetId}-${quality.toLowerCase()}.png`;
      triggerBlobDownload(blob, name);
      setExportedQrFile(new File([blob], name, { type: "image/png" }));
    } finally {
      setExportingQr(false);
    }
  };

  const handleCopyQrPng = async () => {
    const canvas = qrCanvasRef.current;
    if (!canvas) return;
    const ok = await copyCanvasToClipboard(canvas, quality);
    if (ok) {
      setCopiedQr(true);
      window.setTimeout(() => setCopiedQr(false), 1600);
    }
  };

  const qrHandoffTargets = ["image-compress", "pdf-from-image", "design-mockup"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  const handleDownloadQrSvg = () => {
    if (!qrSvg) return;
    triggerBlobDownload(
      new Blob([qrSvg], { type: "image/svg+xml;charset=utf-8" }),
      `dittoh-qr-${selectedPresetId}.svg`
    );
  };

  const buildFaviconSet = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    for (const f of favRef.current) URL.revokeObjectURL(f.url);
    setFaviconPreviews([]);
    setLogoFile(first);

    let bm: ImageBitmap;
    try {
      bm = await decodeImageBitmapResilient(first, {
        maxDimension: 2048,
        fileName: first.name,
      });
    } catch {
      return;
    }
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
        background_color: "#f7f2ea",
        theme_color: "#1f1a14",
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
      title="Stylized QR & Favicon Bundle Studio"
      description="Create scannable QR codes across 16 high-contrast visual presets with square, rounded, or dot modules, live contrast verification, and full PWA favicon packs."
    >
      <div className="space-y-6">
        <div className="inline-flex rounded-[2px] border border-[var(--rule)] bg-[var(--panel)] p-1">
          <button
            type="button"
            onClick={() => setTab("qr")}
            className={`rounded-[2px] px-4 py-1.5 font-mono text-xs transition-colors ${
              tab === "qr"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
            }`}
          >
            QR Designer (16 Presets)
          </button>
          <button
            type="button"
            onClick={() => setTab("favicon")}
            className={`rounded-[2px] px-4 py-1.5 font-mono text-xs transition-colors ${
              tab === "favicon"
                ? "bg-[var(--ink)] text-[var(--paper)]"
                : "text-[var(--muted-ink)] hover:text-[var(--ink)]"
            }`}
          >
            Favicon &amp; PWA Icons
          </button>
        </div>

        {tab === "qr" ? (
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            {/* Left Inspector */}
            <div className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-4 lg:col-span-4">
              <div className="grid grid-cols-4 gap-1">
                {(
                  [
                    { id: "url", label: "URL" },
                    { id: "wifi", label: "Wi-Fi" },
                    { id: "vcard", label: "vCard" },
                    { id: "email", label: "Email" },
                  ] as Array<{ id: QrPayloadMode; label: string }>
                ).map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => setPayloadMode(m.id)}
                    className={`rounded-[2px] border py-1.5 font-mono text-[11px] transition-colors ${
                      payloadMode === m.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                    }`}
                  >
                    {m.label}
                  </button>
                ))}
              </div>

              {payloadMode === "url" && (
                <textarea
                  rows={2}
                  value={urlText}
                  onChange={(e) => setUrlText(e.target.value)}
                  placeholder="https://dittoh.vercel.app"
                  className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-2.5 font-mono text-xs text-[var(--ink)]"
                />
              )}

              {payloadMode === "wifi" && (
                <div className="space-y-2 font-mono text-xs">
                  <input
                    type="text"
                    value={wifiSsid}
                    onChange={(e) => setWifiSsid(e.target.value)}
                    placeholder="Wi-Fi SSID"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    value={wifiPass}
                    onChange={(e) => setWifiPass(e.target.value)}
                    placeholder="Password"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                  <select
                    value={wifiSec}
                    onChange={(e) =>
                      setWifiSec(e.target.value as "WPA" | "WEP" | "nopass")
                    }
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  >
                    <option value="WPA">WPA / WPA2 / WPA3</option>
                    <option value="WEP">WEP</option>
                    <option value="nopass">Open (No Password)</option>
                  </select>
                </div>
              )}

              {payloadMode === "email" && (
                <div className="space-y-2 font-mono text-xs">
                  <input
                    type="email"
                    value={emailTo}
                    onChange={(e) => setEmailTo(e.target.value)}
                    placeholder="Recipient email"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                  <input
                    type="text"
                    value={emailSubj}
                    onChange={(e) => setEmailSubj(e.target.value)}
                    placeholder="Subject"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                </div>
              )}

              {payloadMode === "vcard" && (
                <div className="space-y-2 font-mono text-xs">
                  <input
                    type="text"
                    value={vcardName}
                    onChange={(e) => setVcardName(e.target.value)}
                    placeholder="Full Name"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                  <input
                    type="tel"
                    value={vcardPhone}
                    onChange={(e) => setVcardPhone(e.target.value)}
                    placeholder="Phone"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                  <input
                    type="email"
                    value={vcardEmail}
                    onChange={(e) => setVcardEmail(e.target.value)}
                    placeholder="Email"
                    className="w-full rounded-[4px] border border-[var(--rule)] bg-[var(--card)] px-3 py-2 text-[var(--ink)]"
                  />
                </div>
              )}

              {/* Module & Eye Geometry */}
              <div className="grid grid-cols-2 gap-3 border-t border-[var(--rule)] pt-3">
                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    Modules
                  </span>
                  <div className="grid grid-cols-3 gap-1">
                    {(["square", "rounded", "dots"] as QrModuleShape[]).map(
                      (shape) => (
                        <button
                          key={shape}
                          type="button"
                          onClick={() =>
                            setStyleConfig((prev) => ({
                              ...prev,
                              moduleShape: shape,
                            }))
                          }
                          className={`rounded-[2px] border py-1 font-mono text-[10px] capitalize ${
                            styleConfig.moduleShape === shape
                              ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                              : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                          }`}
                        >
                          {shape}
                        </button>
                      )
                    )}
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                    Finder Eyes
                  </span>
                  <div className="grid grid-cols-2 gap-1">
                    {(["sharp", "rounded"] as QrEyeShape[]).map((eye) => (
                      <button
                        key={eye}
                        type="button"
                        onClick={() =>
                          setStyleConfig((prev) => ({
                            ...prev,
                            eyeShape: eye,
                          }))
                        }
                        className={`rounded-[2px] border py-1 font-mono text-[10px] capitalize ${
                          styleConfig.eyeShape === eye
                            ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                            : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                        }`}
                      >
                        {eye}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              {/* Colors + OP-1 Margin Dial */}
              <div className="flex items-center justify-between gap-3 border-t border-[var(--rule)] pt-3">
                <div className="grid flex-1 grid-cols-3 gap-2 font-mono text-[10px] uppercase text-[var(--muted-ink)]">
                  <label className="flex flex-col gap-1">
                    <span>Ink</span>
                    <input
                      type="color"
                      value={styleConfig.fgHex}
                      onChange={(e) =>
                        setStyleConfig((prev) => ({
                          ...prev,
                          fgHex: e.target.value,
                        }))
                      }
                      className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span>Eye</span>
                    <input
                      type="color"
                      value={styleConfig.eyeAccentHex}
                      onChange={(e) =>
                        setStyleConfig((prev) => ({
                          ...prev,
                          eyeAccentHex: e.target.value,
                        }))
                      }
                      className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
                    />
                  </label>
                  <label className="flex flex-col gap-1">
                    <span>Paper</span>
                    <input
                      type="color"
                      value={styleConfig.bgHex}
                      onChange={(e) =>
                        setStyleConfig((prev) => ({
                          ...prev,
                          bgHex: e.target.value,
                        }))
                      }
                      className="h-8 w-full cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] p-0.5"
                    />
                  </label>
                </div>

                <Op1EncoderDial
                  label="MARGIN"
                  value={styleConfig.marginModules}
                  min={1}
                  max={6}
                  step={1}
                  defaultValue={2}
                  unit="m"
                  channel="orange"
                  onChange={(next) =>
                    setStyleConfig((prev) => ({
                      ...prev,
                      marginModules: next,
                    }))
                  }
                />
              </div>

              {/* Error Correction & Center Logo */}
              <div className="flex items-center justify-between border-t border-[var(--rule)] pt-3 font-mono text-xs">
                <span className="text-[var(--muted-ink)]">ECC</span>
                <div className="flex gap-1">
                  {(["L", "M", "Q", "H"] as const).map((lvl) => (
                    <button
                      key={lvl}
                      type="button"
                      onClick={() =>
                        setStyleConfig((prev) => ({ ...prev, ecc: lvl }))
                      }
                      className={`rounded-[2px] border px-2.5 py-1 text-[11px] ${
                        (logoBitmap ? "H" : styleConfig.ecc) === lvl
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule)] bg-[var(--card)] text-[var(--ink)]"
                      }`}
                    >
                      {lvl}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between border-t border-[var(--rule)] pt-3 font-mono text-xs">
                <span className="text-[var(--muted-ink)]">Center logo</span>
                <div className="flex items-center gap-2">
                  <label className="cursor-pointer rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-2.5 py-1 text-[11px] hover:border-[var(--ink)]">
                    <span>Upload PNG</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp,image/svg+xml"
                      className="sr-only"
                      onChange={async (e) => {
                        const f = e.target.files?.[0];
                        if (!f) return;
                        try {
                          const nextLogo = await decodeImageBitmapResilient(f, {
                            maxDimension: 1024,
                            fileName: f.name,
                          });
                          logoBitmap?.close();
                          setLogoBitmap(nextLogo);
                        } catch {
                          // Ignore unreadable logo drops cleanly.
                        }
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
                      className="text-[var(--highlight)] underline"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Center Artboard */}
            <div className="space-y-4 lg:col-span-5">
              <StudioPlateFrame
                plateCode="CH 03 · PLATE QR"
                title="Live Scannable Preview"
                channel="green"
                hint="Local ISO QR encoder · Verified WCAG contrast"
                readout={`ECC ${logoBitmap ? "H" : styleConfig.ecc} · ${qrContrast}:1 ${qrContrast >= 4.5 ? "SCANNABLE" : "LOW"}`}
                topActions={
                  <>
                    <span
                      className={`whitespace-nowrap rounded-[2px] px-2.5 py-0.5 font-mono text-[10.5px] font-semibold ${
                        qrContrast >= 4.5
                          ? "bg-[var(--op-green)] text-[var(--pure-white)]"
                          : "bg-[var(--highlight)] text-[var(--pure-white)]"
                      }`}
                    >
                      {qrContrast}:1 {qrContrast >= 4.5 ? "Pass" : "Low"}
                    </span>
                    <SpecSheetExportControl
                      busy={pressingQrPdf}
                      label="QR Poster PDF"
                      onExport={async (prefs: SpecSheetExportSelection) => {
                        const canvas = qrCanvasRef.current;
                        if (!canvas) return;
                        setPressingQrPdf(true);
                        try {
                          const pngBytes = await canvasToSpecSheetPngBytes(canvas);
                          await downloadSpecSheetPdf(
                            {
                              ...prefs,
                              plateCode: `CH 03 | QR ${payloadMode.toUpperCase()}`,
                              studioName: "QR & Brand Asset Suite",
                              title:
                                payloadMode === "url"
                                  ? urlText || "Scannable QR Poster"
                                  : `QR Code (${payloadMode.toUpperCase()})`,
                              subtitle: `ECC ${logoBitmap ? "H" : styleConfig.ecc} | Contrast ${qrContrast}:1 | Module ${styleConfig.moduleShape}`,
                              pngBytes,
                              meta: [
                                { label: "Payload Type", value: payloadMode.toUpperCase() },
                                { label: "Error Correction", value: `Level ${logoBitmap ? "H" : styleConfig.ecc}` },
                                { label: "Contrast Ratio", value: `${qrContrast}:1 (${qrContrast >= 4.5 ? "Scannable" : "Check ink"})` },
                                { label: "Quiet Margin", value: `${styleConfig.marginModules} modules` },
                              ],
                              swatches: [
                                { label: "Ink", hex: styleConfig.fgHex },
                                { label: "Eye", hex: styleConfig.eyeAccentHex },
                                { label: "Paper", hex: styleConfig.bgHex },
                              ],
                            },
                            `dittoh-qr-${payloadMode}`
                          );
                        } finally {
                          setPressingQrPdf(false);
                        }
                      }}
                    />
                  </>
                }
                footer={
                  <div className="flex flex-col items-center gap-3">
                    <BottomExportDock
                      primaryLabel={`Download ${quality} PNG`}
                      onDownload={handleDownloadQrPng}
                      downloading={exportingQr}
                      onCopy={handleCopyQrPng}
                      copied={copiedQr}
                      quality={quality}
                      onQualityChange={setQuality}
                      handoffFiles={exportedQrFile ? [exportedQrFile] : []}
                      sourceToolId="design-assets"
                      handoffTargets={qrHandoffTargets}
                    />
                    <button
                      type="button"
                      onClick={handleDownloadQrSvg}
                      className="font-mono text-[11px] font-medium text-[var(--muted-ink)] underline underline-offset-4 hover:text-[var(--ink)]"
                    >
                      Download Vector SVG
                    </button>
                  </div>
                }
              >
                <div className="flex justify-center rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-6">
                  <canvas
                    ref={qrCanvasRef}
                    data-theme-preserve="true"
                    className="h-64 w-64 rounded-[4px] border border-[var(--rule)] shadow-[0_6px_18px_rgba(31,26,20,0.08)]"
                  />
                </div>
              </StudioPlateFrame>
            </div>

            {/* Right: 16 Visual QR Presets */}
            <div className="lg:col-span-3">
              <VisualPresetRail
                title="QR Styles"
                presets={railItems}
                selectedId={selectedPresetId}
                onSelect={applyPreset}
                scrollable
              />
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
              <div className="space-y-5 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <span className="font-mono text-xs font-medium uppercase text-[var(--ink)]">
                    Generated 6 Sizes + manifest.webmanifest
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDownloadFaviconZip()}
                    className="dittoh-btn rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight)] px-4 py-2 font-mono text-xs font-semibold text-[var(--pure-white)] hover:opacity-90"
                  >
                    Download Complete ZIP Bundle
                  </button>
                </div>

                <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
                  {faviconPreviews.map((item) => (
                    <div
                      key={item.size}
                      className="flex flex-col items-center gap-2 rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-3"
                    >
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-12 w-12 rounded-[4px] border border-[var(--rule)] bg-[#ffffff] object-contain"
                      />
                      <span className="font-mono text-[10px] text-[var(--ink)]">
                        {item.size}x{item.size}
                      </span>
                    </div>
                  ))}
                </div>

                <div className="space-y-2 border-t border-[var(--rule)] pt-4">
                  <div className="flex items-center justify-between font-mono text-xs">
                    <span>HTML Head Tags</span>
                    <button
                      type="button"
                      onClick={() => {
                        void navigator.clipboard?.writeText(htmlSnippet);
                        setCopiedHtml(true);
                        window.setTimeout(() => setCopiedHtml(false), 1500);
                      }}
                      className="text-[var(--highlight)] underline"
                    >
                      {copiedHtml ? "Copied" : "Copy HTML"}
                    </button>
                  </div>
                  <pre className="overflow-x-auto rounded-[4px] border border-[var(--rule)] bg-[var(--panel)] p-3 font-mono text-[11px] text-[var(--ink)]">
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
