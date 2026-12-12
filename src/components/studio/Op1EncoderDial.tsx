"use client";

import { useRef } from "react";
import {
  clampEncoderValue,
  OP1_CHANNELS,
  type Op1ChannelId,
  valueToDialAngle,
} from "@/lib/design/tokens-v4";

export interface Op1EncoderDialProps {
  label: string;
  value: number;
  min: number;
  max: number;
  step?: number;
  defaultValue?: number;
  unit?: string;
  channel: Op1ChannelId;
  onChange?: (next: number) => void;
  readOnly?: boolean;
  displayValue?: string;
}

export function Op1EncoderDial({
  label,
  value,
  min,
  max,
  step = 1,
  defaultValue,
  unit = "",
  channel,
  onChange,
  readOnly = false,
  displayValue,
}: Op1EncoderDialProps) {
  const dragStartRef = useRef<{ y: number; value: number } | null>(null);
  const spec = OP1_CHANNELS[channel];
  const angle = valueToDialAngle(value, min, max);
  const formatted = displayValue ?? `${value}${unit}`;
  const interactive = !readOnly && typeof onChange === "function";

  const emit = (candidate: number) => {
    if (!interactive || !onChange) {
      return;
    }
    const clamped = clampEncoderValue(candidate, min, max, step);
    if (clamped !== value) {
      onChange(clamped);
    }
  };

  const handlePointerDown = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!interactive) {
      return;
    }
    event.currentTarget.setPointerCapture(event.pointerId);
    dragStartRef.current = { y: event.clientY, value };
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLButtonElement>) => {
    if (!interactive || !dragStartRef.current) {
      return;
    }
    const deltaPx = dragStartRef.current.y - event.clientY;
    const span = Math.max(step, max - min);
    const deltaValue = (deltaPx / 120) * span;
    emit(dragStartRef.current.value + deltaValue);
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (!interactive) {
      return;
    }
    const coarse = event.shiftKey ? step * 5 : step;
    if (event.key === "ArrowUp" || event.key === "ArrowRight") {
      event.preventDefault();
      emit(value + coarse);
    } else if (event.key === "ArrowDown" || event.key === "ArrowLeft") {
      event.preventDefault();
      emit(value - coarse);
    } else if (event.key === "Home") {
      event.preventDefault();
      emit(min);
    } else if (event.key === "End") {
      event.preventDefault();
      emit(max);
    }
  };

  return (
    <div className="flex flex-col items-center gap-1 select-none">
      <button
        type="button"
        role="slider"
        aria-label={label}
        aria-valuemin={min}
        aria-valuemax={max}
        aria-valuenow={value}
        aria-valuetext={formatted}
        aria-readonly={!interactive}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerCancel={handlePointerUp}
        onKeyDown={handleKeyDown}
        onDoubleClick={() => {
          if (interactive && typeof defaultValue === "number") {
            emit(defaultValue);
          }
        }}
        title={
          interactive
            ? `${label}: ${formatted} (drag vertically or use arrow keys)`
            : `${label}: ${formatted}`
        }
        className={`group relative flex h-10 w-10 items-center justify-center rounded-full transition-transform ${
          interactive
            ? "cursor-ns-resize hover:scale-105 active:scale-95"
            : "cursor-default"
        }`}
      >
        <svg viewBox="0 0 36 36" className="h-9 w-9" aria-hidden="true">
          <circle
            cx="18"
            cy="18"
            r="15.5"
            fill="none"
            stroke={spec.cssVar}
            strokeWidth="2.1"
          />
          <circle cx="18" cy="18" r="11.2" fill={spec.cssVar} />
          <g transform={`rotate(${angle} 18 18)`}>
            <line
              x1="18"
              y1="8.6"
              x2="18"
              y2="14.8"
              stroke="var(--card)"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
          </g>
        </svg>
      </button>

      <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[var(--quiet-ink)]">
        {label}
      </span>
      <span className="font-mono text-[10.5px] font-bold tabular-nums text-[var(--ink)]">
        {formatted}
      </span>
    </div>
  );
}
