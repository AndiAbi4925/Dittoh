"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { IconUploadGrid } from "@/components/BrandMark";
import { HeroCollageSticker } from "@/components/design/StickerRibbon";
import {
  ArchitecturalStudioGrid,
  type HomeFilter,
} from "@/components/home/ArchitecturalStudioGrid";
import { FlagshipSpotlightsSection } from "@/components/home/FlagshipSpotlightsSection";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import {
  analyzeOmniInput,
  detectToolsForDroppedFiles,
} from "@/lib/tools/omni-detect";
import { getLiveTools, type ToolDefinition } from "@/lib/tools/registry";

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

const QUICK_LAUNCH_CHIPS = [
  { label: "LaTeX Formula", href: "/studio/docs/latex" },
  { label: "Whisper Captions", href: "/studio/video/captions" },
  { label: "Sticker Cutter", href: "/studio/image/sticker" },
  { label: "Social Mockups", href: "/studio/social/mockups" },
  { label: "File to Markdown", href: "/studio/docs/to-markdown" },
  { label: "PDF Suite", href: "/studio/pdf" },
] as const;

export function MinimalHomeHero() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [omniText, setOmniText] = useState("");
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<HomeFilter>("all");
  const [copiedHex, setCopiedHex] = useState(false);
  const [copiedLatex, setCopiedLatex] = useState(false);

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
      {/* Free-Style Hero Matching Approved Figma 75:75 */}
      <section id="top" className="relative z-10">
        <div className="mx-auto flex max-w-4xl flex-col items-center px-5 pt-8 pb-12 text-center sm:px-6 sm:pt-12 sm:pb-16">
          <p className="font-sans text-xs font-semibold tracking-[0.02em] text-[var(--ink)] sm:text-[13px]">
            {liveTools.length} creative tools / Zero uploads / Free
          </p>

          <motion.h1
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
            className="mt-5 flex flex-col items-center gap-3 sm:mt-6 sm:gap-4"
          >
            <span className="font-display text-3xl font-normal tracking-[-0.02em] text-[var(--ink)] sm:text-5xl md:text-[54px] md:leading-[1.08]">
              Your all in one
            </span>
            <HeroCollageSticker />
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.36, delay: 0.1, ease: EASE_OUT_EXPO }}
            className="mt-6 max-w-xl text-sm leading-relaxed text-[var(--muted-ink)] sm:mt-7 sm:text-base"
          >
            <strong className="font-semibold text-[var(--ink)]">
              Calling all creative peeps!
            </strong>{" "}
            This web is created by creatives for creatives, you may enjoy over{" "}
            {liveTools.length} tools to help your productivity for FREE!
          </motion.p>

          {/* Compact Sharp 4px Omni-Drop Bar */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.16, ease: EASE_OUT_EXPO }}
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
            className={`mt-7 w-full max-w-[740px] rounded-[4px] border p-3 text-left transition-colors sm:mt-8 sm:p-3.5 ${
              isDragging
                ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
                : "dittoh-shadow-sm border-[var(--rule)] bg-[var(--card)]"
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

            <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
              <div className="flex flex-1 items-center gap-2.5 rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-1 focus-within:border-[var(--ink)] focus-within:bg-[var(--card)]">
                <IconUploadGrid className="h-4 w-4 shrink-0 text-[var(--muted-ink)]" />
                <input
                  type="text"
                  value={omniText}
                  onChange={(event) => {
                    setOmniText(event.target.value);
                    if (droppedFiles.length > 0) {
                      setDroppedFiles([]);
                    }
                  }}
                  placeholder={
                    isDragging
                      ? "Release files to open a studio..."
                      : "Drop a PDF, video, image, or doc, etc."
                  }
                  aria-label="Drop a file, search studios, or paste a colour or link"
                  className="min-h-[32px] w-full bg-transparent py-1 font-sans text-xs text-[var(--ink)] placeholder:text-[var(--muted-ink)] sm:text-[13px]"
                />
              </div>

              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="dittoh-shadow-accent inline-flex min-h-[40px] flex-1 shrink-0 items-center justify-center whitespace-nowrap rounded-[2px] border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-4 py-2 font-sans text-xs font-semibold text-[var(--pure-white)] transition-opacity hover:opacity-90 sm:flex-none"
                >
                  Choose Files
                </button>
                <button
                  type="button"
                  onClick={() => void handlePasteFromClipboard()}
                  className="inline-flex min-h-[40px] shrink-0 items-center justify-center whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] px-3.5 py-2 font-sans text-xs font-semibold text-[var(--ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--panel)]"
                >
                  Paste
                </button>
              </div>
            </div>

            {/* Sharp 2px Quick-Launch Chips */}
            <div className="mt-2.5 flex flex-wrap items-center justify-center gap-1.5">
              {QUICK_LAUNCH_CHIPS.map((quick) => (
                <Link
                  key={quick.href}
                  href={quick.href}
                  className="whitespace-nowrap rounded-[2px] border border-[var(--rule)] bg-[var(--subtle)] px-2.5 py-1 font-sans text-[11px] font-medium text-[var(--muted-ink)] transition-colors hover:border-[var(--ink)] hover:bg-[var(--panel)] hover:text-[var(--ink)]"
                >
                  {quick.label}
                </Link>
              ))}
            </div>

            {/* Inline Quick Search Results */}
            {inlineQueryMatches.length > 0 && (
              <div className="mt-3.5 space-y-2.5 border-t border-[var(--rule)] pt-3.5">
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
                      className="flex flex-col items-start justify-between gap-1 rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] p-3 text-left transition-colors hover:border-[var(--highlight)] hover:bg-[var(--card)]"
                    >
                      <span className="font-sticker text-base leading-snug text-[var(--highlight-ink)]">
                        {tool.shortTitle}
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
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3.5">
                <div className="flex items-center gap-3">
                  <span
                    data-theme-preserve="true"
                    className="inline-block h-10 w-10 shrink-0 rounded-[4px] border border-[var(--rule-strong)]"
                    style={{ backgroundColor: omniDetection.colour.hex }}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5 font-mono text-xs">
                    <div className="font-semibold text-[var(--ink)]">
                      {omniDetection.colour.hex.toUpperCase()} /{" "}
                      {omniDetection.colour.rgb}
                    </div>
                    <div className="text-[11px] text-[var(--muted-ink)]">
                      {omniDetection.colour.hsl}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-[var(--ink)]">
                    On White: {omniDetection.colour.contrastOnWhite}:1 (
                    {omniDetection.colour.aaWhite ? "WCAG AA" : "Fail"})
                  </span>
                  <span className="rounded-[2px] border border-[var(--rule)] bg-[var(--paper)] px-2 py-1 text-[var(--ink)]">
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

            {/* Smart Inline LaTeX Formula Preview */}
            {omniDetection.kind === "latex" && omniDetection.latex && (
              <div className="mt-3.5 space-y-2.5 border-t border-[var(--rule)] pt-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-mono text-[11px] font-semibold uppercase tracking-[0.14em] text-[var(--op-blue)]">
                    Detected LaTeX Formula / Clean Readable Preview
                  </span>
                  <button
                    type="button"
                    onClick={() => setOmniText("")}
                    className="font-mono text-[11px] text-[var(--muted-ink)] underline hover:text-[var(--ink)]"
                  >
                    Clear
                  </button>
                </div>
                <div className="rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] px-3.5 py-2.5">
                  <div className="font-sans text-base font-medium text-[var(--ink)] sm:text-lg">
                    {omniDetection.latex.unicode}
                  </div>
                  {omniDetection.latex.english && (
                    <p className="mt-1 text-[11.5px] text-[var(--muted-ink)]">
                      {omniDetection.latex.english}
                    </p>
                  )}
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <Link
                    href={`/studio/docs/latex?tex=${encodeURIComponent(omniDetection.latex.cleaned)}`}
                    className="dittoh-btn border border-[var(--highlight)] bg-[var(--highlight)] px-3 py-1.5 text-[var(--pure-white)]"
                  >
                    Open in Formula Studio -&gt;
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      void navigator.clipboard?.writeText(
                        omniDetection.latex?.unicode ?? ""
                      );
                      setCopiedLatex(true);
                      window.setTimeout(() => setCopiedLatex(false), 1500);
                    }}
                    className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] px-3 py-1.5 text-[var(--ink)] hover:border-[var(--ink)]"
                  >
                    {copiedLatex ? "Copied Unicode" : "Copy Unicode"}
                  </button>
                </div>
              </div>
            )}

            {/* Smart Inline Social URL Detector */}
            {omniDetection.kind === "url" && omniDetection.urlHost && (
              <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-3.5">
                <div className="space-y-0.5 font-mono text-xs">
                  <div className="font-semibold text-[var(--highlight)]">
                    Detected link / {omniDetection.urlHost}
                  </div>
                  <p className="text-[11px] text-[var(--muted-ink)]">
                    Route to Social Media Fetch (Network Assist) or generate a QR code locally.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <Link
                    href={`/studio/media/fetch?url=${encodeURIComponent(omniText.trim())}`}
                    className="dittoh-btn border border-[var(--highlight)] bg-[var(--highlight)] px-3 py-1.5 text-[var(--pure-white)]"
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
              <div className="mt-3.5 space-y-3 border-t border-[var(--rule)] pt-3.5">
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
                        className="flex flex-col items-start justify-between gap-1 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--paper)] p-3 text-left transition-colors hover:border-[var(--highlight)] hover:bg-[var(--card)]"
                      >
                        <span className="font-sticker text-base text-[var(--highlight)]">
                          Open in {tool.shortTitle}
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

      {/* 3 Alternating Flagship Sticker Spotlights */}
      <FlagshipSpotlightsSection />

      {/* Browse Every Creative Tool Grid */}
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
    </div>
  );
}
