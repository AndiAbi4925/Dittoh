import { V4_EASED_STOPS } from "@/lib/design/tokens-v4";

export interface RgbaColor {
  r: number;
  g: number;
  b: number;
  a?: number;
}

function parseHexToRgb(hex: string): RgbaColor {
  const clean = hex.trim().replace(/^#/, "");
  const expanded =
    clean.length === 3
      ? clean
          .split("")
          .map((ch) => `${ch}${ch}`)
          .join("")
      : clean.slice(0, 6);
  const num = Number.parseInt(expanded, 16);
  if (Number.isNaN(num)) {
    return { r: 31, g: 26, b: 20, a: 1 };
  }
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
    a: 1,
  };
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Populates a CanvasGradient with cubic-eased multi-stop interpolation so
 * backdrop fills and area-chart fades never show harsh linear banding.
 */
export function addEasedColorStops(
  gradient: CanvasGradient,
  fromHex: string,
  toHex: string,
  fromAlpha = 1,
  toAlpha = 1
): CanvasGradient {
  const c0 = parseHexToRgb(fromHex);
  const c1 = parseHexToRgb(toHex);

  for (const [offset, weight] of V4_EASED_STOPS) {
    const t = 1 - weight;
    const r = Math.round(lerp(c0.r, c1.r, t));
    const g = Math.round(lerp(c0.g, c1.g, t));
    const b = Math.round(lerp(c0.b, c1.b, t));
    const a = Number(lerp(fromAlpha, toAlpha, t).toFixed(3));
    gradient.addColorStop(offset, `rgba(${r}, ${g}, ${b}, ${a})`);
  }
  return gradient;
}

/**
 * Generates a smooth multi-stop CSS linear-gradient string along an eased curve.
 */
export function buildEasedCssGradient(
  direction: string,
  fromHex: string,
  toHex: string,
  fromAlpha = 1,
  toAlpha = 0
): string {
  const c0 = parseHexToRgb(fromHex);
  const c1 = parseHexToRgb(toHex);

  const stops = V4_EASED_STOPS.map(([offset, weight]) => {
    const t = 1 - weight;
    const r = Math.round(lerp(c0.r, c1.r, t));
    const g = Math.round(lerp(c0.g, c1.g, t));
    const b = Math.round(lerp(c0.b, c1.b, t));
    const a = Number(lerp(fromAlpha, toAlpha, t).toFixed(3));
    const pct = Number((offset * 100).toFixed(1));
    return `rgba(${r}, ${g}, ${b}, ${a}) ${pct}%`;
  });

  return `linear-gradient(${direction}, ${stops.join(", ")})`;
}
