"use client";

import {
  Op1EncoderDial,
  type Op1EncoderDialProps,
} from "@/components/studio/Op1EncoderDial";

interface Op1EncoderStripProps {
  dials: readonly Op1EncoderDialProps[];
  heading?: string;
  compact?: boolean;
  className?: string;
}

export function Op1EncoderStrip({
  dials,
  heading,
  compact = false,
  className = "",
}: Op1EncoderStripProps) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {heading && (
        <span className="block font-mono text-[10px] font-semibold uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          {heading}
        </span>
      )}
      <div
        className={`grid grid-cols-4 items-center gap-2 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] ${
          compact ? "px-2.5 py-2" : "px-3 py-2.5"
        }`}
      >
        {dials.map((dial) => (
          <Op1EncoderDial key={`${dial.channel}-${dial.label}`} {...dial} />
        ))}
      </div>
    </div>
  );
}
