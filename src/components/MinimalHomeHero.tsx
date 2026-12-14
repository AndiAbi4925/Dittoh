"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { IconUploadGrid } from "@/components/BrandMark";
import {
  ArchitecturalStudioGrid,
  type HomeFilter,
} from "@/components/home/ArchitecturalStudioGrid";
import { FlagshipSpotlightsSection } from "@/components/home/FlagshipSpotlightsSection";
import { HeroInstrumentDeck } from "@/components/home/HeroInstrumentDeck";
import { LocalManifestoSection } from "@/components/home/LocalManifestoSection";
import { NoSlopComparisonSection } from "@/components/home/NoSlopComparisonSection";
import { TemplatePreviewStrip } from "@/components/home/TemplatePreviewStrip";
import { Op1EncoderStrip } from "@/components/studio/Op1EncoderStrip";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import {
  analyzeOmniInput,
  detectToolsForDroppedFiles,
} from "@/lib/tools/omni-detect";
import { getLiveTools, type ToolDefinition } from "@/lib/tools/registry";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

export function MinimalHomeHero() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [omniText, setOmniText] = useState("");
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<HomeFilter>("all");
  const [copiedHex, setCopiedHex] = useState(false);

  // Interactive OP-1 demo dials on the hero hardware plate
  const [dialSize, setDialSize] = useState(46);
  const [dialDpi, setDialDpi] = useState(300);
  const [dialFps, setDialFps] = useState(60);
  const [dialQuality, setDialQuality] = useState(95);

  const liveTools = useMemo(
    () => getLiveTools().filter((t) => t.id !== "pdf-hub"),
    []
  );
  const omniDetection = useMemo(() => analyzeOmniInput(omniText), [omniText]);
  const matchedFileTools = useMemo(
    () => detectToolsForDroppedFiles(droppedFiles),
    [droppedFiles]
  );

  const categoryCounts = useMemo<Record<HomeFilter, number>>(() => {
    return {
      all: liveTools.length,
      pdf: liveTools.filter((t) => t.category === "pdf").length,
      image: liveTools.filter((t) => t.category === "image").length,
      media: liveTools.filter(
        (t) => t.category === "video" || t.category === "audio"
      ).length,
      design: liveTools.filter((t) => t.category === "design").length,
      ascii: liveTools.filter((t) => t.category === "ascii").length,
    };
  }, [liveTools]);

  const visibleLiveTools = useMemo(() => {
    if (omniText.trim() && omniDetection.kind === "query") {
      return omniDetection.tools.filter(
        (t) => t.status === "live" && t.id !== "pdf-hub"
      );
    }
    if (activeTab === "all") {
      return liveTools;
    }
    if (activeTab === "media") {
      return liveTools.filter(
        (tool) => tool.category === "video" || tool.category === "audio"
      );
    }
    return liveTools.filter((tool) => tool.category === activeTab);
  }, [activeTab, liveTools, omniDetection, omniText]);

  const handleOpenWithFiles = (tool: ToolDefinition) => {
    if (droppedFiles.length > 0) {
      stageHandoffFiles(droppedFiles, {
        sourceToolId: "home-omni-drop",
        targetToolId: tool.id,
      });
    }
    router.push(tool.href);
  };

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) {
      return;
    }
    setDroppedFiles(Array.from(fileList));
    setOmniText("");
  };

  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard?.read) {
        const items = await navigator.clipboard.read();
        const extractedFiles: File[] = [];
        for (const item of items) {
          const imageType = item.types.find((t) => t.startsWith("image/"));
          if (imageType) {
            const blob = await item.getType(imageType);
            const ext = imageType.split("/")[1] || "png";
            extractedFiles.push(
              new File([blob], `clipboard-image.${ext}`, { type: imageType })
            );
          }
        }
        if (extractedFiles.length > 0) {
          setDroppedFiles(extractedFiles);
          setOmniText("");
          return;
        }
      }
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text.trim()) {
          setDroppedFiles([]);
          setOmniText(text.trim());
        }
      }
    } catch {
      // Clipboard permissions may be blocked; let user type directly.
    }
  };

  const inlineQueryMatches = useMemo(() => {
    if (!omniText.trim() || omniDetection.kind !== "query") {
      return [];
    }
    return omniDetection.tools
      .filter((t) => t.status === "live" && t.id !== "pdf-hub")
      .slice(0, 6);
  }, [omniDetection, omniText]);

  return (
    <div className="relative overflow-x-clip bg-[var(--paper)] text-[var(--ink)]">
      {/* Above-the-Fold Editorial Hero (keeps below-the-fold sections strictly below 100svh) */}
      <section
        id="top"
        className="relative z-10 border-b border-[var(--rule)]"
      >
        <div className="mx-auto flex min-h-[calc(100svh-72px)] max-w-6xl flex-col justify-center px-6 py-10 md:py-14">
          <div className="grid items-end gap-8 lg:grid-cols-12">
            <div className="space-y-5 lg:col-span-8">
              <div className="flex items-center gap-2.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[var(--muted-ink)]">
                <span
                  className="inline-block h-2 w-2 shrink-0 rounded-full bg-[var(--highlight)] animate-pulse"
                  aria-hidden="true"
                />
                <span className="font-semibold">
                  A local creative instrument · {liveTools.length} studios ·{" "}
                  <span className="dittoh-highlight-bleed">0 KB uploaded</span>
                </span>
              </div>

              <motion.h1
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
                className="font-editorial text-5xl font-light leading-[1.03] tracking-tight text-[var(--ink)] sm:text-6xl md:text-7xl"
              >
                <span>Edit video, PDFs,</span>
                <br />
                <span className="italic text-[var(--highlight)]">
                  and docs locally.
                </span>
              </motion.h1>

              <motion.p
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.36, delay: 0.12, ease: EASE_OUT_EXPO }}
                className="max-w-2xl text-base leading-relaxed text-[var(--muted-ink)] sm:text-lg"
              >
                Transcribe speech with on-device Whisper, remove backgrounds with U-2-Net, convert 13 document formats to Markdown, and export HD, 2K, or 4K directly in your browser.
              </motion.p>

              {/* Compact Mobile Hardware Telemetry Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--rule)] bg-[var(--card)] px-3.5 py-2 font-mono text-[11px] text-[var(--muted-ink)] lg:hidden">
                <span className="font-semibold text-[var(--ink)]">
                  {dialSize}px · {dialDpi}dpi · {dialFps}fps · {dialQuality}%
                </span>
                <Link
                  href="/guide#fig-workbench"
                  className="whitespace-nowrap font-semibold text-[var(--highlight)] underline underline-offset-4"
                >
                  Inspect Bench -&gt;
                </Link>
              </div>
            </div>

            {/* Live Isometric Instrument + OP-1 Four-Encoder Control Plate */}
            <motion.div
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.38, delay: 0.16, ease: EASE_OUT_EXPO }}
              className="hidden flex-col items-end gap-2.5 lg:col-span-4 lg:flex"
            >
              <HeroInstrumentDeck
                dialSize={dialSize}
                dialDpi={dialDpi}
                dialFps={dialFps}
                dialQuality={dialQuality}
                onApplyProfile={(prof) => {
                  setDialSize(prof.size);
                  setDialDpi(prof.dpi);
                  setDialFps(prof.fps);
                  setDialQuality(prof.quality);
                }}
                onNudgeChannel={(channel) => {
                  if (channel === "orange") {
                    setDialSize((v) => (v + 12 > 96 ? 16 : v + 12));
                  } else if (channel === "blue") {
                    setDialDpi((v) => (v + 96 > 600 ? 72 : v + 96));
                  } else if (channel === "green") {
                    setDialFps((v) => (v + 12 > 60 ? 24 : v + 12));
                  } else {
                    setDialQuality((v) => (v + 10 > 100 ? 50 : v + 10));
                  }
                }}
              />
              <Op1EncoderStrip
                heading="OP-1 Control Channels"
                compact
                className="w-full max-w-[320px]"
                dials={[
                  {
                    label: "TYPE",
                    value: dialSize,
                    min: 16,
                    max: 96,
                    step: 2,
                    defaultValue: 46,
                    channel: "orange",
                    onChange: setDialSize,
                  },
                  {
                    label: "DPI",
                    value: dialDpi,
                    min: 72,
                    max: 600,
                    step: 12,
                    defaultValue: 300,
                    channel: "blue",
                    onChange: setDialDpi,
                  },
                  {
                    label: "FPS",
                    value: dialFps,
                    min: 24,
                    max: 60,
                    step: 6,
                    defaultValue: 60,
                    channel: "green",
                    onChange: setDialFps,
                  },
                  {
                    label: "QUAL",
                    value: dialQuality,
                    min: 50,
                    max: 100,
                    step: 5,
                    defaultValue: 95,
                    unit: "%",
                    channel: "ochre",
                    onChange: setDialQuality,
                  },
                ]}
              />
            </motion.div>
          </div>

          {/* Enlarged Tactile Warm-Paper Omni-Drop Surface */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, delay: 0.2, ease: EASE_OUT_EXPO }}
            onDragOver={(event) => {
              event.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setIsDragging(false);
              handleFilesSelected(event.dataTransfer.files);
            }}
            className={`mt-8 rounded-[12px] border p-4 transition-colors sm:mt-10 sm:p-5 ${
              isDragging
                ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
                : "dittoh-shadow-sm border-[var(--rule-strong)] bg-[var(--card)]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="sr-only"
              aria-label="Choose files to route into a Dittoh studio"
              onChange={(event) => handleFilesSelected(event.target.files)}
            />

            <div
              role="button"
              tabIndex={0}
              onClick={() => fileInputRef.current?.click()}
              onKeyDown={(event) => {
                if (event.key === "Enter" || event.key === " ") {
                  event.preventDefault();
                  fileInputRef.current?.click();
                }
              }}
              aria-label="Drop files here or click to browse"
              className={`group flex min-h-[172px] cursor-pointer flex-col items-center justify-center rounded-[8px] border border-dashed px-5 py-6 text-center transition-colors sm:min-h-[192px] sm:px-8 ${
                isDragging
                  ? "border-[var(--highlight)] bg-[var(--card)]"
                  : "border-[var(--rule-strong)] bg-[var(--paper)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
              }`}
            >
              <div
                className={`mb-3.5 flex h-11 w-11 items-center justify-center rounded-[8px] border transition-colors ${
                  isDragging
                    ? "border-[var(--highlight)] bg-[var(--highlight)] text-[#fbf8f3]"
                    : "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)] group-hover:border-[var(--ink)] group-hover:bg-[var(--ink)] group-hover:text-[var(--paper)]"
                }`}
              >
                <IconUploadGrid className="h-5 w-5" />
              </div>

              <p className="font-editorial text-xl font-normal text-[var(--ink)] sm:text-2xl">
                {isDragging
                  ? "Release to stage files immediately"
                  : "Drop a PDF, video, photo, audio, or document"}
              </p>
              <p className="mt-1 max-w-lg font-mono text-xs font-medium text-[var(--muted-ink)]">
                Drop anywhere, choose from disk, or paste straight from your clipboard.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight)] bg-[var(--highlight)] px-5 py-2.5 font-sans text-xs font-semibold text-[#fbf8f3] hover:opacity-90"
                >
                  <IconUploadGrid className="h-3.5 w-3.5" />
                  <span>Drop or Choose Files</span>
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handlePasteFromClipboard();
                  }}
                  className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2.5 font-sans text-xs font-semibold text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--subtle)]"
                >
                  Paste Clipboard
                </button>
              </div>
            </div>

            {/* Integrated Search / Colour / URL Quick Bar */}
            <div className="mt-3.5 flex flex-col gap-3 sm:flex-row sm:items-center">
              <input
                type="text"
                value={omniText}
                onChange={(event) => {
                  setOmniText(event.target.value);
                  if (droppedFiles.length > 0) {
                    setDroppedFiles([]);
                  }
                }}
                placeholder={`Search ${liveTools.length} studios, paste #d65530 for colour specs, or paste a video link...`}
                aria-label="Universal studio search and smart detector"
                className="w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-4 py-2.5 font-mono text-xs text-[var(--ink)] placeholder:text-[var(--quiet-ink)] focus:border-[var(--ink)] focus:bg-[var(--card)]"
              />
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {[
                  { label: "Whisper Captions", href: "/studio/video/captions" },
                  { label: "Isometric Lab", href: "/studio/design/isometric" },
                  { label: "File to Markdown", href: "/studio/docs/to-markdown" },
                  { label: "AI Cutout", href: "/studio/image/background" },
                  { label: "PDF Suite", href: "/studio/pdf" },
                  { label: "Halftone & Riso", href: "/studio/image/halftone" },
                ].map((quick) => (
                  <Link
                    key={quick.href}
                    href={quick.href}
                    className="whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1 text-xs font-medium text-[var(--muted-ink)] transition-colors hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  >
                    {quick.label}
                  </Link>
                ))}
              </div>
              <span className="font-mono text-[10.5px] uppercase tracking-[0.14em] text-[var(--quiet-ink)]">
                Cmd+K · 100% On-Device
              </span>
            </div>

            {/* Inline Quick Search Results */}
            {inlineQueryMatches.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-[var(--rule)] pt-4">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[var(--muted-ink)]">
                  <span>
                    Matching studios for &quot;{omniText.trim()}&quot; (
                    {inlineQueryMatches.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setOmniText("")}
                    className="underline hover:text-[var(--ink)]"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {inlineQueryMatches.map((tool) => (
                    <Link
                      key={tool.id}
                      href={tool.href}
                      className="flex flex-col items-start justify-between gap-1 rounded-[8px] border border-[var(--rule-strong)] bg-[var(--paper)] p-3 text-left transition-colors hover:border-[var(--highlight)] hover:bg-[var(--card)]"
                    >
                      <span className="font-sans text-xs font-semibold text-[var(--ink)]">
                        {tool.title} -&gt;
                      </span>
                      <span className="text-[11px] text-[var(--muted-ink)]">
                        {tool.description}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Smart Inline Hex Colour Inspector */}
            {omniDetection.kind === "colour" && omniDetection.colour && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--rule)] pt-4">
                <div className="flex items-center gap-3">
                  <span
                    data-theme-preserve="true"
                    className="inline-block h-11 w-11 shrink-0 rounded-[8px] border border-[var(--rule-strong)]"
                    style={{ backgroundColor: omniDetection.colour.hex }}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5 font-mono text-xs">
                    <div className="font-semibold text-[var(--ink)]">
                      {omniDetection.colour.hex.toUpperCase()} ·{" "}
                      {omniDetection.colour.rgb}
                    </div>
                    <div className="text-[11px] text-[var(--muted-ink)]">
                      {omniDetection.colour.hsl}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-[var(--ink)]">
                    On White: {omniDetection.colour.contrastOnWhite}:1 (
                    {omniDetection.colour.aaWhite ? "WCAG AA" : "Fail"})
                  </span>
                  <span className="rounded-[6px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-[var(--ink)]">
                    On Black: {omniDetection.colour.contrastOnBlack}:1 (
                    {omniDetection.colour.aaBlack ? "WCAG AA" : "Fail"})
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        omniDetection.colour?.hex ?? ""
                      );
                      setCopiedHex(true);
                      window.setTimeout(() => setCopiedHex(false), 1500);
                    }}
                    className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-2.5 py-1 text-[var(--paper)]"
                  >
                    {copiedHex ? "Copied" : "Copy HEX"}
                  </button>
                  <Link
                    href="/studio/design/colour"
                    className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-2.5 py-1 text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    Colour Atlas -&gt;
                  </Link>
                </div>
              </div>
            )}

            {/* Smart Inline Social URL Detector */}
            {omniDetection.kind === "url" && omniDetection.urlHost && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
                <div className="space-y-0.5 font-mono text-xs">
                  <div className="flex items-center gap-2 text-[var(--ink)]">
                    <span
                      className="inline-block h-2 w-2 rounded-full bg-[var(--highlight)]"
                      aria-hidden="true"
                    />
                    <span>Detected link: {omniDetection.urlHost}</span>
                  </div>
                  <p className="text-[11px] text-[var(--muted-ink)]">
                    Route to Social Media Fetch (Network Assist) or generate a QR code locally.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <Link
                    href={`/studio/media/fetch?url=${encodeURIComponent(omniText.trim())}`}
                    className="dittoh-btn border border-[var(--highlight)] bg-[var(--highlight)] px-3 py-1.5 text-[#fbf8f3]"
                  >
                    Open in Media Fetch -&gt;
                  </Link>
                  <Link
                    href="/studio/design/assets"
                    className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-3 py-1.5 text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    Make QR Code -&gt;
                  </Link>
                </div>
              </div>
            )}

            {/* Smart Dropped-File Router */}
            {droppedFiles.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-[var(--rule)] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs text-[var(--ink)]">
                    Staged {droppedFiles.length} file
                    {droppedFiles.length > 1 ? "s" : ""}:{" "}
                    <span className="text-[var(--muted-ink)]">
                      {droppedFiles
                        .slice(0, 3)
                        .map((f) => f.name)
                        .join(", ")}
                      {droppedFiles.length > 3
                        ? ` +${droppedFiles.length - 3} more`
                        : ""}
                    </span>
                  </p>
                  <button
                    type="button"
                    onClick={() => setDroppedFiles([])}
                    className="font-mono text-[11px] text-[var(--muted-ink)] underline hover:text-[var(--ink)]"
                  >
                    Clear
                  </button>
                </div>

                {matchedFileTools.length > 0 ? (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                    {matchedFileTools.map((tool) => (
                      <button
                        key={tool.id}
                        type="button"
                        onClick={() => handleOpenWithFiles(tool)}
                        className="flex flex-col items-start justify-between gap-1 rounded-[8px] border border-[var(--rule-strong)] bg-[var(--paper)] p-3 text-left transition-colors hover:border-[var(--highlight)] hover:bg-[var(--card)]"
                      >
                        <span className="font-sans text-xs font-semibold text-[var(--ink)]">
                          Open in {tool.shortTitle} -&gt;
                        </span>
                        <span className="text-[11px] text-[var(--muted-ink)]">
                          {tool.description}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[var(--muted-ink)]">
                    No direct local tool matched that file type yet. Browse all studios below.
                  </p>
                )}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* Below-the-Fold Sections */}
      <NoSlopComparisonSection />
      <FlagshipSpotlightsSection />
      <TemplatePreviewStrip />
      <ArchitecturalStudioGrid
        tools={visibleLiveTools}
        allCount={liveTools.length}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        counts={categoryCounts}
        hasActiveSearch={Boolean(omniText.trim())}
        onResetSearch={() => {
          setOmniText("");
          setActiveTab("all");
        }}
      />
      <LocalManifestoSection />
    </div>
  );
}
