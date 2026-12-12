import { describe, expect, it } from "vitest";
import { DEFAULT_ASCII_SETTINGS } from "@/lib/ascii/presets";
import {
  ASCII_VISUAL_PRESETS,
  applyAsciiVisualPreset,
  getAsciiVisualPresetById,
  toAsciiVisualRailItems,
} from "@/lib/ascii/visual-presets";
import { computeWcagContrast } from "@/lib/design/colour-engine";
import {
  MOCKUP_FRAME_OPTIONS,
  MOCKUP_VISUAL_PRESETS,
  computeMockupOutputDimensions,
  getMockupPresetById,
  toMockupVisualRailItems,
} from "@/lib/design/mockup-presets";
import {
  QR_VISUAL_PRESETS,
  getQrPresetById,
  renderStylizedQrToSvg,
  toQrVisualRailItems,
} from "@/lib/design/qr-presets";
import {
  computeScaledDimensions,
  qualityTierToMaxEdge,
} from "@/lib/media/canvas-export";
import { renderPrintFxRgba } from "@/lib/media/halftone-engine";
import {
  PRINT_FX_VISUAL_PRESETS,
  getPrintFxPresetById,
  toPrintFxVisualRailItems,
} from "@/lib/media/halftone-presets";
import {
  CAPTION_VISUAL_PRESETS,
  getCaptionVisualPresetById,
  toCaptionVisualRailItems,
} from "@/lib/video/caption-visual-presets";
import { DEFAULT_BANNER_SETTINGS } from "@/lib/text/banner-engine";
import {
  BANNER_VISUAL_PRESETS,
  applyBannerVisualPreset,
  getBannerVisualPresetById,
  toBannerVisualRailItems,
} from "@/lib/text/banner-visual-presets";

