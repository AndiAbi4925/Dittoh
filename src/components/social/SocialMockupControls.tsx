"use client";

import type {
  SocialBackdropMode,
  SocialCardKind,
  SocialMockupConfig,
  SocialMotionStyle,
  SocialSurfaceTheme,
} from "@/lib/social/mockup-types";

export interface SocialMockupControlsProps {
  config: SocialMockupConfig;
  onPatch: (partial: Partial<SocialMockupConfig>) => void;
  onUploadAvatar?: (file: File) => void;
  hasAvatar?: boolean;
  onClearAvatar?: () => void;
}

const CARD_KINDS: ReadonlyArray<{ id: SocialCardKind; label: string }> = [
  { id: "ios-widget", label: "iOS Widget" },
  { id: "thread-post", label: "Thread Post" },
  { id: "message-bubble", label: "Msg Bubble" },
  { id: "follow-pill", label: "Follow Pill" },
  { id: "rating-card", label: "Rating Card" },
  { id: "location-pill", label: "Location" },
  { id: "macos-toast", label: "macOS Toast" },
];

const SURFACE_THEMES: ReadonlyArray<{ id: SocialSurfaceTheme; label: string }> =
  [
    { id: "warm-paper", label: "Warm Paper" },
    { id: "light-glass", label: "Light Glass" },
    { id: "dark-oled", label: "Dark OLED" },
    { id: "cobalt-frost", label: "Cobalt" },
  ];

const MOTION_STYLES: ReadonlyArray<{ id: SocialMotionStyle; label: string }> = [
  { id: "spring-pop", label: "Spring Pop" },
  { id: "slide-up", label: "Slide Up" },
  { id: "float-tilt", label: "Float Tilt" },
];

const BACKDROPS: ReadonlyArray<{ id: SocialBackdropMode; label: string }> = [
  { id: "checker", label: "Alpha" },
  { id: "paper", label: "Paper" },
  { id: "gradient", label: "Gradient" },
  { id: "dark", label: "Dark" },
];

export function SocialMockupControls({
  config,
  onPatch,
}: SocialMockupControlsProps) {
  return (
    <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="space-y-2">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Overlay Card Type
        </span>
        <div className="flex flex-wrap gap-1.5">
          {CARD_KINDS.map((item) => {
            const active = config.kind === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ kind: item.id })}
                className={`rounded-full border px-3 py-1.5 text-xs font-medium transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-1 gap-3 border-t border-[var(--rule)] pt-3 sm:grid-cols-2">
        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Surface Theme
          </span>
          <div className="grid grid-cols-2 gap-1.5">
            {SURFACE_THEMES.map((theme) => {
              const active = config.theme === theme.id;
              return (
                <button
                  key={theme.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ theme: theme.id })}
                  className={`rounded-[8px] border px-2 py-1.5 font-mono text-[10.5px] font-medium transition-colors ${
                    active
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  {theme.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-1.5">
          <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Motion Entrance
          </span>
          <div className="grid grid-cols-3 gap-1">
            {MOTION_STYLES.map((m) => {
              const active = config.motionStyle === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  aria-pressed={active}
                  onClick={() => onPatch({ motionStyle: m.id })}
                  className={`rounded-[8px] border px-1.5 py-1.5 font-mono text-[10px] font-medium transition-colors ${
                    active
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  {m.label}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="space-y-1.5 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Stage Surface (PNG export stays transparent)
        </span>
        <div className="grid grid-cols-4 gap-1.5">
          {BACKDROPS.map((b) => {
            const active = config.backdrop === b.id;
            return (
              <button
                key={b.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ backdrop: b.id })}
                className={`rounded-full border px-2 py-1 font-mono text-[10.5px] font-medium transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                {b.label}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
