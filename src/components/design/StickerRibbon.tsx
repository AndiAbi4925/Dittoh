import type * as React from "react";
import type { Op1ChannelId } from "@/lib/design/tokens-v4";

const CHANNEL_BG: Record<Op1ChannelId, string> = {
  orange: "var(--op-orange)",
  blue: "var(--op-blue)",
  green: "var(--op-green)",
  ochre: "var(--op-ochre-fill)",
};

export interface StickerRibbonProps {
  children: React.ReactNode;
  channel?: Op1ChannelId;
  size?: "sm" | "md" | "lg";
  tiltDeg?: number;
  as?: "h1" | "h2" | "h3" | "div" | "span";
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<StickerRibbonProps["size"]>, string> = {
  sm: "border-[4px] px-3.5 py-1.5 text-xl leading-[1.15] sm:text-2xl",
  md: "border-[5px] px-5 py-2.5 text-2xl leading-[1.12] sm:text-3xl md:text-4xl",
  lg: "border-[6px] px-6 py-3 text-3xl leading-[1.08] sm:text-4xl md:text-[44px]",
};

export function StickerRibbon({
  children,
  channel = "orange",
  size = "md",
  tiltDeg = -1.5,
  as: Tag = "h2",
  className = "",
}: StickerRibbonProps) {
  return (
    <Tag
      data-theme-preserve="true"
      className={`dittoh-sticker-ribbon font-sticker font-normal tracking-normal ${SIZE_CLASSES[size]} ${className}`}
      style={{
        backgroundColor: CHANNEL_BG[channel],
        transform: `rotate(${tiltDeg}deg)`,
      }}
    >
      {children}
    </Tag>
  );
}

/**
 * Exact 4-font cutout collage matching the approved Figma hero sticker:
 * Space Grotesk (Bold), Suez One, Sriracha, and Tac One on #ff5722 with thick white cutout border.
 */
export function HeroCollageSticker({ className = "" }: { className?: string }) {
  return (
    <div
      data-theme-preserve="true"
      className={`dittoh-sticker-ribbon inline-block max-w-full border-[5px] px-5 py-2.5 sm:border-[6px] sm:px-9 sm:py-3.5 md:px-11 md:py-4 ${className}`}
      style={{
        backgroundColor: "var(--op-orange)",
        transform: "rotate(-1.35deg)",
      }}
    >
      <span className="block whitespace-nowrap text-[clamp(2.55rem,9.2vw,6.75rem)] leading-[0.98] tracking-[-0.02em] text-[var(--pure-white)]">
        <span className="font-display font-bold">C</span>
        <span className="font-suez font-normal">r</span>
        <span className="font-display font-bold">e</span>
        <span className="font-sticker font-normal">a</span>
        <span className="font-display font-bold">t</span>
        <span className="font-tac font-normal">i</span>
        <span className="font-display font-bold">v</span>
        <span className="font-sticker font-normal">e</span>
        <span className="font-display font-bold"> T</span>
        <span className="font-suez font-normal">o</span>
        <span className="font-display font-bold">ol</span>
      </span>
    </div>
  );
}

/**
 * Bold sweeping hand-painted orange brush loop accent for the editorial footer.
 */
export function FooterBrushStroke({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 680 180"
      fill="none"
      aria-hidden="true"
      className={`pointer-events-none select-none ${className}`}
    >
      <path
        d="M12 162 C 132 138, 250 108, 272 64 C 292 24, 214 10, 178 36 C 142 62, 166 130, 274 148 C 396 168, 536 122, 668 48"
        stroke="var(--op-orange)"
        strokeWidth="22"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M24 156 C 140 132, 246 104, 266 64 C 284 28, 216 18, 184 40 C 152 62, 174 124, 278 142 C 396 162, 532 118, 662 44"
        stroke="var(--pure-white)"
        strokeOpacity="0.28"
        strokeWidth="3.5"
        strokeLinecap="round"
        strokeDasharray="18 14 42 12"
      />
      <path
        d="M6 170 C 136 146, 258 114, 280 68 C 300 26, 214 6, 172 34 C 134 60, 158 136, 270 156 C 400 178, 542 130, 674 56"
        stroke="var(--op-orange)"
        strokeOpacity="0.42"
        strokeWidth="6"
        strokeLinecap="round"
        strokeDasharray="36 10 16 18"
      />
    </svg>
  );
}