describe("Phase B export tiers and halftone visual presets", () => {
  it("computes deterministic HD, 2K, and 4K scaled dimensions", () => {
    expect(qualityTierToMaxEdge("HD")).toBe(1280);
    expect(qualityTierToMaxEdge("2K")).toBe(2048);
    expect(qualityTierToMaxEdge("4K")).toBe(3840);

    const scaled4k = computeScaledDimensions(960, 540, "4K");
    expect(scaled4k.width).toBe(3840);
    expect(scaled4k.height).toBe(2160);

    const noUpscale = computeScaledDimensions(640, 480, "4K", false);
    expect(noUpscale.width).toBe(640);
    expect(noUpscale.height).toBe(480);
  });

  it("exposes 18 unique halftone and print FX presets mapped to VisualPresetRail items", () => {
    expect(PRINT_FX_VISUAL_PRESETS.length).toBe(18);
    const ids = new Set(PRINT_FX_VISUAL_PRESETS.map((p) => p.id));
    expect(ids.size).toBe(18);

    const railItems = toPrintFxVisualRailItems();
    expect(railItems.length).toBe(18);
    expect(getPrintFxPresetById(PRINT_FX_VISUAL_PRESETS[0]!.id)?.label).toBe(
      PRINT_FX_VISUAL_PRESETS[0]!.label
    );
  });

  it("renders rotated dot-screen halftone and stipple ink modes without NaN or out-of-range pixels", () => {
    const w = 32;
    const h = 32;
    const rgba = new Uint8ClampedArray(w * h * 4);
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const v = Math.round(((x + y) / (w + h)) * 255);
        rgba[i] = v;
        rgba[i + 1] = v;
        rgba[i + 2] = v;
        rgba[i + 3] = 255;
      }
    }

    const rotated = renderPrintFxRgba(rgba, w, h, {
      mode: "halftone",
      cellSize: 6,
      contrast: 12,
      inkPrimaryHex: "#1f1a14",
      inkSecondaryHex: "#d65530",
      paperHex: "#f7f2ea",
      misalignPx: 0,
      grainAmount: 6,
      dotAngleDeg: 35,
    });
    expect(rotated.length).toBe(w * h * 4);

    const stippled = renderPrintFxRgba(rgba, w, h, {
      mode: "stipple",
      cellSize: 5,
      contrast: 10,
      inkPrimaryHex: "#1f1a14",
      inkSecondaryHex: "#2b7cd3",
      paperHex: "#fbf8f3",
      misalignPx: 0,
      grainAmount: 8,
    });
    expect(stippled.length).toBe(w * h * 4);
    expect(stippled.some((b, idx) => idx % 4 === 0 && b < 100)).toBe(true);
  });

  it("verifies all 16 stylized QR presets pass 4.5:1 WCAG scannability contrast and generate valid SVGs", () => {
    expect(QR_VISUAL_PRESETS.length).toBe(16);
    expect(toQrVisualRailItems().length).toBe(16);

    for (const preset of QR_VISUAL_PRESETS) {
      const ratio = computeWcagContrast(
        preset.config.fgHex,
        preset.config.bgHex
      );
      expect(ratio, `${preset.id} contrast ratio`).toBeGreaterThanOrEqual(4.5);
    }

    const op1 = getQrPresetById("op1-warm-paper");
    expect(op1).toBeDefined();
    const svg = renderStylizedQrToSvg("https://dittoh.vercel.app", op1!.config);
    expect(svg).toContain("<svg");
    expect(svg).toContain(op1!.config.fgHex);
    expect(svg).toContain(op1!.config.eyeAccentHex);
  });

  it("exposes 19 unique ASCII visual presets that apply cleanly while preserving transparency", () => {
    expect(ASCII_VISUAL_PRESETS.length).toBe(19);
    expect(new Set(ASCII_VISUAL_PRESETS.map((p) => p.id)).size).toBe(19);
    expect(toAsciiVisualRailItems().length).toBe(19);

    const base = {
      ...DEFAULT_ASCII_SETTINGS,
      transparentBackground: true,
      fontSizePx: 15,
    };

    const matrix = getAsciiVisualPresetById("matrix-crt");
    expect(matrix).toBeDefined();
    const applied = applyAsciiVisualPreset(base, matrix!);
    expect(applied.presetId).toBe("katakana");
    expect(applied.paletteId).toBe("terminal-green");
    expect(applied.transparentBackground).toBe(true);
    expect(applied.fontSizePx).toBe(15);
  });

  it("exposes 10 Device/CamLab/FolderLab mockup frames and 12 visual presets", () => {
    expect(MOCKUP_FRAME_OPTIONS.length).toBe(10);
    expect(MOCKUP_FRAME_OPTIONS.filter((f) => f.group === "camlab").length).toBe(5);
    expect(MOCKUP_FRAME_OPTIONS.some((f) => f.id === "folder")).toBe(true);

    expect(MOCKUP_VISUAL_PRESETS.length).toBe(12);
    expect(toMockupVisualRailItems().length).toBe(12);
    expect(getMockupPresetById("camlab-digicam")?.config.frame).toBe("digicam");
    expect(getMockupPresetById("folderlab-macos")?.config.frame).toBe("folder");

    const dim169 = computeMockupOutputDimensions(1200, 760, "16:9", 72, 38);
    expect(dim169.width).toBe(1344);
    expect(dim169.height).toBe(756);

    const dim11 = computeMockupOutputDimensions(800, 600, "1:1", 60, 0);
    expect(dim11.width).toBe(dim11.height);
  });

  it("exposes 8 visual caption style presets for Whisper Video Captions", () => {
    expect(CAPTION_VISUAL_PRESETS.length).toBe(8);
    expect(toCaptionVisualRailItems().length).toBe(8);
    const boldOchre = getCaptionVisualPresetById("bold-ochre");
    expect(boldOchre?.style.preset).toBe("kinetic-pop");
    expect(boldOchre?.style.uppercase).toBe(true);
  });

  it("exposes 10 visual text banner presets that preserve user text and alignment", () => {
    expect(BANNER_VISUAL_PRESETS.length).toBe(10);
    expect(new Set(BANNER_VISUAL_PRESETS.map((p) => p.id)).size).toBe(10);
    expect(toBannerVisualRailItems().length).toBe(10);

    const terminal = getBannerVisualPresetById("terminal-crt");
    expect(terminal).toBeDefined();
    const applied = applyBannerVisualPreset(
      { ...DEFAULT_BANNER_SETTINGS, text: "SHIP LOCAL", align: "left" },
      terminal!
    );
    expect(applied.text).toBe("SHIP LOCAL");
    expect(applied.align).toBe("left");
    expect(applied.fontId).toBe("block");
    expect(applied.paletteId).toBe("terminal-green");
  });
});
