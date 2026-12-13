"use client";

import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { IconCloseCross } from "@/components/BrandMark";
import { analyzeOmniInput } from "@/lib/tools/omni-detect";
import {
  TOOL_CATEGORIES,
  type ToolCategoryId,
  type ToolDefinition,
} from "@/lib/tools/registry";

interface CommandPaletteContextValue {
  isOpen: boolean;
  openPalette: () => void;
  closePalette: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue>({
  isOpen: false,
  openPalette: () => {},
  closePalette: () => {},
});

export function useCommandPalette(): CommandPaletteContextValue {
  return useContext(CommandPaletteContext);
}

export function CommandPaletteProvider({
  children,
}: {
  children: React.ReactNode;
}) {
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<ToolCategoryId | "all">("all");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);

  const openPalette = useCallback(() => {
    setQuery("");
    setCategory("all");
    setSelectedIndex(0);
    setIsOpen(true);
  }, []);

  const closePalette = useCallback(() => {
    setIsOpen(false);
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setIsOpen((prev) => {
          if (!prev) {
            setQuery("");
            setCategory("all");
            setSelectedIndex(0);
          }
          return !prev;
        });
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }
    const timer = window.setTimeout(() => {
      inputRef.current?.focus();
    }, 20);
    return () => window.clearTimeout(timer);
  }, [isOpen]);

  const detection = useMemo(() => analyzeOmniInput(query), [query]);

  const results = useMemo(() => {
    if (category === "all") {
      return detection.tools;
    }
    return detection.tools.filter((tool) => tool.category === category);
  }, [detection.tools, category]);

  const safeIndex =
    results.length > 0 ? Math.min(selectedIndex, results.length - 1) : 0;

  const navigateToTool = useCallback(
    (tool: ToolDefinition) => {
      setIsOpen(false);
      router.push(tool.href);
    },
    [router]
  );

  const handleModalKeyDown = (event: React.KeyboardEvent) => {
    if (event.key === "Escape") {
      event.preventDefault();
      closePalette();
      return;
    }
    if (event.key === "ArrowDown") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0 ? 0 : (prev + 1) % results.length
      );
      return;
    }
    if (event.key === "ArrowUp") {
      event.preventDefault();
      setSelectedIndex((prev) =>
        results.length === 0
          ? 0
          : (prev - 1 + results.length) % results.length
      );
      return;
    }
    if (event.key === "Enter" && results[safeIndex]) {
      event.preventDefault();
      navigateToTool(results[safeIndex]);
    }
  };

  return (
    <CommandPaletteContext.Provider
      value={{ isOpen, openPalette, closePalette }}
    >
      {children}

      <AnimatePresence>
        {isOpen && (
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Search Dittoh tools"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.14 }}
            className="dittoh-fade-group fixed inset-0 z-50 flex items-start justify-center bg-[#1f1a14]/45 px-4 pt-16 backdrop-blur-[2px] sm:pt-24"
            onMouseDown={(event) => {
              if (event.target === event.currentTarget) {
                closePalette();
              }
            }}
            onKeyDown={handleModalKeyDown}
          >
            <motion.div
              initial={{ opacity: 0, y: -10, scale: 0.99 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.99 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              className="dittoh-shadow-lg w-full max-w-2xl overflow-hidden rounded-[12px] border border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)]"
            >
              <div className="flex items-center gap-3 border-b border-[var(--rule)] px-4 py-3">
                <span className="shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-[var(--highlight)]">
                  CMD+K
                </span>
                <input
                  ref={inputRef}
                  type="text"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setSelectedIndex(0);
                  }}
                  placeholder="Jump to a studio (sticker, chart, chat, pdf, markdown) or paste #hex..."
                  aria-label="Search tools or paste hex colour"
                  className="w-full rounded-[4px] bg-transparent font-sans text-sm text-[var(--ink)] placeholder:text-[var(--quiet-ink)]"
                />
                <button
                  type="button"
                  onClick={closePalette}
                  aria-label="Close search"
                  className="shrink-0 rounded-[6px] p-1 text-[var(--muted-ink)] transition-colors hover:bg-[var(--subtle)] hover:text-[var(--ink)]"
                >
                  <IconCloseCross className="h-4 w-4" />
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-1.5 border-b border-[var(--rule)] bg-[var(--panel)] px-4 py-2">
                <button
                  type="button"
                  onClick={() => {
                    setCategory("all");
                    setSelectedIndex(0);
                  }}
                  className={`whitespace-nowrap rounded-[6px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                    category === "all"
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  All
                </button>
                {TOOL_CATEGORIES.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => {
                      setCategory(cat.id);
                      setSelectedIndex(0);
                    }}
                    className={`whitespace-nowrap rounded-[6px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                      category === cat.id
                        ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--card)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                    }`}
                  >
                    {cat.shortLabel}
                  </button>
                ))}
              </div>

              {detection.kind === "colour" && detection.colour && (
                <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--rule)] bg-[var(--panel)] px-4 py-3">
                  <div className="flex items-center gap-3">
                    <span
                      data-theme-preserve="true"
                      className="inline-block h-10 w-10 shrink-0 rounded-[6px] border border-[var(--rule-strong)]"
                      style={{ backgroundColor: detection.colour.hex }}
                      aria-hidden="true"
                    />
                    <div className="space-y-0.5 font-mono text-xs">
                      <div className="font-semibold text-[var(--ink)]">
                        {detection.colour.hex.toUpperCase()} · {detection.colour.rgb}
                      </div>
                      <div className="text-[11px] text-[var(--muted-ink)]">
                        {detection.colour.hsl}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 font-mono text-[11px]">
                    <span className="whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-[var(--ink)]">
                      vs White: {detection.colour.contrastOnWhite}:1{" "}
                      {detection.colour.aaWhite ? "AA" : "Low"}
                    </span>
                    <span className="whitespace-nowrap rounded-[6px] border border-[var(--rule)] bg-[var(--card)] px-2 py-1 text-[var(--ink)]">
                      vs Black: {detection.colour.contrastOnBlack}:1{" "}
                      {detection.colour.aaBlack ? "AA" : "Low"}
                    </span>
                  </div>
                </div>
              )}

              <div className="max-h-[55svh] overflow-y-auto divide-y divide-[var(--rule)]">
                {results.length === 0 ? (
                  <div className="px-4 py-10 text-center font-mono text-xs text-[var(--muted-ink)]">
                    No studios matched &quot;{query}&quot;. Try &quot;sticker&quot;,
                    &quot;chart&quot;, &quot;pdf&quot;, &quot;markdown&quot;, or
                    &quot;#d65530&quot;.
                  </div>
                ) : (
                  results.map((tool, index) => {
                    const active = index === safeIndex;
                    return (
                      <button
                        key={tool.id}
                        type="button"
                        onMouseEnter={() => setSelectedIndex(index)}
                        onClick={() => navigateToTool(tool)}
                        className={`flex w-full items-start justify-between gap-4 px-4 py-3 text-left transition-colors ${
                          active ? "bg-[var(--panel)]" : "bg-[var(--card)]"
                        }`}
                      >
                        <div className="min-w-0 space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-sans text-sm font-medium text-[var(--ink)]">
                              {tool.title}
                            </span>
                            {tool.status === "coming-soon" && (
                              <span className="whitespace-nowrap rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase text-[var(--muted-ink)]">
                                Phase {tool.phase}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-[var(--muted-ink)]">
                            {tool.description}
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-1.5 whitespace-nowrap pt-0.5 font-mono text-[10px] font-medium uppercase text-[var(--muted-ink)]">
                          <span
                            className={`inline-block h-1.5 w-1.5 rounded-full ${
                              tool.execution === "local-offline"
                                ? "bg-[var(--op-green)]"
                                : "bg-[var(--highlight)]"
                            }`}
                            aria-hidden="true"
                          />
                          <span>
                            {tool.execution === "local-offline"
                              ? "Local"
                              : "Network"}
                          </span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>

              <div className="flex items-center justify-between border-t border-[var(--rule)] bg-[var(--panel)] px-4 py-2 font-mono text-[11px] font-medium text-[var(--muted-ink)]">
                <span>Arrows + Enter to launch</span>
                <span>Esc to close</span>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </CommandPaletteContext.Provider>
  );
}
