export interface RgbColor {
  r: number;
  g: number;
  b: number;
}

export interface HslColor {
  h: number;
  s: number;
  l: number;
}

export interface OklchColor {
  l: number;
  c: number;
  h: number;
}

export interface CmykColor {
  c: number;
  m: number;
  y: number;
  k: number;
}

export interface ColourAtlasReport {
  hex: string;
  rgb: RgbColor;
  rgbString: string;
  hsl: HslColor;
  hslString: string;
  oklch: OklchColor;
  oklchString: string;
  cmyk: CmykColor;
  cmykString: string;
  luminance: number;
  contrastWhite: number;
  contrastBlack: number;
  aaWhite: boolean;
  aaaWhite: boolean;
  aaBlack: boolean;
  aaaBlack: boolean;
}

export interface TailwindShadeEntry {
  step: number;
  hex: string;
  oklch: string;
  contrastWhite: number;
  contrastBlack: number;
}

export type HarmonyScheme =
  | "complementary"
  | "analogous"
  | "triadic"
  | "split-complementary"
  | "tetradic"
  | "monochromatic";

function clamp01(v: number): number {
  return Math.max(0, Math.min(1, v));
}

function srgbToLinear(c255: number): number {
  const c = clamp01(c255 / 255);
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function linearToSrgb255(lin: number): number {
  const c = clamp01(lin);
  const s = c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055;
  return Math.round(clamp01(s) * 255);
}

export function normalizeHex(raw: string): string | null {
  const m = raw.trim().match(/^#?([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/);
  const digits = m?.[1];
  if (!digits) return null;
  const full =
    digits.length === 3
      ? `${digits.charAt(0)}${digits.charAt(0)}${digits.charAt(1)}${digits.charAt(1)}${digits.charAt(2)}${digits.charAt(2)}`
      : digits;
  return `#${full.toLowerCase()}`;
}

export function hexToRgb(hex: string): RgbColor {
  const norm = normalizeHex(hex) ?? "#000000";
  return {
    r: parseInt(norm.slice(1, 3), 16),
    g: parseInt(norm.slice(3, 5), 16),
    b: parseInt(norm.slice(5, 7), 16),
  };
}

export function rgbToHex({ r, g, b }: RgbColor): string {
  const toHex = (n: number) =>
    Math.max(0, Math.min(255, Math.round(n)))
      .toString(16)
      .padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export function rgbToHsl({ r, g, b }: RgbColor): HslColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const d = max - min;
  const l = (max + min) / 2;
  const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));
  let h = 0;
  if (d !== 0) {
    if (max === rn) h = ((gn - bn) / d) % 6;
    else if (max === gn) h = (bn - rn) / d + 2;
    else h = (rn - gn) / d + 4;
    h *= 60;
    if (h < 0) h += 360;
  }
  return {
    h: Math.round(h),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function rgbToCmyk({ r, g, b }: RgbColor): CmykColor {
  const rn = r / 255;
  const gn = g / 255;
  const bn = b / 255;
  const k = 1 - Math.max(rn, gn, bn);
  if (k >= 0.9999) {
    return { c: 0, m: 0, y: 0, k: 100 };
  }
  return {
    c: Math.round(((1 - rn - k) / (1 - k)) * 100),
    m: Math.round(((1 - gn - k) / (1 - k)) * 100),
    y: Math.round(((1 - bn - k) / (1 - k)) * 100),
    k: Math.round(k * 100),
  };
}

export function rgbToOklch({ r, g, b }: RgbColor): OklchColor {
  const lr = srgbToLinear(r);
  const lg = srgbToLinear(g);
  const lb = srgbToLinear(b);

  const l_ = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m_ = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s_ = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);

  const L = 0.2104542553 * l_ + 0.793617785 * m_ - 0.0040720468 * s_;
  const a = 1.9779984951 * l_ - 2.428592205 * m_ + 0.4505937099 * s_;
  const bk = 0.0259040371 * l_ + 0.7827717662 * m_ - 0.808675766 * s_;

  const C = Math.sqrt(a * a + bk * bk);
  let H = (Math.atan2(bk, a) * 180) / Math.PI;
  if (H < 0) H += 360;

  return {
    l: Math.round(clamp01(L) * 1000) / 1000,
    c: Math.round(Math.max(0, C) * 1000) / 1000,
    h: C < 0.0005 ? 0 : Math.round(H * 10) / 10,
  };
}

export function oklchToRgb({ l, c, h }: OklchColor): RgbColor {
  const hRad = (h * Math.PI) / 180;
  const a = c * Math.cos(hRad);
  const b = c * Math.sin(hRad);

  const l_ = l + 0.3963377774 * a + 0.2158037573 * b;
  const m_ = l - 0.1055613458 * a - 0.0638541728 * b;
  const s_ = l - 0.0894841775 * a - 1.291485548 * b;

  const l3 = l_ * l_ * l_;
  const m3 = m_ * m_ * m_;
  const s3 = s_ * s_ * s_;

  const lr = +4.0767416621 * l3 - 3.3077115913 * m3 + 0.2309699292 * s3;
  const lg = -1.2684380046 * l3 + 2.6097574011 * m3 - 0.3413193965 * s3;
  const lb = -0.0041960863 * l3 - 0.7034186147 * m3 + 1.707614701 * s3;

  return {
    r: linearToSrgb255(lr),
    g: linearToSrgb255(lg),
    b: linearToSrgb255(lb),
  };
}

export function relativeLuminanceRgb({ r, g, b }: RgbColor): number {
  return (
    0.2126 * srgbToLinear(r) +
    0.7152 * srgbToLinear(g) +
    0.0722 * srgbToLinear(b)
  );
}

export function computeWcagContrast(hexA: string, hexB: string): number {
  const lumA = relativeLuminanceRgb(hexToRgb(hexA));
  const lumB = relativeLuminanceRgb(hexToRgb(hexB));
  const lighter = Math.max(lumA, lumB);
  const darker = Math.min(lumA, lumB);
  return Math.round(((lighter + 0.05) / (darker + 0.05)) * 100) / 100;
}

export function buildColourAtlasReport(rawHex: string): ColourAtlasReport {
  const hex = normalizeHex(rawHex) ?? "#d71921";
  const rgb = hexToRgb(hex);
  const hsl = rgbToHsl(rgb);
  const oklch = rgbToOklch(rgb);
  const cmyk = rgbToCmyk(rgb);
  const luminance = Math.round(relativeLuminanceRgb(rgb) * 1000) / 1000;
  const contrastWhite = computeWcagContrast(hex, "#ffffff");
  const contrastBlack = computeWcagContrast(hex, "#000000");

  return {
    hex,
    rgb,
    rgbString: `rgb(${rgb.r}, ${rgb.g}, ${rgb.b})`,
    hsl,
    hslString: `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`,
    oklch,
    oklchString: `oklch(${(oklch.l * 100).toFixed(1)}% ${oklch.c.toFixed(3)} ${oklch.h.toFixed(1)})`,
    cmyk,
    cmykString: `cmyk(${cmyk.c}%, ${cmyk.m}%, ${cmyk.y}%, ${cmyk.k}%)`,
    luminance,
    contrastWhite,
    contrastBlack,
    aaWhite: contrastWhite >= 4.5,
    aaaWhite: contrastWhite >= 7,
    aaBlack: contrastBlack >= 4.5,
    aaaBlack: contrastBlack >= 7,
  };
}

export function generateOklchHarmony(
  rawHex: string,
  scheme: HarmonyScheme
): string[] {
  const base = rgbToOklch(hexToRgb(rawHex));
  const shift = (dh: number, dl = 0, dcScale = 1): string => {
    const h = (((base.h + dh) % 360) + 360) % 360;
    const l = Math.max(0.16, Math.min(0.92, base.l + dl));
    const c = Math.max(0, Math.min(0.32, base.c * dcScale));
    return rgbToHex(oklchToRgb({ l, c, h }));
  };

  switch (scheme) {
    case "complementary":
      return [normalizeHex(rawHex) ?? "#d71921", shift(180)];
    case "analogous":
      return [shift(-30), normalizeHex(rawHex) ?? "#d71921", shift(30)];
    case "triadic":
      return [normalizeHex(rawHex) ?? "#d71921", shift(120), shift(240)];
    case "split-complementary":
      return [normalizeHex(rawHex) ?? "#d71921", shift(150), shift(210)];
    case "tetradic":
      return [
        normalizeHex(rawHex) ?? "#d71921",
        shift(90),
        shift(180),
        shift(270),
      ];
    case "monochromatic":
      return [
        shift(0, 0.28, 0.5),
        shift(0, 0.14, 0.8),
        normalizeHex(rawHex) ?? "#d71921",
        shift(0, -0.14, 0.9),
        shift(0, -0.28, 0.7),
      ];
  }
}

const TAILWIND_LIGHTNESS_STOPS: Array<{ step: number; l: number; cMult: number }> = [
  { step: 50, l: 0.97, cMult: 0.18 },
  { step: 100, l: 0.93, cMult: 0.32 },
  { step: 200, l: 0.86, cMult: 0.55 },
  { step: 300, l: 0.76, cMult: 0.78 },
  { step: 400, l: 0.66, cMult: 0.94 },
  { step: 500, l: 0.57, cMult: 1.0 },
  { step: 600, l: 0.49, cMult: 0.96 },
  { step: 700, l: 0.41, cMult: 0.86 },
  { step: 800, l: 0.33, cMult: 0.72 },
  { step: 900, l: 0.26, cMult: 0.58 },
  { step: 950, l: 0.18, cMult: 0.42 },
];

export function generateTailwindScale(rawHex: string): TailwindShadeEntry[] {
  const base = rgbToOklch(hexToRgb(rawHex));
  return TAILWIND_LIGHTNESS_STOPS.map(({ step, l, cMult }) => {
    const c = Math.max(0, Math.min(0.32, base.c * cMult));
    const rgb = oklchToRgb({ l, c, h: base.h });
    const hex = rgbToHex(rgb);
    return {
      step,
      hex,
      oklch: `oklch(${(l * 100).toFixed(1)}% ${c.toFixed(3)} ${base.h.toFixed(1)})`,
      contrastWhite: computeWcagContrast(hex, "#ffffff"),
      contrastBlack: computeWcagContrast(hex, "#000000"),
    };
  });
}

/**
 * Extracts dominant distinct hex swatches from raw RGBA pixel data using fast
 * spatial-bucket quantization (runs in <5ms locally).
 */
export function extractPaletteFromRgba(
  rgba: Uint8ClampedArray,
  count = 6
): string[] {
  const buckets = new Map<
    number,
    { rSum: number; gSum: number; bSum: number; count: number }
  >();
  const pixelCount = Math.floor(rgba.length / 4);
  const stride = Math.max(1, Math.floor(pixelCount / 12000));

  for (let p = 0; p < pixelCount; p += stride) {
    const idx = p * 4;
    const a = rgba[idx + 3] ?? 0;
    if (a < 128) continue;
    const r = rgba[idx] ?? 0;
    const g = rgba[idx + 1] ?? 0;
    const b = rgba[idx + 2] ?? 0;
    // 5-bit quantized bucket key
    const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
    const existing = buckets.get(key);
    if (existing) {
      existing.rSum += r;
      existing.gSum += g;
      existing.bSum += b;
      existing.count += 1;
    } else {
      buckets.set(key, { rSum: r, gSum: g, bSum: b, count: 1 });
    }
  }

  const sorted = Array.from(buckets.values())
    .sort((a, b) => b.count - a.count)
    .map((entry) => ({
      r: Math.round(entry.rSum / entry.count),
      g: Math.round(entry.gSum / entry.count),
      b: Math.round(entry.bSum / entry.count),
    }));

  const selected: RgbColor[] = [];
  for (const cand of sorted) {
    const tooClose = selected.some(
      (s) =>
        Math.hypot(s.r - cand.r, s.g - cand.g, s.b - cand.b) < 42
    );
    if (!tooClose) {
      selected.push(cand);
      if (selected.length >= count) break;
    }
  }

  return selected.map(rgbToHex);
}
