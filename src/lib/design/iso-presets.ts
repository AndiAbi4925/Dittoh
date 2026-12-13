import type { VisualPresetItem } from "@/components/studio/VisualPresetRail";
import {
  DIAL_GAUGE_SCENE,
  OP1_SYNTH_SCENE,
} from "@/lib/design/iso-assemblies-hardware";
import {
  API_PIPELINE_SCENE,
  SYSTEM_STACK_SCENE,
} from "@/lib/design/iso-assemblies-infra";
import {
  EDGE_CACHE_LOCK_SCENE,
  EXPLODED_UI_SCENE,
} from "@/lib/design/iso-assemblies-product";
import {
  sanitizeIsoSceneConfig,
  type IsoSceneConfig,
} from "@/lib/design/iso-scene-types";

export interface IsoStudioPreset {
  id: string;
  label: string;
  subtitle: string;
  swatchBg: string;
  swatchFg: string;
  swatchAccent: string;
  glyph: string;
  scene: IsoSceneConfig;
}

export const ISO_STUDIO_PRESETS: readonly IsoStudioPreset[] = [
  {
    id: "iso-system-stack",
    label: "System Stack",
    subtitle: "4-layer warm paper architecture rack",
    swatchBg: "#fbf8f3",
    swatchFg: "#1f1a14",
    swatchAccent: "#d65530",
    glyph: "ST",
    scene: SYSTEM_STACK_SCENE,
  },
  {
    id: "iso-op1-deck",
    label: "OP-1 Deck",
    subtitle: "4-encoder hardware instrument plate",
    swatchBg: "#f7f2ea",
    swatchFg: "#1f1a14",
    swatchAccent: "#d65530",
    glyph: "OP",
    scene: OP1_SYNTH_SCENE,
  },
  {
    id: "iso-api-pipeline",
    label: "API Machine",
    subtitle: "Espresso dark ingress -> buffer -> worker",
    swatchBg: "#1b1815",
    swatchFg: "#f5f1e8",
    swatchAccent: "#4d98eb",
    glyph: "AP",
    scene: API_PIPELINE_SCENE,
  },
  {
    id: "iso-exploded-ui",
    label: "Exploded UI",
    subtitle: "4 floating interface layers on dot grid",
    swatchBg: "#f2ece2",
    swatchFg: "#1f1a14",
    swatchAccent: "#2d7a4f",
    glyph: "UI",
    scene: EXPLODED_UI_SCENE,
  },
  {
    id: "iso-dial-gauge",
    label: "Dial Gauge",
    subtitle: "Precision anvil bed with radial dial",
    swatchBg: "#fbf8f3",
    swatchFg: "#1f1a14",
    swatchAccent: "#c98a18",
    glyph: "DG",
    scene: DIAL_GAUGE_SCENE,
  },
  {
    id: "iso-cache-lock",
    label: "Cache Lock",
    subtitle: "Dark blueprint pin-tumbler cache model",
    swatchBg: "#221e1a",
    swatchFg: "#f5f1e8",
    swatchAccent: "#52b77d",
    glyph: "CL",
    scene: EDGE_CACHE_LOCK_SCENE,
  },
] as const;

export const DEFAULT_ISO_SCENE: IsoSceneConfig = SYSTEM_STACK_SCENE;

export function getIsoPresetById(id: string): IsoStudioPreset | undefined {
  return ISO_STUDIO_PRESETS.find((p) => p.id === id);
}

export function resolveInitialIsoPreset(
  queryPresetId: string | null | undefined
): IsoStudioPreset {
  if (queryPresetId) {
    const found = getIsoPresetById(queryPresetId);
    if (found) return found;
  }
  return ISO_STUDIO_PRESETS[0]!;
}

export function applyIsoPreset(preset: IsoStudioPreset): IsoSceneConfig {
  return sanitizeIsoSceneConfig(
    {
      ...preset.scene,
      parts: preset.scene.parts.map((p) => ({ ...p })),
      wires: preset.scene.wires.map((w) => ({ ...w })),
    },
    DEFAULT_ISO_SCENE
  );
}

export function toIsoVisualRailItems(): VisualPresetItem[] {
  return ISO_STUDIO_PRESETS.map((preset) => ({
    id: preset.id,
    label: preset.label,
    subtitle: preset.subtitle,
    bgHex: preset.swatchBg,
    fgHex: preset.swatchFg,
    accentHex: preset.swatchAccent,
    glyph: preset.glyph,
    monoGlyph: true,
  }));
}
