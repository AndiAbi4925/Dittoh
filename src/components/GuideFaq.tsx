"use client";

import { AnimatePresence, motion } from "motion/react";
import { useState } from "react";

export interface FaqEntry {
  id: string;
  question: string;
  answer: string;
}

export const GUIDE_FAQ_ITEMS: readonly FaqEntry[] = [
  {
    id: "privacy-device",
    question: "Are my files, videos, or PDFs uploaded to a server?",
    answer:
      "No. Photo decoding, U-2-Net background removal, die-cut sticker generation, Whisper speech transcription, PDF editing, 13-format Markdown conversion, motion charts, chat stories, and 4K exports run directly inside your browser. Your media bytes never leave your device.",
  },
  {
    id: "local-runtime",
    question: "How does Dittoh run heavy tools locally without cloud GPUs?",
    answer:
      "Dittoh bundles WebAssembly, ONNX Runtime Web, and hardware-accelerated Canvas directly inside your browser tab, caching the core runtimes on-device so repeat sessions launch immediately with zero server round-trips.",
  },
  {
    id: "export-4k",
    question: "Are HD, 2K, 4K, and Vector SVG exports really free?",
    answer:
      "Yes. Your own laptop or phone renders every PNG, WebM video, PDF, and standalone SVG directly on-device, so Dittoh does not need cloud render servers, watermarks, or paywalls.",
  },
  {
    id: "docs-markdown",
    question: "Which document formats can convert to Markdown?",
    answer:
      "File to Markdown Studio decodes PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, TSV, JSON, SRT, VTT, RTF, EML, XML, YAML, and plain text directly in browser memory and copies clean LLM-ready Markdown in one click.",
  },
  {
    id: "bg-modes",
    question: "How do local AI background removal and Sticker Lab connect?",
    answer:
      "AI Cutout runs a local U-2-Net segmentation model on your device to lift the subject in one click. From the bottom export dock you can hand the transparent cutout straight into Sticker & Stamp Cutter Lab without saving an intermediate file.",
  },
  {
    id: "raw-support",
    question: "Which camera RAW and video formats work best?",
    answer:
      "Dittoh reads DNG, Canon CR2/CR3, Sony ARW, Fujifilm RAF, and standard Nikon NEF photos, plus MP4, MOV, WebM, and animated GIF clips. Saved styles and recent history stay strictly in your own browser localStorage.",
  },
] as const;

export function GuideFaq() {
  const [openId, setOpenId] = useState<string | null>(
    GUIDE_FAQ_ITEMS[0]?.id ?? null
  );

  return (
    <div className="divide-y divide-[var(--rule)] overflow-hidden rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)]">
      {GUIDE_FAQ_ITEMS.map((item) => {
        const isOpen = openId === item.id;
        const panelId = `faq-panel-${item.id}`;

        return (
          <div key={item.id}>
            <button
              type="button"
              aria-expanded={isOpen}
              aria-controls={panelId}
              onClick={() =>
                setOpenId((prev) => (prev === item.id ? null : item.id))
              }
              className="flex min-h-[54px] w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-[var(--panel)]"
            >
              <span className="font-sans text-sm font-semibold text-[var(--ink)] sm:text-base">
                {item.question}
              </span>
              <span
                aria-hidden="true"
                className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-[2px] border font-mono text-xs font-semibold transition-colors ${
                  isOpen
                    ? "border-[var(--highlight)] bg-[var(--highlight)] text-[var(--pure-white)]"
                    : "border-[var(--rule-strong)] bg-[var(--paper)] text-[var(--ink)]"
                }`}
              >
                {isOpen ? "-" : "+"}
              </span>
            </button>

            <AnimatePresence initial={false}>
              {isOpen && (
                <motion.div
                  id={panelId}
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: "auto", opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                  className="overflow-hidden"
                >
                  <p className="border-t border-[var(--rule)] bg-[var(--paper)] px-5 py-4 text-sm leading-relaxed text-[var(--muted-ink)]">
                    {item.answer}
                  </p>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        );
      })}
    </div>
  );
}
