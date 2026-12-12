import QRCode from "qrcode";
import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";

export type QrModuleShape = "square" | "rounded" | "dots";
export type QrEyeShape = "sharp" | "rounded";

export interface QrStyleConfig {
  fgHex: string;
  bgHex: string;
  eyeAccentHex: string;
  moduleShape: QrModuleShape;
  eyeShape: QrEyeShape;
  marginModules: number;
  ecc: "L" | "M" | "Q" | "H";
}

export interface QrVisualPreset {
  id: string;
  label: string;
  glyph: string;
  subtitle: string;
  config: QrStyleConfig;
}

export const QR_VISUAL_PRESETS: readonly QrVisualPreset[] = [
  {
    id: "swiss-ink",
    label: "Swiss Ink",
    glyph: "QR",
    subtitle: "Crisp black square modules on white paper",
    config: {
      fgHex: "#141414",
      bgHex: "#ffffff",
      eyeAccentHex: "#141414",
      moduleShape: "square",
      eyeShape: "sharp",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "op1-warm-paper",
    label: "OP-1 Paper",
    glyph: "OP",
    subtitle: "Espresso modules with vermillion finder eyes on warm paper",
    config: {
      fgHex: "#1f1a14",
      bgHex: "#f7f2ea",
      eyeAccentHex: "#d65530",
      moduleShape: "rounded",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "vermillion-seal",
    label: "Vermillion",
    glyph: "VM",
    subtitle: "Deep burnt vermillion dots on alabaster card",
    config: {
      fgHex: "#9a2f12",
      bgHex: "#fbf8f3",
      eyeAccentHex: "#1f1a14",
      moduleShape: "dots",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "cobalt-draft",
    label: "Cobalt Draft",
    glyph: "CB",
    subtitle: "Architectural cobalt blue modules on cool vellum",
    config: {
      fgHex: "#16468a",
      bgHex: "#f4f7fb",
      eyeAccentHex: "#0f2d59",
      moduleShape: "square",
      eyeShape: "sharp",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "blueprint-cad",
    label: "Blueprint",
    glyph: "BP",
    subtitle: "Inverted drafting blueprint white on Prussian navy",
    config: {
      fgHex: "#f0f9ff",
      bgHex: "#0b223e",
      eyeAccentHex: "#38bdf8",
      moduleShape: "square",
      eyeShape: "sharp",
      marginModules: 3,
      ecc: "Q",
    },
  },
  {
    id: "studio-dark",
    label: "Dark Field",
    glyph: "DF",
    subtitle: "Alabaster rounded modules on matte charcoal",
    config: {
      fgHex: "#f5f1e8",
      bgHex: "#141210",
      eyeAccentHex: "#e86b42",
      moduleShape: "rounded",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "matcha-studio",
    label: "Forest Mint",
    glyph: "FM",
    subtitle: "Deep pine modules on soft sage paper",
    config: {
      fgHex: "#124c35",
      bgHex: "#f1f6f3",
      eyeAccentHex: "#0b3122",
      moduleShape: "dots",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "espresso-kraft",
    label: "Espresso",
    glyph: "ES",
    subtitle: "Roasted coffee ink on warm oatmeal paper",
    config: {
      fgHex: "#362216",
      bgHex: "#f3ece1",
      eyeAccentHex: "#a34719",
      moduleShape: "rounded",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "terminal-crt",
    label: "CRT Green",
    glyph: ">_",
    subtitle: "Phosphor green square matrix on pitch black",
    config: {
      fgHex: "#4ade80",
      bgHex: "#06110b",
      eyeAccentHex: "#86efac",
      moduleShape: "square",
      eyeShape: "sharp",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "amber-oled",
    label: "Amber OLED",
    glyph: "AM",
    subtitle: "Warm amber dots on obsidian display",
    config: {
      fgHex: "#fbbf24",
      bgHex: "#120c04",
      eyeAccentHex: "#f59e0b",
      moduleShape: "dots",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "riso-crimson",
    label: "Riso Press",
    glyph: "RS",
    subtitle: "Soy crimson print dots on uncoated cream",
    config: {
      fgHex: "#9f1239",
      bgHex: "#faf5ec",
      eyeAccentHex: "#1e3a8a",
      moduleShape: "dots",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "slate-mono",
    label: "Slate Mono",
    glyph: "SL",
    subtitle: "Graphite rounded cells on mist gray",
    config: {
      fgHex: "#1e293b",
      bgHex: "#f1f5f9",
      eyeAccentHex: "#0f172a",
      moduleShape: "rounded",
      eyeShape: "sharp",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "plum-editorial",
    label: "Deep Plum",
    glyph: "PL",
    subtitle: "Rich plum ink on blush snow paper",
    config: {
      fgHex: "#4a1d6e",
      bgHex: "#fbf7fe",
      eyeAccentHex: "#2e1065",
      moduleShape: "dots",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "ochre-badge",
    label: "Ochre Ink",
    glyph: "OC",
    subtitle: "Charcoal modules on warm ochre poster stock",
    config: {
      fgHex: "#1c1917",
      bgHex: "#f5d77f",
      eyeAccentHex: "#7c2d12",
      moduleShape: "square",
      eyeShape: "sharp",
      marginModules: 2,
      ecc: "M",
    },
  },
  {
    id: "midnight-cyan",
    label: "Midnight",
    glyph: "MN",
    subtitle: "Crisp sky cyan modules on deep slate night",
    config: {
      fgHex: "#7dd3fc",
      bgHex: "#0f172a",
      eyeAccentHex: "#38bdf8",
      moduleShape: "rounded",
      eyeShape: "rounded",
      marginModules: 2,
      ecc: "Q",
    },
  },
  {
    id: "obsidian-gold",
    label: "Champagne",
    glyph: "AU",
    subtitle: "Warm champagne modules on gallery black",
    config: {
      fgHex: "#e6c989",
      bgHex: "#0c0b0a",
      eyeAccentHex: "#f5e3b8",
      moduleShape: "rounded",
      eyeShape: "sharp",
      marginModules: 3,
      ecc: "Q",
    },
  },
] as const;

export function getQrPresetById(id: string): QrVisualPreset | undefined {
  return QR_VISUAL_PRESETS.find((preset) => preset.id === id);
}

export function toQrVisualRailItems(): VisualPresetItem[] {
  return QR_VISUAL_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    glyph: preset.glyph,
    bgHex: preset.config.bgHex,
    fgHex: preset.config.fgHex,
    accentHex: preset.config.eyeAccentHex,
    subtitle: preset.subtitle,
    monoGlyph: true,
  }));
}

function isInsideFinderPattern(row: number, col: number, count: number): boolean {
  const topLeft = row < 7 && col < 7;
  const topRight = row < 7 && col >= count - 7;
  const bottomLeft = row >= count - 7 && col < 7;
  return topLeft || topRight || bottomLeft;
}

function drawFinderEye(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  fgHex: string,
  bgHex: string,
  accentHex: string,
  eyeShape: QrEyeShape
) {
  const outer = cell * 7;
  const mid = cell * 5;
  const inner = cell * 3;
  const rOuter = eyeShape === "rounded" ? cell * 1.45 : 0;
  const rMid = eyeShape === "rounded" ? cell * 0.95 : 0;
  const rInner = eyeShape === "rounded" ? cell * 0.65 : 0;

  ctx.fillStyle = fgHex;
  ctx.beginPath();
  ctx.roundRect(x, y, outer, outer, rOuter);
  ctx.fill();

  ctx.fillStyle = bgHex;
  ctx.beginPath();
  ctx.roundRect(x + cell, y + cell, mid, mid, rMid);
  ctx.fill();

  ctx.fillStyle = accentHex;
  ctx.beginPath();
  ctx.roundRect(x + cell * 2, y + cell * 2, inner, inner, rInner);
  ctx.fill();
}

export function renderStylizedQrToCanvas(
  canvas: HTMLCanvasElement,
  content: string,
  config: QrStyleConfig,
  pixelSize = 768,
  logoBitmap?: ImageBitmap | null
): void {
  const qr = QRCode.create(content, {
    errorCorrectionLevel: logoBitmap ? "H" : config.ecc,
  });
  const count = qr.modules.size;
  const margin = Math.max(1, Math.min(6, Math.round(config.marginModules)));
  const totalCells = count + margin * 2;
  const cell = pixelSize / totalCells;

  canvas.width = pixelSize;
  canvas.height = pixelSize;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  ctx.fillStyle = config.bgHex;
  ctx.fillRect(0, 0, pixelSize, pixelSize);

  // Draw data modules
  ctx.fillStyle = config.fgHex;
  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (isInsideFinderPattern(row, col, count)) continue;
      if (!qr.modules.get(row, col)) continue;
      const x = (col + margin) * cell;
      const y = (row + margin) * cell;

      if (config.moduleShape === "dots") {
        ctx.beginPath();
        ctx.arc(x + cell / 2, y + cell / 2, cell * 0.43, 0, Math.PI * 2);
        ctx.fill();
      } else if (config.moduleShape === "rounded") {
        const inset = cell * 0.06;
        ctx.beginPath();
        ctx.roundRect(
          x + inset,
          y + inset,
          cell - inset * 2,
          cell - inset * 2,
          cell * 0.34
        );
        ctx.fill();
      } else {
        ctx.fillRect(x, y, Math.ceil(cell), Math.ceil(cell));
      }
    }
  }

  // Draw the three finder eyes cleanly
  drawFinderEye(
    ctx,
    margin * cell,
    margin * cell,
    cell,
    config.fgHex,
    config.bgHex,
    config.eyeAccentHex,
    config.eyeShape
  );
  drawFinderEye(
    ctx,
    (margin + count - 7) * cell,
    margin * cell,
    cell,
    config.fgHex,
    config.bgHex,
    config.eyeAccentHex,
    config.eyeShape
  );
  drawFinderEye(
    ctx,
    margin * cell,
    (margin + count - 7) * cell,
    cell,
    config.fgHex,
    config.bgHex,
    config.eyeAccentHex,
    config.eyeShape
  );

  if (logoBitmap) {
    const box = Math.round(pixelSize * 0.21);
    const x = Math.round((pixelSize - box) / 2);
    const y = Math.round((pixelSize - box) / 2);
    ctx.fillStyle = config.bgHex;
    ctx.beginPath();
    ctx.roundRect(x - 10, y - 10, box + 20, box + 20, 12);
    ctx.fill();
    ctx.drawImage(logoBitmap, x, y, box, box);
  }
}

export function renderStylizedQrToSvg(
  content: string,
  config: QrStyleConfig,
  hasLogo = false
): string {
  const qr = QRCode.create(content, {
    errorCorrectionLevel: hasLogo ? "H" : config.ecc,
  });
  const count = qr.modules.size;
  const margin = Math.max(1, Math.min(6, Math.round(config.marginModules)));
  const total = count + margin * 2;
  const parts: string[] = [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${total} ${total}" width="512" height="512" shape-rendering="geometricPrecision">`,
    `<rect width="${total}" height="${total}" fill="${config.bgHex}"/>`,
  ];

  for (let row = 0; row < count; row++) {
    for (let col = 0; col < count; col++) {
      if (isInsideFinderPattern(row, col, count)) continue;
      if (!qr.modules.get(row, col)) continue;
      const x = col + margin;
      const y = row + margin;
      if (config.moduleShape === "dots") {
        parts.push(
          `<circle cx="${(x + 0.5).toFixed(2)}" cy="${(y + 0.5).toFixed(2)}" r="0.43" fill="${config.fgHex}"/>`
        );
      } else if (config.moduleShape === "rounded") {
        parts.push(
          `<rect x="${(x + 0.06).toFixed(2)}" y="${(y + 0.06).toFixed(2)}" width="0.88" height="0.88" rx="0.32" fill="${config.fgHex}"/>`
        );
      } else {
        parts.push(
          `<rect x="${x}" y="${y}" width="1" height="1" fill="${config.fgHex}"/>`
        );
      }
    }
  }

  const eyeOrigins: Array<[number, number]> = [
    [margin, margin],
    [margin + count - 7, margin],
    [margin, margin + count - 7],
  ];
  const rOut = config.eyeShape === "rounded" ? 1.4 : 0;
  const rMid = config.eyeShape === "rounded" ? 0.9 : 0;
  const rIn = config.eyeShape === "rounded" ? 0.6 : 0;

  for (const [ex, ey] of eyeOrigins) {
    parts.push(
      `<rect x="${ex}" y="${ey}" width="7" height="7" rx="${rOut}" fill="${config.fgHex}"/>`
    );
    parts.push(
      `<rect x="${ex + 1}" y="${ey + 1}" width="5" height="5" rx="${rMid}" fill="${config.bgHex}"/>`
    );
    parts.push(
      `<rect x="${ex + 2}" y="${ey + 2}" width="3" height="3" rx="${rIn}" fill="${config.eyeAccentHex}"/>`
    );
  }

  parts.push("</svg>");
  return parts.join("");
}
