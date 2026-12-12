export type StickerCutMode = "die-cut" | "stamp" | "shaped";

export type StickerShapeId =
  | "circle"
  | "square"
  | "vertical"
  | "star"
  | "hexagon"
  | "scalloped"
  | "pill";

export type StickerFinishId = "matte" | "glossy" | "holographic" | "paper";

export type StickerPreviewBackdrop = "checker" | "paper" | "dark" | "cork";

export interface StickerConfig {
  mode: StickerCutMode;
  shape: StickerShapeId;
  finish: StickerFinishId;
  borderWidthPx: number;
  borderHex: string;
  innerBorderHex: string;
  rotationDeg: number;
  shadowBlur: number;
  peelAmount: number;
  stampToothSizePx: number;
  stampTitle: string;
  stampValue: string;
  stampPostmark: boolean;
  paddingPx: number;
  previewBackdrop: StickerPreviewBackdrop;
}

export const DEFAULT_STICKER_CONFIG: StickerConfig = {
  mode: "die-cut",
  shape: "circle",
  finish: "matte",
  borderWidthPx: 26,
  borderHex: "#fbf8f3",
  innerBorderHex: "#1f1a14",
  rotationDeg: -3,
  shadowBlur: 24,
  peelAmount: 18,
  stampToothSizePx: 14,
  stampTitle: "DITTOH POST",
  stampValue: "042",
  stampPostmark: true,
  paddingPx: 64,
  previewBackdrop: "checker",
};

export const STICKER_BORDER_SWATCHES: ReadonlyArray<{
  label: string;
  hex: string;
}> = [
  { label: "Warm Paper", hex: "#fbf8f3" },
  { label: "Pure White", hex: "#ffffff" },
  { label: "Kraft Stock", hex: "#e7d8be" },
  { label: "Vermillion", hex: "#d65530" },
  { label: "Cobalt", hex: "#2b7cd3" },
  { label: "Forest", hex: "#2d7a4f" },
  { label: "Ochre", hex: "#c98a18" },
  { label: "Charcoal", hex: "#1f1a14" },
];

export function clampStickerNumber(
  value: number,
  min: number,
  max: number
): number {
  if (!Number.isFinite(value)) {
    return min;
  }
  return Math.max(min, Math.min(max, value));
}

export function sanitizeStickerConfig(
  input: Partial<StickerConfig>
): StickerConfig {
  return {
    ...DEFAULT_STICKER_CONFIG,
    ...input,
    borderWidthPx: Math.round(
      clampStickerNumber(
        input.borderWidthPx ?? DEFAULT_STICKER_CONFIG.borderWidthPx,
        0,
        64
      )
    ),
    rotationDeg: Math.round(
      clampStickerNumber(
        input.rotationDeg ?? DEFAULT_STICKER_CONFIG.rotationDeg,
        -25,
        25
      )
    ),
    shadowBlur: Math.round(
      clampStickerNumber(
        input.shadowBlur ?? DEFAULT_STICKER_CONFIG.shadowBlur,
        0,
        60
      )
    ),
    peelAmount: Math.round(
      clampStickerNumber(
        input.peelAmount ?? DEFAULT_STICKER_CONFIG.peelAmount,
        0,
        100
      )
    ),
    stampToothSizePx: Math.round(
      clampStickerNumber(
        input.stampToothSizePx ?? DEFAULT_STICKER_CONFIG.stampToothSizePx,
        8,
        28
      )
    ),
    paddingPx: Math.round(
      clampStickerNumber(
        input.paddingPx ?? DEFAULT_STICKER_CONFIG.paddingPx,
        24,
        140
      )
    ),
    stampTitle: (input.stampTitle ?? DEFAULT_STICKER_CONFIG.stampTitle).slice(
      0,
      24
    ),
    stampValue: (input.stampValue ?? DEFAULT_STICKER_CONFIG.stampValue).slice(
      0,
      10
    ),
  };
}
