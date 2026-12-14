import * as React from "react";
import {
  pathOf,
  type Flat,
  type KeyMark,
  type LegendKey,
  type LineTone,
  type SolidPaths,
  type Tone,
} from "@/lib/iso";

interface IsoSolidProps {
  paths: SolidPaths;
  tone?: Tone;
  crease?: Tone | "none";
  halo?: boolean;
  lit?: boolean;
  flat?: boolean;
  className?: string;
  inner?: React.ReactNode;
  children?: React.ReactNode;
}

export function IsoSolid({
  paths,
  tone = "hi",
  crease = "faint",
  halo = false,
  lit = false,
  flat = false,
  className,
  inner,
  children,
}: IsoSolidProps) {
  return (
    <g
      className={className ? `iso-solid ${className}` : "iso-solid"}
      data-lit={lit ? "" : undefined}
    >
      {halo ? <path className="iso-halo" d={paths.fill} /> : null}
      <path className="iso-fill" d={paths.fill} />
      {flat
        ? null
        : paths.shades.map((d, shade) =>
            d ? (
              <path
                key={shade}
                className="iso-shade"
                data-shade={shade}
                d={d}
              />
            ) : null
          )}
      {flat ? null : <path className="iso-top" d={paths.top} />}
      {crease === "none" || !paths.crease ? null : (
        <path className="iso-line iso-crease" data-tone={crease} d={paths.crease} />
      )}
      {crease === "none" || !paths.bevel ? null : (
        <path className="iso-line iso-bevel" data-tone={crease} d={paths.bevel} />
      )}
      {inner}
      <path className="iso-line iso-edge" data-tone={tone} d={paths.outline} />
      {children}
    </g>
  );
}

interface IsoLineProps {
  d: string;
  tone?: LineTone;
  dotted?: boolean;
  dashed?: boolean;
  flow?: boolean;
  className?: string;
}

export function IsoLine({
  d,
  tone = "lo",
  dotted = false,
  dashed = false,
  flow = false,
  className,
}: IsoLineProps) {
  if (!d) return null;
  return (
    <path
      className={className ? `iso-line ${className}` : "iso-line"}
      data-tone={tone}
      data-dotted={dotted ? "" : undefined}
      data-dashed={dashed ? "" : undefined}
      data-flow={flow ? "" : undefined}
      d={d}
    />
  );
}

interface IsoWireProps {
  from: Flat;
  to: Flat;
  via?: Flat[];
  tone?: LineTone;
  dotted?: boolean;
  dashed?: boolean;
  flow?: boolean;
  ends?: "both" | "from" | "to" | "none";
  size?: number;
}

const tenthNum = (value: number) => Math.round(value * 10) / 10;

export function IsoWire({
  from,
  to,
  via = [],
  tone = "lo",
  dotted = false,
  dashed = false,
  flow = false,
  ends = "both",
  size = 1.4,
}: IsoWireProps) {
  return (
    <g className="iso-wire" data-tone={tone}>
      <IsoLine
        d={pathOf([from, ...via, to])}
        tone={tone}
        dotted={dotted}
        dashed={dashed}
        flow={flow}
      />
      {ends === "both" || ends === "from" ? (
        <circle
          className="iso-wire-end"
          cx={tenthNum(from[0])}
          cy={tenthNum(from[1])}
          r={size}
        />
      ) : null}
      {ends === "both" || ends === "to" ? (
        <circle
          className="iso-wire-end"
          cx={tenthNum(to[0])}
          cy={tenthNum(to[1])}
          r={size}
        />
      ) : null}
    </g>
  );
}

export function IsoDots({
  points,
  size = 0.7,
  tone = "mid",
}: {
  points: Flat[];
  size?: number;
  tone?: Tone | "lit" | "green";
}) {
  return (
    <g className="iso-dots" data-tone={tone}>
      {points.map(([x, y], index) => (
        <circle key={index} cx={tenthNum(x)} cy={tenthNum(y)} r={size} />
      ))}
    </g>
  );
}

