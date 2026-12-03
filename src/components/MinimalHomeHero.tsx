"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { useMemo, useRef, useState } from "react";
import { useCommandPalette } from "@/components/CommandPalette";
import { DotMatrixHero } from "@/components/DotMatrixHero";
import { IconUploadGrid } from "@/components/BrandMark";
import { stageHandoffFiles } from "@/lib/tools/artifact-handoff";
import {
  analyzeOmniInput,
  detectToolsForDroppedFiles,
} from "@/lib/tools/omni-detect";
import {
  getLiveTools,
  getUpcomingTools,
  type ToolDefinition,
} from "@/lib/tools/registry";

const HERO_WORDS = [
  "Every",
  "creative",
  "tool.",
  "Right",
  "in",
  "your",
  "browser.",
] as const;
const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

type HomeFilter = "all" | "pdf" | "image" | "media" | "design" | "ascii";

export function MinimalHomeHero() {
  const router = useRouter();
  const { openPalette } = useCommandPalette();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [omniText, setOmniText] = useState("");
  const [droppedFiles, setDroppedFiles] = useState<File[]>([]);
  const [isDragging, setIsDragging] = useState(false);
  const [activeTab, setActiveTab] = useState<HomeFilter>("all");
  const [copiedHex, setCopiedHex] = useState(false);

  const liveTools = useMemo(
    () => getLiveTools().filter((t) => t.id !== "pdf-hub"),
    []
  );
  const upcomingTools = useMemo(() => getUpcomingTools(), []);
  const omniDetection = useMemo(() => analyzeOmniInput(omniText), [omniText]);
  const matchedFileTools = useMemo(
    () => detectToolsForDroppedFiles(droppedFiles),
    [droppedFiles]
  );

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
      // Clipboard permissions may be blocked; focus search input instead.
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

  const handleScrollToStudios = () => {
    document
      .getElementById("live-studios")
      ?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <div className="relative overflow-x-clip bg-[#ffffff] text-[#000000]">
      {/* Above-the-Fold Hero: Occupies full initial viewport so catalog stays strictly below the fold */}
      <section className="relative z-10 mx-auto flex min-h-[calc(100svh-80px)] max-w-5xl flex-col justify-between px-4 pt-4 pb-4 sm:px-6 sm:pt-6 sm:pb-5">
        <div className="my-auto w-full">
          <div className="mx-auto max-w-3xl text-center">
            <div className="mb-3 inline-flex items-center gap-2 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#000000]">
              <span className="inline-block h-2 w-2 bg-[#d71921]" aria-hidden="true" />
              <span>Local-First Creative Studio · Stays on Your Device · Offline Ready</span>
            </div>

            <h1 className="font-display text-4xl leading-[1.08] tracking-tight text-[#000000] sm:text-5xl">
              {HERO_WORDS.map((word, index) => (
                <span key={`${word}-${index}`}>
                  <span className="inline-block overflow-hidden align-bottom">
                    <motion.span
                      initial={{ y: "105%", opacity: 0 }}
                      animate={{ y: "0%", opacity: 1 }}
                      transition={{
                        duration: 0.44,
                        delay: index * 0.035,
                        ease: EASE_OUT_EXPO,
                      }}
                      className="inline-block"
                    >
                      {word}
                    </motion.span>
                  </span>
                  {index < HERO_WORDS.length - 1 ? " " : ""}
                </span>
              ))}
            </h1>

            <motion.p
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.36, delay: 0.2, ease: EASE_OUT_EXPO }}
              className="mx-auto mt-2.5 max-w-2xl text-sm leading-relaxed text-[#525252] sm:text-base"
            >
              Convert and edit PDFs, turn photos and clips into ASCII art, sign
              documents, and ship clean media without uploading a single file.
            </motion.p>
          </div>

          {/* Enlarged Universal Smart Omni-Drop */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.38, delay: 0.24, ease: EASE_OUT_EXPO }}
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
            className={`mx-auto mt-5 max-w-4xl rounded-[2px] border p-4 transition-colors sm:mt-6 sm:p-5 ${
              isDragging
                ? "border-[#d71921] bg-[#f4f4f4]"
                : "border-[#000000] bg-[#ffffff] shadow-[0_16px_40px_rgba(0,0,0,0.08)]"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              multiple
              className="sr-only"
              aria-label="Choose files to route into a Dittoh tool"
              onChange={(event) => handleFilesSelected(event.target.files)}
            />

            {/* Spacious Clickable Dropzone Surface */}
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
              className={`group flex min-h-[168px] cursor-pointer flex-col items-center justify-center rounded-[2px] border border-dashed px-5 py-5 text-center transition-colors sm:min-h-[196px] sm:px-8 sm:py-6 ${
                isDragging
                  ? "border-[#d71921] bg-[#ffffff]"
                  : "border-[#b1b3b3] bg-[#fafafa] hover:border-[#000000] hover:bg-[#f4f4f4]"
              }`}
            >
              <div
                className={`mb-3.5 flex h-11 w-11 items-center justify-center rounded-[2px] border transition-colors ${
                  isDragging
                    ? "border-[#d71921] bg-[#d71921] text-[#ffffff]"
                    : "border-[#000000] bg-[#ffffff] text-[#000000] group-hover:bg-[#000000] group-hover:text-[#ffffff]"
                }`}
              >
                <IconUploadGrid className="h-5 w-5" />
              </div>

              <p className="font-sans text-base font-medium text-[#000000] sm:text-lg">
                {isDragging
                  ? "Release to stage files for Dittoh studios"
                  : "Drop any PDF, photo, video, or audio file here"}
              </p>
              <p className="mt-1 max-w-lg font-mono text-xs text-[#525252]">
                Click anywhere in this area to choose one or multiple files, or
                paste straight from your clipboard.
              </p>

              <div className="mt-4 flex flex-wrap items-center justify-center gap-2.5">
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    fileInputRef.current?.click();
                  }}
                  className="dittoh-btn border border-[#000000] bg-[#000000] px-5 py-2.5 font-mono text-xs uppercase tracking-wider text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                >
                  <IconUploadGrid className="h-3.5 w-3.5" />
                  <span>Choose Files</span>
                </button>
                <button
                  type="button"
                  onClick={(event) => {
                    event.stopPropagation();
                    void handlePasteFromClipboard();
                  }}
                  className="dittoh-btn border border-[#000000] bg-[#ffffff] px-4 py-2.5 font-mono text-xs uppercase tracking-wider text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  Paste Clipboard
                </button>
              </div>
            </div>

            {/* Integrated Search / Colour / URL Quick Bar */}
            <div className="mt-3.5 flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <input
                type="text"
                value={omniText}
                onChange={(event) => {
                  setOmniText(event.target.value);
                  if (droppedFiles.length > 0) {
                    setDroppedFiles([]);
                  }
                }}
                placeholder="Search 23 tools, paste #d71921 for colour specs, or paste a video link..."
                aria-label="Universal tool search and smart detector"
                className="w-full rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-4 py-2.5 font-mono text-xs text-[#000000] placeholder:text-[#737373] focus:border-[#000000] focus:bg-[#ffffff] focus:outline-none"
              />
              <button
                type="button"
                onClick={openPalette}
                className="dittoh-btn hidden shrink-0 border border-[#d4d4d4] bg-[#f4f4f4] px-3.5 py-2.5 font-mono text-xs text-[#525252] hover:border-[#000000] hover:text-[#000000] sm:inline-flex"
              >
                CMD+K
              </button>
            </div>

            {/* Inline Quick Search Results (so search works immediately above the fold) */}
            {inlineQueryMatches.length > 0 && (
              <div className="mt-4 space-y-2.5 border-t border-[#e5e5e5] pt-4">
                <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#525252]">
                  <span>
                    Matching studios for &quot;{omniText.trim()}&quot; (
                    {inlineQueryMatches.length})
                  </span>
                  <button
                    type="button"
                    onClick={() => setOmniText("")}
                    className="underline hover:text-[#000000]"
                  >
                    Clear
                  </button>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 md:grid-cols-3">
                  {inlineQueryMatches.map((tool) => (
                    <Link
                      key={tool.id}
                      href={tool.href}
                      className="flex flex-col items-start justify-between gap-1 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-3 text-left transition-colors hover:bg-[#000000] hover:text-[#ffffff]"
                    >
                      <span className="font-sans text-xs font-medium">
                        {tool.title} -&gt;
                      </span>
                      <span className="text-[11px] opacity-80">
                        {tool.description}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* Smart Inline Hex Colour Inspector */}
            {omniDetection.kind === "colour" && omniDetection.colour && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-[#e5e5e5] pt-4">
                <div className="flex items-center gap-3">
                  <span
                    data-theme-preserve="true"
                    className="inline-block h-12 w-12 shrink-0 border border-[#000000]"
                    style={{ backgroundColor: omniDetection.colour.hex }}
                    aria-hidden="true"
                  />
                  <div className="space-y-0.5 font-mono text-xs">
                    <div className="font-medium text-[#000000]">
                      {omniDetection.colour.hex.toUpperCase()} ·{" "}
                      {omniDetection.colour.rgb}
                    </div>
                    <div className="text-[11px] text-[#525252]">
                      {omniDetection.colour.hsl}
                    </div>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <span className="border border-[#d4d4d4] bg-[#f4f4f4] px-2 py-1 text-[#000000]">
                    On White: {omniDetection.colour.contrastOnWhite}:1 (
                    {omniDetection.colour.aaWhite ? "WCAG AA" : "Fail"})
                  </span>
                  <span className="border border-[#d4d4d4] bg-[#f4f4f4] px-2 py-1 text-[#000000]">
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
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-2.5 py-1 text-[#ffffff]"
                  >
                    {copiedHex ? "Copied" : "Copy HEX"}
                  </button>
                  <Link
                    href="/studio/design/colour"
                    className="dittoh-btn border border-[#000000] bg-[#ffffff] px-2.5 py-1 text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                  >
                    Colour Atlas -&gt;
                  </Link>
                </div>
              </div>
            )}

            {/* Smart Inline Social URL Detector */}
            {omniDetection.kind === "url" && omniDetection.urlHost && (
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#e5e5e5] pt-4">
                <div className="space-y-0.5 font-mono text-xs">
                  <div className="flex items-center gap-2 text-[#000000]">
                    <span
                      className="inline-block h-2 w-2 bg-[#d71921]"
                      aria-hidden="true"
                    />
                    <span>Detected link: {omniDetection.urlHost}</span>
                  </div>
                  <p className="text-[11px] text-[#525252]">
                    Route to Social Media Fetch (Network Assist) or generate a QR
                    code locally.
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2 font-mono text-[11px]">
                  <Link
                    href={`/studio/media/fetch?url=${encodeURIComponent(omniText.trim())}`}
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-3 py-1.5 text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                  >
                    Open in Media Fetch -&gt;
                  </Link>
                  <Link
                    href="/studio/design/assets"
                    className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-1.5 text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                  >
                    Make QR Code -&gt;
                  </Link>
                </div>
              </div>
            )}

            {/* Smart Dropped-File Router */}
            {droppedFiles.length > 0 && (
              <div className="mt-4 space-y-3 border-t border-[#e5e5e5] pt-4">
                <div className="flex items-center justify-between gap-2">
                  <p className="font-mono text-xs text-[#000000]">
                    Staged {droppedFiles.length} file
                    {droppedFiles.length > 1 ? "s" : ""}:{" "}
                    <span className="text-[#525252]">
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
                    className="font-mono text-[11px] text-[#525252] underline hover:text-[#000000]"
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
                        className="flex flex-col items-start justify-between gap-1 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-3 text-left transition-colors hover:bg-[#000000] hover:text-[#ffffff]"
                      >
                        <span className="font-sans text-xs font-medium">
                          Open in {tool.shortTitle} -&gt;
                        </span>
                        <span className="text-[11px] opacity-80">
                          {tool.description}
                        </span>
                      </button>
                    ))}
                  </div>
                ) : (
                  <p className="font-mono text-xs text-[#525252]">
                    No direct local tool matched that file type yet. Scroll down
                    to browse all studios.
                  </p>
                )}
              </div>
            )}

            {droppedFiles.length === 0 &&
              inlineQueryMatches.length === 0 &&
              omniDetection.kind !== "colour" &&
              omniDetection.kind !== "url" && (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#e5e5e5] pt-3 font-mono text-[11px] text-[#525252]">
                  <span>
                    Supports .pdf, .png, .jpg, .mp4, .mp3, or hex like &quot;#d71921&quot;
                  </span>
                  <div className="flex flex-wrap items-center gap-3">
                    <Link href="/studio/pdf" className="text-[#000000] underline">
                      PDF Studio
                    </Link>
                    <Link
                      href="/studio/design/colour"
                      className="text-[#000000] underline"
                    >
                      Colour Atlas
                    </Link>
                    <Link
                      href="/studio/video/captions"
                      className="text-[#000000] underline"
                    >
                      Video Captions
                    </Link>
                    <Link href="/convert" className="text-[#000000] underline">
                      ASCII Studio
                    </Link>
                  </div>
                </div>
              )}
          </motion.div>
        </div>

        {/* Clean Scroll Cue at bottom of initial viewport */}
        <div className="mt-3 flex justify-center">
          <button
            type="button"
            onClick={handleScrollToStudios}
            className="group inline-flex items-center gap-2 rounded-[2px] border border-transparent px-3 py-1 font-mono text-[11px] uppercase tracking-wider text-[#525252] transition-colors hover:border-[#d4d4d4] hover:text-[#000000]"
          >
            <span>Scroll to explore {liveTools.length} studios</span>
            <svg
              aria-hidden="true"
              viewBox="0 0 12 12"
              className="h-3 w-3 transition-transform group-hover:translate-y-0.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.5"
            >
              <path d="M2.5 4.5L6 8L9.5 4.5" />
            </svg>
          </button>
        </div>
      </section>

      {/* Below-the-Fold Studio Catalog, Showcase & Footer Strip */}
      <section
        id="live-studios"
        className="relative z-10 mx-auto max-w-5xl scroll-mt-20 border-t border-[#e5e5e5] px-4 pt-14 pb-16 sm:px-6 sm:pt-20 sm:pb-24"
      >
        {/* Live Studio Catalog */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.05 }}
          transition={{ duration: 0.42, ease: EASE_OUT_EXPO }}
          className="space-y-6"
        >
          <div className="flex flex-col items-start justify-between gap-4 border-b border-[#e5e5e5] pb-4 lg:flex-row lg:items-end">
            <div className="space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#d71921]">
                Live Studios ({liveTools.length})
              </span>
              <h2 className="font-display text-2xl tracking-tight text-[#000000] sm:text-3xl">
                Pick a studio and ship locally
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-1.5 lg:flex-nowrap">
              {(
                [
                  { id: "all", label: `All (${liveTools.length})` },
                  {
                    id: "pdf",
                    label: `PDF (${liveTools.filter((t) => t.category === "pdf").length})`,
                  },
                  {
                    id: "image",
                    label: `Image (${liveTools.filter((t) => t.category === "image").length})`,
                  },
                  {
                    id: "media",
                    label: `Video & Audio (${liveTools.filter((t) => t.category === "video" || t.category === "audio").length})`,
                  },
                  {
                    id: "design",
                    label: `Design & Print (${liveTools.filter((t) => t.category === "design").length})`,
                  },
                  {
                    id: "ascii",
                    label: `ASCII (${liveTools.filter((t) => t.category === "ascii").length})`,
                  },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setActiveTab(tab.id)}
                  className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1.5 font-mono text-[11px] transition-colors ${
                    activeTab === tab.id
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#525252] hover:border-[#000000] hover:text-[#000000]"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {visibleLiveTools.map((tool) => (
              <Link
                key={tool.id}
                href={tool.href}
                className="group flex flex-col justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 transition-colors hover:border-[#000000] hover:bg-[#f4f4f4]"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                      {tool.category === "pdf"
                        ? "PDF & Docs"
                        : tool.category === "image"
                          ? "Image Studio"
                          : tool.category === "video"
                            ? "Video Studio"
                            : tool.category === "audio"
                              ? "Audio Studio"
                              : tool.category === "design"
                                ? "Design & Print"
                                : "ASCII & FX"}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 font-mono text-[10px] uppercase ${
                        tool.execution === "network-assist"
                          ? "text-[#d71921]"
                          : "text-[#000000]"
                      }`}
                    >
                      <span
                        className={`inline-block h-1.5 w-1.5 ${
                          tool.execution === "network-assist"
                            ? "bg-[#d71921]"
                            : "bg-[#000000] group-hover:bg-[#d71921]"
                        }`}
                        aria-hidden="true"
                      />
                      <span>
                        {tool.execution === "network-assist" ? "Network" : "Local"}
                      </span>
                    </span>
                  </div>
                  <h3 className="font-sans text-base font-medium text-[#000000]">
                    {tool.title}
                  </h3>
                  <p className="text-xs leading-relaxed text-[#525252]">
                    {tool.description}
                  </p>
                </div>

                <span className="font-mono text-[11px] text-[#000000] group-hover:text-[#d71921]">
                  Open studio -&gt;
                </span>
              </Link>
            ))}
          </div>
        </motion.div>

        {/* Preserved Interactive Swiss Dot-Matrix Showcase */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.44, ease: EASE_OUT_EXPO }}
          className="mt-14"
        >
          <DotMatrixHero />
        </motion.div>

        {/* Full Suite Catalog Strip */}
        <div className="mt-14 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-6">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
            <div className="space-y-1">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[#525252]">
                Dittoh Creative Studio
              </span>
              <h2 className="font-sans text-base font-medium text-[#000000]">
                {upcomingTools.length > 0
                  ? `${liveTools.length} live studios + ${upcomingTools.length} planned`
                  : `All ${liveTools.length} creative studios live and offline-ready`}
              </h2>
              <p className="text-xs text-[#525252]">
                PDF documents, image compression &amp; halftone FX, video
                captions &amp; audio mastering, colour atlas, device mockups,
                print zines, QR bundles, and ASCII art.
              </p>
            </div>
            <Link
              href="/tools"
              className="dittoh-btn shrink-0 border border-[#000000] bg-[#ffffff] px-4 py-2.5 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
            >
              Browse Full Catalog -&gt;
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
