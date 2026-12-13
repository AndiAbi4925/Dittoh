export * from "@/lib/iso/iso-projection";
export * from "@/lib/iso/iso-solids";
export * from "@/lib/iso/iso-details";

import type { Flat, LineTone, Tone } from "@/lib/iso/iso-projection";
import { pathOf, tenth } from "@/lib/iso/iso-projection";
import type { SolidPaths } from "@/lib/iso/iso-solids";

export interface IsoSvgTheme {
  paper: string;
  card: string;
  face: string;
  top: string;
  shades: readonly [string, string, string, string];
  litTop: string;
  litShade: string;
  hi: string;
  mid: string;
  lo: string;
  faint: string;
  lit: string;
  red: string;
  green: string;
  blue: string;
  ochre: string;
  dot: string;
}

export const ISO_THEMES: Record<"light" | "dark", IsoSvgTheme> = {
  light: {
    paper: "#f7f2ea",
    card: "#fbf8f3",
    face: "#ffffff",
    top: "#fdfbf7",
    shades: ["#d8cfbf", "#e2dacb", "#ece4d7", "#f3ede2"],
    litTop: "#fdf5f0",
    litShade: "#f2d6c8",
    hi: "#1f1a14",
    mid: "#655c4f",
    lo: "#998e7c",
    faint: "#cec4b2",
    lit: "#d65530",
    red: "#d65530",
    green: "#2d7a4f",
    blue: "#2b7cd3",
    ochre: "#c98a18",
    dot: "#3d362d",
  },
  dark: {
    paper: "#1b1815",
    card: "#24201b",
    face: "#2e2923",
    top: "#332d26",
    shades: ["#181512", "#1e1a16", "#25201b", "#2c2721"],
    litTop: "#3d2921",
    litShade: "#33211a",
    hi: "#f5f1e8",
    mid: "#a89f92",
    lo: "#6f665a",
    faint: "#433c33",
    lit: "#e86b42",
    red: "#e86b42",
    green: "#52b77d",
    blue: "#4d98eb",
    ochre: "#e4a83a",
    dot: "#e6dfd4",
  },
};

function toneColor(tone: LineTone, theme: IsoSvgTheme): string {
  return theme[tone] ?? theme.lo;
}

export function solidToSvg(
  paths: SolidPaths,
  theme: IsoSvgTheme,
  opts: { tone?: Tone; crease?: Tone | "none"; lit?: boolean; flat?: boolean } = {}
): string {
  const tone = opts.tone ?? "hi";
  const crease = opts.crease ?? "faint";
  const lit = Boolean(opts.lit);
  const flat = Boolean(opts.flat);

  const pieces: string[] = [];
  pieces.push(
    `<path d="${paths.fill}" fill="${lit ? theme.face : theme.card}" stroke="none"/>`
  );
  if (!flat) {
    paths.shades.forEach((d, idx) => {
      if (!d) return;
      const fill = lit ? theme.litShade : theme.shades[idx] ?? theme.shades[0];
      pieces.push(`<path d="${d}" fill="${fill}" stroke="none"/>`);
    });
    pieces.push(
      `<path d="${paths.top}" fill="${lit ? theme.litTop : theme.top}" stroke="none"/>`
    );
  }
  if (crease !== "none" && paths.crease) {
    pieces.push(
      `<path d="${paths.crease}" fill="none" stroke="${toneColor(crease, theme)}" stroke-width="0.7" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }
  if (crease !== "none" && paths.bevel) {
    pieces.push(
      `<path d="${paths.bevel}" fill="none" stroke="${toneColor(crease, theme)}" stroke-width="0.65" stroke-linecap="round" stroke-linejoin="round"/>`
    );
  }
  pieces.push(
    `<path d="${paths.outline}" fill="none" stroke="${lit ? theme.lit : toneColor(tone, theme)}" stroke-width="0.8" stroke-linecap="round" stroke-linejoin="round"/>`
  );
  return `<g>${pieces.join("")}</g>`;
}

export function lineToSvg(
  d: string,
  theme: IsoSvgTheme,
  opts: { tone?: LineTone; dashed?: boolean; dotted?: boolean; width?: number } = {}
): string {
  if (!d) return "";
  const stroke = toneColor(opts.tone ?? "lo", theme);
  const dash = opts.dotted
    ? ' stroke-dasharray="0.1 3.5"'
    : opts.dashed
      ? ' stroke-dasharray="3 3"'
      : "";
  const width = opts.width ?? (opts.dotted ? 1.1 : 0.75);
  return `<path d="${d}" fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linecap="round" stroke-linejoin="round"${dash}/>`;
}

export function wireToSvg(
  from: Flat,
  to: Flat,
  via: Flat[],
  theme: IsoSvgTheme,
  opts: { tone?: LineTone; dashed?: boolean; size?: number } = {}
): string {
  const stroke = toneColor(opts.tone ?? "lo", theme);
  const r = opts.size ?? 1.4;
  return [
    `<g>`,
    lineToSvg(pathOf([from, ...via, to]), theme, opts),
    `<circle cx="${tenth(from[0])}" cy="${tenth(from[1])}" r="${r}" fill="${theme.card}" stroke="${stroke}" stroke-width="0.75"/>`,
    `<circle cx="${tenth(to[0])}" cy="${tenth(to[1])}" r="${r}" fill="${theme.card}" stroke="${stroke}" stroke-width="0.75"/>`,
    `</g>`,
  ].join("");
}

export function dotsToSvg(
  points: Flat[],
  theme: IsoSvgTheme,
  opts: { size?: number; opacity?: number; color?: string } = {}
): string {
  const r = opts.size ?? 0.65;
  const fill = opts.color ?? theme.dot;
  const opacity = opts.opacity ?? 0.45;
  return `<g fill="${fill}" fill-opacity="${opacity}">${points
    .map(([x, y]) => `<circle cx="${tenth(x)}" cy="${tenth(y)}" r="${r}"/>`)
    .join("")}</g>`;
}