export function IsoFaceText({
  transform,
  children,
  size = 4.2,
  tone = "mid",
  anchor = "start",
}: {
  transform: string;
  children: React.ReactNode;
  size?: number;
  tone?: Tone | "lit";
  anchor?: "start" | "middle" | "end";
}) {
  return (
    <text
      className="iso-face-text"
      data-tone={tone}
      transform={transform}
      fontSize={size}
      textAnchor={anchor}
    >
      {children}
    </text>
  );
}

function IsoSwatch({ mark }: { mark: KeyMark }) {
  const strokeColor =
    mark === "lit" || mark === "red"
      ? "var(--iso-lit)"
      : mark === "green"
        ? "var(--iso-green)"
        : mark === "blue"
          ? "var(--iso-blue)"
          : mark === "ochre"
            ? "var(--iso-ochre)"
            : mark === "dim"
              ? "var(--iso-lo)"
              : "var(--iso-hi)";

  if (mark === "raised" || mark === "flat" || mark === "lit") {
    return (
      <svg
        className="h-2.5 w-4 shrink-0 overflow-visible"
        viewBox="0 0 16 10"
        aria-hidden="true"
      >
        <path
          fill="none"
          stroke={strokeColor}
          strokeWidth="1.1"
          strokeLinecap="round"
          strokeLinejoin="round"
          d={
            mark === "flat"
              ? "M2 6.5 8 3.5 14 6.5 8 9.5Z"
              : "M2 4.5 8 1.5 14 4.5 14 6 8 9 2 6Z"
          }
        />
        {mark === "flat" ? null : (
          <path
            fill="none"
            stroke="var(--iso-lo)"
            strokeWidth="0.9"
            d="M2 4.5 8 7.5 14 4.5"
          />
        )}
      </svg>
    );
  }
  return (
    <svg
      className="h-2.5 w-4 shrink-0 overflow-visible"
      viewBox="0 0 16 10"
      aria-hidden="true"
    >
      <path
        fill="none"
        stroke={strokeColor}
        strokeWidth={mark === "dotted" ? "1.4" : "1.1"}
        strokeDasharray={
          mark === "dotted"
            ? "0.1 3"
            : mark === "dashed"
              ? "3 2.5"
              : undefined
        }
        strokeLinecap="round"
        d="M1.5 5h13"
      />
    </svg>
  );
}

export interface IsoPlateProps {
  id?: string;
  fig: string;
  title: string;
  hint?: React.ReactNode;
  readout?: React.ReactNode;
  keys?: LegendKey[];
  caption?: React.ReactNode;
  theme?: "auto" | "light" | "dark";
  actions?: React.ReactNode;
  children: React.ReactNode;
}

export function IsoPlate({
  id,
  fig,
  title,
  hint,
  readout,
  keys = [],
  caption,
  theme = "auto",
  actions,
  children,
}: IsoPlateProps) {
  return (
    <figure
      id={id}
      className="iso-scope dittoh-fade-group scroll-mt-24 space-y-3"
      data-plate-root=""
      data-iso-theme={theme === "auto" ? undefined : theme}
    >
      <div className="iso-plate">
        <div className="iso-plate-corners" aria-hidden="true">
          <span className="iso-plate-corner" data-corner="fig">
            {fig}
          </span>
          <span className="iso-plate-corner" data-corner="title">
            {title}
          </span>
          {hint ? (
            <span className="iso-plate-corner" data-corner="hint">
              {hint}
            </span>
          ) : null}
          <span
            className="iso-plate-corner"
            data-corner="readout"
            data-plate-readout=""
          >
            {readout}
          </span>
        </div>

        {children}
      </div>

      {(keys.length > 0 || caption || actions) && (
        <figcaption className="flex flex-col justify-between gap-3 pt-0.5 text-sm text-[var(--muted-ink)] sm:flex-row sm:items-start">
          <div className="space-y-2">
            {keys.length > 0 && (
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs">
                {keys.map((item) => (
                  <span
                    key={item.label}
                    className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[var(--muted-ink)]"
                  >
                    <IsoSwatch mark={item.mark} />
                    <span>{item.label}</span>
                  </span>
                ))}
              </div>
            )}
            {caption ? (
              <p className="max-w-2xl text-sm leading-relaxed text-[var(--muted-ink)]">
                {caption}
              </p>
            ) : null}
          </div>

          {actions ? (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          ) : null}
        </figcaption>
      )}
    </figure>
  );
}
