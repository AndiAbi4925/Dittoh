"use client";

import { CHAT_PLATFORM_LIST } from "@/lib/social/chat-themes";
import type { ChatAspectId, ChatStoryConfig } from "@/lib/social/chat-types";

interface ChatPlatformControlsProps {
  config: ChatStoryConfig;
  onPatch: (partial: Partial<ChatStoryConfig>) => void;
}

const ASPECTS: ReadonlyArray<{ id: ChatAspectId; label: string; note: string }> =
  [
    { id: "9:16", label: "9:16", note: "Reels / TikTok" },
    { id: "4:5", label: "4:5", note: "IG Portrait" },
    { id: "1:1", label: "1:1", note: "Square Feed" },
  ];

export function ChatPlatformControls({
  config,
  onPatch,
}: ChatPlatformControlsProps) {
  return (
    <div className="space-y-4 rounded-[12px] border border-[var(--rule)] bg-[var(--card)] p-4">
      <div className="space-y-2">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Platform Theme
        </span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
          {CHAT_PLATFORM_LIST.map((plat) => {
            const active = config.platform === plat.id;
            return (
              <button
                key={plat.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ platform: plat.id })}
                className={`flex items-center gap-2 rounded-[8px] border px-2.5 py-2 text-left transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <span
                  aria-hidden="true"
                  data-theme-preserve="true"
                  className="h-2.5 w-2.5 shrink-0 rounded-full"
                  style={{ backgroundColor: plat.accentHex }}
                />
                <span className="truncate font-mono text-[10.5px] font-semibold">
                  {plat.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="space-y-2 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Canvas Aspect Ratio
        </span>
        <div className="grid grid-cols-3 gap-1.5">
          {ASPECTS.map((item) => {
            const active = config.aspect === item.id;
            return (
              <button
                key={item.id}
                type="button"
                aria-pressed={active}
                onClick={() => onPatch({ aspect: item.id })}
                className={`rounded-[8px] border px-2 py-1.5 text-center transition-colors ${
                  active
                    ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                    : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)] hover:border-[var(--ink)]"
                }`}
              >
                <span className="block font-mono text-xs font-bold">
                  {item.label}
                </span>
                <span
                  className={`block font-mono text-[9.5px] ${
                    active ? "text-[var(--paper)]/75" : "text-[var(--muted-ink)]"
                  }`}
                >
                  {item.note}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-[var(--rule)] pt-3">
        <label className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--quiet-ink)]">
            Contact
          </span>
          <input
            type="text"
            maxLength={28}
            value={config.contactName}
            onChange={(e) => onPatch({ contactName: e.target.value })}
            className="w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </label>
        <label className="space-y-1">
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-[var(--quiet-ink)]">
            Status
          </span>
          <input
            type="text"
            maxLength={36}
            value={config.contactSubtitle}
            onChange={(e) => onPatch({ contactSubtitle: e.target.value })}
            className="w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 gap-2 border-t border-[var(--rule)] pt-3">
        {(
          [
            { key: "showHeader", label: "Top Header Bar" },
            { key: "showComposer", label: "Bottom Input" },
            { key: "showTypingIndicator", label: "Typing Dots" },
            { key: "transparentStage", label: "Alpha Overlay" },
          ] as const
        ).map((opt) => (
          <label
            key={opt.key}
            className="flex cursor-pointer items-center justify-between rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--ink)]"
          >
            <span>{opt.label}</span>
            <input
              type="checkbox"
              checked={config[opt.key]}
              onChange={(e) => onPatch({ [opt.key]: e.target.checked })}
              className="h-3.5 w-3.5 accent-[var(--highlight)]"
            />
          </label>
        ))}
      </div>
    </div>
  );
}
