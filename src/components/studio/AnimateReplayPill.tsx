"use client";

import { IconPause, IconPlay } from "@/components/BrandMark";

interface AnimateReplayPillProps {
  playing: boolean;
  onToggle: () => void;
  idleLabel?: string;
  playingLabel?: string;
  disabled?: boolean;
}

export function AnimateReplayPill({
  playing,
  onToggle,
  idleLabel = "Animate · 60fps",
  playingLabel = "Playing",
  disabled = false,
}: AnimateReplayPillProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onToggle}
      aria-pressed={playing}
      className={`dittoh-fade-group dittoh-shadow-sm inline-flex shrink-0 items-center gap-2 whitespace-nowrap rounded-full border px-3.5 py-1.5 font-mono text-[11px] font-semibold tracking-[0.06em] backdrop-blur-md transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
        playing
          ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
          : "border-[var(--rule)] bg-[var(--pill)] text-[var(--ink)] hover:border-[var(--ink)]"
      }`}
    >
      <span
        className={`inline-flex items-center ${
          playing ? "text-[var(--highlight)]" : "text-[var(--ink)]"
        }`}
      >
        {playing ? (
          <IconPause className="h-3 w-3" />
        ) : (
          <IconPlay className="h-3 w-3" />
        )}
      </span>
      <span>{playing ? playingLabel : idleLabel}</span>
    </button>
  );
}
