"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { motion } from "motion/react";
import { useEffect, useMemo, useState } from "react";
import { AnimateReplayPill } from "@/components/studio/AnimateReplayPill";
import { StickerRibbon } from "@/components/design/StickerRibbon";
import { AsciiExportPanel } from "@/components/studio/AsciiExportPanel";
import { AsciiMotionPanel } from "@/components/studio/AsciiMotionPanel";
import { AsciiPreviewCanvas } from "@/components/studio/AsciiPreviewCanvas";
import { BottomExportDock } from "@/components/studio/BottomExportDock";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { VisualPresetRail } from "@/components/studio/VisualPresetRail";
import {
  exportAsciiAsAnsi,
  exportAsciiAsHtml,
  exportAsciiAsJpgBlob,
  exportAsciiAsMarkdown,
  exportAsciiAsPngBlob,
  exportAsciiAsReactComponent,
  exportAsciiAsSvg,
  exportAsciiAsTxt,
  sanitizeDownloadFilename,
} from "@/lib/ascii/exporters";
import {
  ASCII_PALETTES,
  DEFAULT_ASCII_EFFECTS,
  DEFAULT_ASCII_SETTINGS,
} from "@/lib/ascii/presets";
import type {
  AsciiConversionSettings,
  AsciiEffectsConfig,
  AsciiExportFormat,
} from "@/lib/ascii/types";
import type { ExportQualityTier } from "@/lib/design/tokens-v4";
import {
  copyTextToClipboard,
  qualityTierToMaxEdge,
} from "@/lib/media/canvas-export";
import {
  BANNER_FONTS,
  BANNER_PRESET_PHRASES,
  type BannerAlign,
  type BannerBorderStyle,
  type BannerRenderSettings,
  DEFAULT_BANNER_SETTINGS,
  renderTextBannerToAsciiGrid,
} from "@/lib/text/banner-engine";
import {
  applyBannerVisualPreset,
  getBannerVisualPresetById,
  toBannerVisualRailItems,
} from "@/lib/text/banner-visual-presets";

const EASE: [number, number, number, number] = [0.16, 1, 0.3, 1];

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

