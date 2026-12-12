"use client";

import { useRef } from "react";
import {
  SOCIAL_ACCENT_SWATCHES,
  type SocialBackdropMode,
  type SocialCardKind,
  type SocialMockupConfig,
  type SocialMotionStyle,
  type SocialSurfaceTheme,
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

const INPUT_CLASS =
  "w-full rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-2.5 py-1.5 text-xs text-[var(--ink)] focus:border-[var(--ink)] focus:outline-none";

export function SocialMockupControls({
  config,
  onPatch,
  onUploadAvatar,
  hasAvatar = false,
  onClearAvatar,
}: SocialMockupControlsProps) {
  const avatarInputRef = useRef<HTMLInputElement | null>(null);
  const supportsAvatar =
    config.kind === "thread-post" ||
    config.kind === "follow-pill" ||
    config.kind === "rating-card";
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

      <div className="space-y-3 border-t border-[var(--rule)] pt-3">
        <span className="block font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
          Card Content
        </span>

        {config.kind === "ios-widget" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(["4x2", "2x2"] as const).map((sz) => (
                <button
                  key={sz}
                  type="button"
                  aria-pressed={config.widgetSize === sz}
                  onClick={() => onPatch({ widgetSize: sz })}
                  className={`rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold ${
                    config.widgetSize === sz
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
                  }`}
                >
                  Widget {sz}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Widget app label"
                value={config.widgetAppLabel}
                onChange={(e) => onPatch({ widgetAppLabel: e.target.value })}
                placeholder="DITTOH STUDIO"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Widget timestamp"
                value={config.timestamp}
                onChange={(e) => onPatch({ timestamp: e.target.value })}
                placeholder="2m ago"
                className={INPUT_CLASS}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Widget primary metric"
                value={config.widgetMetric}
                onChange={(e) => onPatch({ widgetMetric: e.target.value })}
                placeholder="14,820"
                className={`${INPUT_CLASS} font-mono font-semibold`}
              />
              <input
                type="text"
                aria-label="Widget delta"
                value={config.widgetDelta}
                onChange={(e) => onPatch({ widgetDelta: e.target.value })}
                placeholder="+24.8%"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <input
              type="text"
              aria-label="Widget caption"
              value={config.widgetCaption}
              onChange={(e) => onPatch({ widgetCaption: e.target.value })}
              placeholder="Local exports shipped this week"
              className={INPUT_CLASS}
            />
          </div>
        )}

        {config.kind === "thread-post" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Author name"
                value={config.displayName}
                onChange={(e) => onPatch({ displayName: e.target.value })}
                placeholder="Nadia Hartono"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Author handle"
                value={config.handle}
                onChange={(e) => onPatch({ handle: e.target.value })}
                placeholder="@nadia.builds"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <textarea
              rows={3}
              aria-label="Post body"
              value={config.postBody}
              onChange={(e) => onPatch({ postBody: e.target.value })}
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-3 gap-2">
              <input
                type="text"
                aria-label="Reply count"
                value={config.replyCount}
                onChange={(e) => onPatch({ replyCount: e.target.value })}
                placeholder="48"
                className={`${INPUT_CLASS} font-mono`}
              />
              <input
                type="text"
                aria-label="Repost count"
                value={config.repostCount}
                onChange={(e) => onPatch({ repostCount: e.target.value })}
                placeholder="192"
                className={`${INPUT_CLASS} font-mono`}
              />
              <input
                type="text"
                aria-label="Like count"
                value={config.likeCount}
                onChange={(e) => onPatch({ likeCount: e.target.value })}
                placeholder="1.4K"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>
        )}

        {config.kind === "message-bubble" && (
          <div className="space-y-2.5">
            <div className="grid grid-cols-2 gap-1.5">
              {(["imessage", "whatsapp"] as const).map((plat) => (
                <button
                  key={plat}
                  type="button"
                  aria-pressed={config.bubblePlatform === plat}
                  onClick={() => onPatch({ bubblePlatform: plat })}
                  className={`rounded-[8px] border px-2.5 py-1.5 font-mono text-[11px] font-semibold ${
                    config.bubblePlatform === plat
                      ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
                  }`}
                >
                  {plat === "imessage" ? "iMessage" : "WhatsApp"}
                </button>
              ))}
            </div>
            <label className="flex cursor-pointer items-center justify-between rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-1.5 text-xs">
              <span>Incoming bubble (left tail)</span>
              <input
                type="checkbox"
                checked={config.bubbleIncoming}
                onChange={(e) => onPatch({ bubbleIncoming: e.target.checked })}
                className="h-4 w-4 accent-[var(--highlight)]"
              />
            </label>
            <textarea
              rows={2}
              aria-label="Message text"
              value={config.bubbleText}
              onChange={(e) => onPatch({ bubbleText: e.target.value })}
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Delivery receipt"
                value={config.bubbleReceipt}
                onChange={(e) => onPatch({ bubbleReceipt: e.target.value })}
                placeholder="Delivered"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Message timestamp"
                value={config.timestamp}
                onChange={(e) => onPatch({ timestamp: e.target.value })}
                placeholder="10:42"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
          </div>
        )}

        {config.kind === "follow-pill" && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Creator name"
                value={config.displayName}
                onChange={(e) => onPatch({ displayName: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Creator handle"
                value={config.handle}
                onChange={(e) => onPatch({ handle: e.target.value })}
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Follower count"
                value={config.followerCount}
                onChange={(e) => onPatch({ followerCount: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Follow button text"
                value={config.followCta}
                onChange={(e) => onPatch({ followCta: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}

        {config.kind === "rating-card" && (
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-[var(--muted-ink)]">
                Star rating
              </span>
              <div className="flex gap-1">
                {[1, 2, 3, 4, 5].map((score) => (
                  <button
                    key={score}
                    type="button"
                    aria-pressed={config.ratingScore === score}
                    onClick={() => onPatch({ ratingScore: score })}
                    className={`h-7 w-7 rounded-[6px] border font-mono text-xs font-bold ${
                      config.ratingScore === score
                        ? "border-[var(--highlight)] bg-[var(--ink)] text-[var(--paper)]"
                        : "border-[var(--rule)] bg-[var(--paper)] text-[var(--ink)]"
                    }`}
                  >
                    {score}
                  </button>
                ))}
              </div>
            </div>
            <textarea
              rows={3}
              aria-label="Testimonial quote"
              value={config.ratingQuote}
              onChange={(e) => onPatch({ ratingQuote: e.target.value })}
              className={INPUT_CLASS}
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Reviewer name"
                value={config.displayName}
                onChange={(e) => onPatch({ displayName: e.target.value })}
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Reviewer source"
                value={config.ratingSource}
                onChange={(e) => onPatch({ ratingSource: e.target.value })}
                className={INPUT_CLASS}
              />
            </div>
          </div>
        )}

        {config.kind === "location-pill" && (
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            <input
              type="text"
              aria-label="Location title"
              value={config.locationTitle}
              onChange={(e) => onPatch({ locationTitle: e.target.value })}
              placeholder="Shibuya Crossing"
              className={INPUT_CLASS}
            />
            <input
              type="text"
              aria-label="Location coordinates or city"
              value={config.locationMeta}
              onChange={(e) => onPatch({ locationMeta: e.target.value })}
              placeholder="Tokyo, JP · 35.6595 N"
              className={`${INPUT_CLASS} font-mono`}
            />
          </div>
        )}

        {config.kind === "macos-toast" && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                aria-label="Notification app name"
                value={config.toastApp}
                onChange={(e) => onPatch({ toastApp: e.target.value })}
                placeholder="Dittoh"
                className={INPUT_CLASS}
              />
              <input
                type="text"
                aria-label="Notification time"
                value={config.timestamp}
                onChange={(e) => onPatch({ timestamp: e.target.value })}
                placeholder="now"
                className={`${INPUT_CLASS} font-mono`}
              />
            </div>
            <input
              type="text"
              aria-label="Notification title"
              value={config.toastTitle}
              onChange={(e) => onPatch({ toastTitle: e.target.value })}
              placeholder="Export Complete"
              className={INPUT_CLASS}
            />
            <input
              type="text"
              aria-label="Notification message"
              value={config.toastBody}
              onChange={(e) => onPatch({ toastBody: e.target.value })}
              placeholder="launch-overlay-4k.png saved to Downloads"
              className={INPUT_CLASS}
            />
          </div>
        )}
      </div>

      <div className="space-y-3 border-t border-[var(--rule)] pt-3">
        <div className="flex items-center justify-between">
          <span className="font-mono text-[10px] font-medium uppercase tracking-[0.18em] text-[var(--quiet-ink)]">
            Accent & Identity
          </span>
          <span className="font-mono text-[10px] text-[var(--muted-ink)]">
            {config.accentHex.toUpperCase()}
          </span>
        </div>
        <div className="flex flex-wrap items-center gap-1.5">
          {SOCIAL_ACCENT_SWATCHES.map((hex) => {
            const active = config.accentHex.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Set accent color ${hex}`}
                aria-pressed={active}
                onClick={() => onPatch({ accentHex: hex })}
                data-theme-preserve="true"
                className={`h-7 w-7 rounded-full border transition-transform hover:scale-105 ${
                  active
                    ? "border-[var(--ink)] ring-2 ring-[var(--highlight)] ring-offset-1"
                    : "border-[var(--rule-strong)]"
                }`}
                style={{ backgroundColor: hex }}
              />
            );
          })}
          <label className="inline-flex h-7 cursor-pointer items-center rounded-full border border-[var(--rule)] bg-[var(--paper)] px-2 font-mono text-[10px] text-[var(--ink)]">
            <input
              type="color"
              aria-label="Custom accent color"
              value={config.accentHex}
              onChange={(e) => onPatch({ accentHex: e.target.value })}
              className="mr-1 h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
            />
            Hex
          </label>
        </div>

        {supportsAvatar && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-2">
            <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-[var(--ink)]">
              <input
                type="checkbox"
                checked={config.verified}
                onChange={(e) => onPatch({ verified: e.target.checked })}
                className="h-4 w-4 accent-[var(--highlight)]"
              />
              <span>Verified badge</span>
            </label>
            <div className="flex items-center gap-1.5">
              <input
                ref={avatarInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file && onUploadAvatar) {
                    onUploadAvatar(file);
                  }
                  e.currentTarget.value = "";
                }}
              />
              <button
                type="button"
                onClick={() => avatarInputRef.current?.click()}
                className="rounded-full border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1 font-mono text-[10px] font-medium text-[var(--ink)] hover:border-[var(--ink)]"
              >
                {hasAvatar ? "Replace Avatar" : "Avatar Photo"}
              </button>
              {hasAvatar && onClearAvatar && (
                <button
                  type="button"
                  onClick={onClearAvatar}
                  className="rounded-full border border-[var(--rule)] px-2 py-1 font-mono text-[10px] text-[var(--muted-ink)] hover:text-[var(--ink)]"
                >
                  Clear
                </button>
              )}
            </div>
          </div>
        )}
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
