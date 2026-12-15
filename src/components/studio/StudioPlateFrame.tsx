"use client";

import type * as React from "react";

export type StudioPlateChannel = "orange" | "blue" | "green" | "ochre";

const CHANNEL_TEXT_VAR: Record<StudioPlateChannel, string> = {
  orange: "var(--op-orange)",
  blue: "var(--op-blue)",
  green: "var(--op-green)",
  ochre: "var(--op-ochre)",
};

export interface StudioPlateFrameProps {
  plateCode: string;
  title: string;
  channel?: StudioPlateChannel;
  hint?: string;
  readout?: React.ReactNode;
  topActions?: React.ReactNode;
  footer?: React.ReactNode;
  dragging?: boolean;
  className?: string;
  onDragOver?: React.DragEventHandler<HTMLDivElement>;
  onDragLeave?: React.DragEventHandler<HTMLDivElement>;
  onDrop?: React.DragEventHandler<HTMLDivElement>;
  children: React.ReactNode;
}

export function StudioPlateFrame({
  plateCode,
  title,
  channel = "orange",
  hint = "Local canvas / 0 KB uploaded",
  readout,
  topActions,
  footer,
  dragging = false,
  className = "",
  onDragOver,
  onDragLeave,
  onDrop,
  children,
}: StudioPlateFrameProps) {
  return (
    <div
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      data-plate-frame=""
      className={`studio-plate-frame dittoh-fade-group relative rounded-[4px] border p-3.5 transition-colors sm:p-4 ${
        dragging
          ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
          : "border-[var(--rule-strong)] bg-[var(--panel)]"
      } ${className}`}
    >
      {/* 4 Hairline Registration Corner Ticks */}
      <span className="studio-plate-tick" data-pos="tl" aria-hidden="true" />
      <span className="studio-plate-tick" data-pos="tr" aria-hidden="true" />
      <span className="studio-plate-tick" data-pos="bl" aria-hidden="true" />
      <span className="studio-plate-tick" data-pos="br" aria-hidden="true" />

      {/* Top Corner Metadata Row (zero leading dot) */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-[var(--rule)] pb-2.5">
        <div className="flex min-w-0 max-w-full items-center gap-2">
          <span
            className="shrink-0 whitespace-nowrap font-mono text-[10.5px] font-bold uppercase tracking-[0.16em]"
            style={{ color: CHANNEL_TEXT_VAR[channel] }}
          >
            {plateCode}
          </span>
          <span className="font-mono text-[10.5px] text-[var(--quiet-ink)]" aria-hidden="true">
            /
          </span>
          <span className="truncate font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[var(--muted-ink)]">
            {title}
          </span>
        </div>

        {topActions ? (
          <div className="flex max-w-full flex-wrap items-center gap-1.5">
            {topActions}
          </div>
        ) : null}
      </div>

      {/* Main Live Studio Artboard */}
      <div className="relative min-w-0">{children}</div>

      {/* Bottom Corner Telemetry Row */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[var(--rule)] pt-2.5 font-mono text-[10.5px]">
        <span className="font-medium uppercase tracking-[0.11em] text-[var(--muted-ink)]">
          {hint}
        </span>
        {readout ? (
          <span className="font-semibold text-[var(--ink)]" aria-live="polite">
            {readout}
          </span>
        ) : null}
      </div>

      {/* Optional Export Dock / Status Footer */}
      {footer ? <div className="mt-3.5">{footer}</div> : null}
    </div>
  );
}