function triggerBlobDownload(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = name;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function TextBannerWorkspace() {
  const searchParams = useSearchParams();
  const initialPreset = useMemo(() => {
    const raw = searchParams.get("preset")?.trim().toLowerCase();
    return (
      (raw ? getBannerVisualPresetById(raw) : undefined) ??
      getBannerVisualPresetById("op1-shadow")
    );
  }, [searchParams]);

  const [banner, setBanner] = useState<BannerRenderSettings>(() =>
    initialPreset
      ? applyBannerVisualPreset(DEFAULT_BANNER_SETTINGS, initialPreset)
      : DEFAULT_BANNER_SETTINGS
  );
  const [selectedPresetId, setSelectedPresetId] = useState<string>(
    initialPreset?.id ?? "op1-shadow"
  );
  const [effects, setEffects] = useState<AsciiEffectsConfig>(() => ({
    ...DEFAULT_ASCII_EFFECTS,
    ...(initialPreset?.effects ?? {}),
  }));
  const [isAnimating, setIsAnimating] = useState<boolean>(false);
  const [animStep, setAnimStep] = useState<number>(0);
  const [exportQuality, setExportQuality] = useState<ExportQualityTier>("2K");
  const [exportWidthPx, setExportWidthPx] = useState<number>(
    qualityTierToMaxEdge("2K")
  );
  const [isExporting, setIsExporting] = useState<AsciiExportFormat | null>(null);
  const [copiedAscii, setCopiedAscii] = useState<boolean>(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const railPresets = useMemo(() => toBannerVisualRailItems(), []);

  const handleQualityChange = (tier: ExportQualityTier) => {
    setExportQuality(tier);
    setExportWidthPx(qualityTierToMaxEdge(tier));
  };

  const handleCopyAscii = async () => {
    const plainGrid = renderTextBannerToAsciiGrid(banner);
    const ok = await copyTextToClipboard(exportAsciiAsTxt(plainGrid));
    if (ok) {
      setCopiedAscii(true);
      setExportNotice("Copied plain-text ASCII banner to clipboard.");
      window.setTimeout(() => setCopiedAscii(false), 1800);
    } else {
      setExportNotice("Clipboard copy blocked by browser permissions.");
    }
  };

  useEffect(() => {
    if (!isAnimating) {
      return;
    }
    const timer = window.setInterval(() => {
      setAnimStep((prev) => prev + 1);
    }, 140);
    return () => window.clearInterval(timer);
  }, [isAnimating]);

  const patchBanner = (partial: Partial<BannerRenderSettings>) => {
    setBanner((prev) => ({ ...prev, ...partial }));
  };

  const handleSelectVisualPreset = (presetId: string) => {
    const preset = getBannerVisualPresetById(presetId);
    if (!preset) {
      return;
    }
    setSelectedPresetId(preset.id);
    setBanner((prev) => applyBannerVisualPreset(prev, preset));
    setEffects((prev) => ({
      ...prev,
      ...preset.effects,
    }));
  };

  const grid = useMemo(() => {
    if (!isAnimating) {
      return renderTextBannerToAsciiGrid(banner);
    }
    const cleanText = banner.text.trim() || "DITTOH";
    const totalLen = Math.max(1, cleanText.length);
    const phase = animStep % (totalLen + 4);
    const visibleCount = Math.min(totalLen, Math.max(1, phase + 1));
    const animatedText = cleanText.slice(0, visibleCount);
    return renderTextBannerToAsciiGrid({ ...banner, text: animatedText });
  }, [animStep, banner, isAnimating]);

  const previewSettings = useMemo<AsciiConversionSettings>(
    () => ({
      ...DEFAULT_ASCII_SETTINGS,
      transparentBackground: banner.transparentBackground,
      paletteId: banner.paletteId,
      fontSizePx: 14,
      characterSpacingPx: 0,
      effects,
    }),
    [banner.paletteId, banner.transparentBackground, effects]
  );

  const slugName = useMemo(
    () => sanitizeDownloadFilename(banner.text.split("\n")[0] ?? "dittoh", "dittoh-banner"),
    [banner.text]
  );

  const handleExport = async (format: AsciiExportFormat) => {
    setIsExporting(format);
    setExportNotice(null);
    try {
      const exportConfig = {
        targetWidthPx: exportWidthPx,
        fontSizePx: 14,
        characterSpacingPx: 0,
      };
      const rasterExtras = { effects };
      let blob: Blob;
      let outName: string;

      switch (format) {
        case "png":
          blob = await exportAsciiAsPngBlob(grid, exportConfig, rasterExtras);
          outName = `${slugName}-banner.png`;
          break;
        case "jpg":
          blob = await exportAsciiAsJpgBlob(grid, exportConfig, rasterExtras);
          outName = `${slugName}-banner.jpg`;
          break;
        case "txt":
          blob = new Blob([exportAsciiAsTxt(grid)], {
            type: "text/plain;charset=utf-8",
          });
          outName = `${slugName}-banner.txt`;
          break;
        case "md":
          blob = new Blob([exportAsciiAsMarkdown(grid, banner.text.trim())], {
            type: "text/markdown;charset=utf-8",
          });
          outName = `${slugName}-banner.md`;
          break;
        case "svg":
          blob = new Blob([exportAsciiAsSvg(grid, exportConfig)], {
            type: "image/svg+xml;charset=utf-8",
          });
          outName = `${slugName}-banner.svg`;
          break;
        case "html":
          blob = new Blob(
            [exportAsciiAsHtml(grid, banner.text.trim(), exportConfig)],
            { type: "text/html;charset=utf-8" }
          );
          outName = `${slugName}-banner.html`;
          break;
        case "ansi":
          blob = new Blob([exportAsciiAsAnsi(grid)], {
            type: "text/plain;charset=utf-8",
          });
          outName = `${slugName}-banner.ans`;
          break;
        case "react":
          blob = new Blob(
            [exportAsciiAsReactComponent(grid, banner.text.trim(), exportConfig)],
            { type: "text/plain;charset=utf-8" }
          );
          outName = `${slugName}-banner.tsx`;
          break;
      }

      triggerBlobDownload(blob, outName);
      setExportNotice(`Saved ${outName} (${formatBytes(blob.size)})`);
    } catch (err) {
      setExportNotice(
        err instanceof Error ? err.message : "Could not create banner file."
      );
    } finally {
      setIsExporting(null);
    }
  };

  const handleRandomPhrase = () => {
    const others = BANNER_PRESET_PHRASES.filter((p) => p !== banner.text.trim().toUpperCase());
    const next = others[Math.floor(Math.random() * others.length)] ?? "DITTOH";
    patchBanner({ text: next });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.24, ease: EASE }}
      className="mx-auto max-w-6xl space-y-6"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--rule)] pb-5">
        <div className="space-y-2.5">
          <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--highlight)]">
            CH 01 / TEXT BANNER STUDIO
          </p>
          <StickerRibbon as="h1" channel="orange" size="sm" tiltDeg={-1.2}>
            Text to ASCII Banner
          </StickerRibbon>
          <p className="text-sm text-[var(--muted-ink)]">
            Build crisp README headers, terminal wordmarks, and animated ASCII titles with 8 local bitmap fonts.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/convert/photo"
            className="rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            Photo Studio
          </Link>
          <Link
            href="/video"
            className="rounded-[2px] border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 text-xs font-medium text-[var(--ink)] transition-colors hover:border-[var(--ink)]"
          >
            Video Studio
          </Link>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-5">
          <VisualPresetRail
            title="Banner Styles"
            presets={railPresets}
            selectedId={selectedPresetId}
            onSelect={handleSelectVisualPreset}
            columns={2}
          />
          <Op1EncoderStrip
            heading="Banner Encoders"
            dials={[
              {
                label: "SPACE",
                channel: "orange",
                value: banner.letterSpacing,
                min: 0,
                max: 3,
                step: 1,
                defaultValue: 1,
                unit: "c",
                onChange: (next) => patchBanner({ letterSpacing: next }),
              },
              {
                label: "SCAN",
                channel: "blue",
                value: effects.scanlines,
                min: 0,
                max: 100,
                step: 5,
                defaultValue: 0,
                unit: "%",
                onChange: (next) =>
                  setEffects((prev) => ({ ...prev, scanlines: next })),
              },
              {
                label: "GLOW",
                channel: "green",
                value: effects.glow,
                min: 0,
                max: 100,
                step: 5,
                defaultValue: 0,
                unit: "%",
                onChange: (next) =>
                  setEffects((prev) => ({ ...prev, glow: next })),
              },
              {
                label: "GRAIN",
                channel: "ochre",
                value: effects.grain,
                min: 0,
                max: 100,
                step: 5,
                defaultValue: 0,
                unit: "%",
                onChange: (next) =>
                  setEffects((prev) => ({ ...prev, grain: next })),
              },
            ]}
          />
          <div className="space-y-5 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <label
                  htmlFor="banner-text-input"
                  className="text-xs font-medium text-[#000000]"
                >
                  Banner text (up to 3 lines)
                </label>
                <button
                  type="button"
                  onClick={handleRandomPhrase}
                  className="font-mono text-[11px] text-[#d71921] underline"
                >
                  Random phrase
                </button>
              </div>
              <textarea
                id="banner-text-input"
                rows={2}
                maxLength={76}
                value={banner.text}
                onChange={(e) => patchBanner({ text: e.target.value })}
                placeholder="Type your headline..."
                className="w-full border border-[#d4d4d4] bg-[#ffffff] px-3 py-2.5 font-mono text-sm text-[#000000] focus:border-[#000000]"
              />
              <div className="flex flex-wrap gap-1.5">
                {BANNER_PRESET_PHRASES.slice(0, 4).map((phrase) => (
                  <button
                    key={phrase}
                    type="button"
                    onClick={() => patchBanner({ text: phrase })}
                    className="dittoh-btn border border-[#d4d4d4] bg-[#f4f4f4] px-2 py-1 font-mono text-[10px] text-[#000000] hover:border-[#000000]"
                  >
                    {phrase}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#000000]">
                Banner font (8 bundled styles)
              </span>
              <div className="grid grid-cols-2 gap-1.5">
                {BANNER_FONTS.map((font) => {
                  const active = banner.fontId === font.id;
                  return (
                    <button
                      key={font.id}
                      type="button"
                      title={font.tagline}
                      aria-pressed={active}
                      onClick={() => patchBanner({ fontId: font.id })}
                      className={`dittoh-btn border px-2.5 py-2 text-left font-mono text-[11px] ${
                        active
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                      }`}
                    >
                      {font.label}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#000000]">
                  Alignment
                </span>
                <div className="grid grid-cols-3 gap-1">
                  {(["left", "center", "right"] as BannerAlign[]).map((al) => (
                    <button
                      key={al}
                      type="button"
                      aria-pressed={banner.align === al}
                      onClick={() => patchBanner({ align: al })}
                      className={`dittoh-btn border px-2 py-1.5 font-mono text-[10px] ${
                        banner.align === al
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {al}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block text-xs font-medium text-[#000000]">
                  Frame border
                </span>
                <div className="grid grid-cols-2 gap-1">
                  {(["none", "single", "double", "ascii"] as BannerBorderStyle[]).map(
                    (b) => (
                      <button
                        key={b}
                        type="button"
                        aria-pressed={banner.border === b}
                        onClick={() => patchBanner({ border: b })}
                        className={`dittoh-btn border px-2 py-1 font-mono text-[10px] ${
                          banner.border === b
                            ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                            : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                        }`}
                      >
                        {b}
                      </button>
                    )
                  )}
                </div>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex justify-between text-xs">
                <label htmlFor="banner-letter-spacing" className="font-medium">
                  Letter spacing
                </label>
                <span className="font-mono text-[#525252]">
                  {banner.letterSpacing} col
                </span>
              </div>
              <input
                id="banner-letter-spacing"
                type="range"
                min={0}
                max={3}
                step={1}
                value={banner.letterSpacing}
                onChange={(e) =>
                  patchBanner({ letterSpacing: Number(e.target.value) })
                }
                className="w-full accent-[#d71921]"
              />
            </div>

            <div className="space-y-2">
              <span className="block text-xs font-medium text-[#000000]">
                Palette
              </span>
              <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                {ASCII_PALETTES.map((pal) => {
                  const active = banner.paletteId === pal.id;
                  return (
                    <button
                      key={pal.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => patchBanner({ paletteId: pal.id })}
                      className={`dittoh-btn flex flex-col items-start gap-1 border px-2 py-1.5 text-left ${
                        active
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                      }`}
                    >
                      <span className="truncate font-mono text-[10px]">
                        {pal.label}
                      </span>
                      <span className="flex w-full gap-0.5" aria-hidden="true">
                        {pal.swatches.map((hex, i) => (
                          <span
                            key={`${pal.id}-${i}`}
                            data-theme-preserve="true"
                            className="h-1.5 flex-1 border border-black/15"
                            style={{ backgroundColor: hex }}
                          />
                        ))}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3 border-t border-[#e5e5e5] pt-4">
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="banner-scanlines">CRT scanlines</label>
                  <span className="font-mono">{effects.scanlines}%</span>
                </div>
                <input
                  id="banner-scanlines"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={effects.scanlines}
                  onChange={(e) =>
                    setEffects((prev) => ({
                      ...prev,
                      scanlines: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#d71921]"
                />
              </div>
              <div className="space-y-1">
                <div className="flex justify-between text-xs">
                  <label htmlFor="banner-glow">Phosphor glow</label>
                  <span className="font-mono">{effects.glow}%</span>
                </div>
                <input
                  id="banner-glow"
                  type="range"
                  min={0}
                  max={100}
                  step={5}
                  value={effects.glow}
                  onChange={(e) =>
                    setEffects((prev) => ({
                      ...prev,
                      glow: Number(e.target.value),
                    }))
                  }
                  className="w-full accent-[#d71921]"
                />
              </div>
            </div>

            <label className="flex cursor-pointer items-center justify-between border border-[#e5e5e5] bg-[#f4f4f4] px-3 py-2.5">
              <span className="text-xs text-[#000000]">Transparent background</span>
              <input
                type="checkbox"
                checked={banner.transparentBackground}
                onChange={(e) =>
                  patchBanner({ transparentBackground: e.target.checked })
                }
                className="h-4 w-4 accent-[#d71921]"
              />
            </label>
          </div>
        </div>

        <div className="space-y-6 lg:col-span-7">
          <div className="relative">
            <div className="mb-3 flex items-center justify-between gap-2">
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--muted-ink)]">
                Live Preview · {grid.columns} x {grid.rows} cells
              </span>
              <AnimateReplayPill
                playing={isAnimating}
                onToggle={() => setIsAnimating((prev) => !prev)}
                idleLabel="Animate Typewriter"
                playingLabel="Looping"
              />
            </div>
            <AsciiPreviewCanvas
              grid={grid}
              settings={previewSettings}
              isRendering={false}
              fileName={`${slugName}.txt`}
              exportWidthPx={exportWidthPx}
              enableContextFrames
            />
            <div className="mt-4 flex justify-center">
              <BottomExportDock
                primaryLabel={`Download ${exportQuality} PNG`}
                onDownload={() => handleExport("png")}
                downloading={isExporting === "png"}
                onCopy={handleCopyAscii}
                copyLabel="Copy ASCII"
                copied={copiedAscii}
                quality={exportQuality}
                onQualityChange={handleQualityChange}
              />
            </div>
          </div>

          <AsciiExportPanel
            grid={grid}
            settings={previewSettings}
            exportWidthPx={exportWidthPx}
            onChangeExportWidthPx={setExportWidthPx}
            onExport={handleExport}
            isExporting={isExporting}
            exportNotice={exportNotice}
          />

          <AsciiMotionPanel
            grid={grid}
            fileName={slugName}
            fontSizePx={14}
            characterSpacingPx={0}
            ramp={[" ", "·", "░", "▒", "▓", "█"]}
            effects={effects}
          />
        </div>
      </div>
    </motion.div>
  );
}
