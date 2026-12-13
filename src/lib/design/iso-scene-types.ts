import type { LineTone, Tone } from "@/lib/iso";

export type IsoPartKind = "slab" | "cylinder" | "knob" | "dial";

export interface IsoScenePart {
  id: string;
  kind: IsoPartKind;
  label: string;
  x: number;
  y: number;
  z: number;
  w: number;
  d: number;
  h: number;
  r: number;
  explodeZ: number;
  explodeX?: number;
  explodeY?: number;
  lit?: boolean;
  tone?: Tone;
  showDots?: boolean;
}

export interface IsoSceneWire {
  id: string;
  fromPartId: string;
  toPartId: string;
  tone: LineTone;
  flow?: boolean;
  dashed?: boolean;
}

export type IsoPlateTheme = "light" | "dark";

export interface IsoSceneConfig {
  fig: string;
  title: string;
  hint: string;
  readout: string;
  theme: IsoPlateTheme;
  azimuth: number;
  elevation: number;
  explodePct: number;
  scalePct: number;
  showBasePlate: boolean;
  showRuler: boolean;
  showGridDots: boolean;
  parts: IsoScenePart[];
  wires: IsoSceneWire[];
}

export function clampNum(val: number, min: number, max: number, fallback: number): number {
  if (!Number.isFinite(val)) return fallback;
  return Math.max(min, Math.min(max, val));
}

export function sanitizeIsoPart(
  raw: Partial<IsoScenePart>,
  index: number
): IsoScenePart {
  const validKinds: IsoPartKind[] = ["slab", "cylinder", "knob", "dial"];
  const kind = validKinds.includes(raw.kind as IsoPartKind)
    ? (raw.kind as IsoPartKind)
    : "slab";
  const validTones: Tone[] = ["hi", "mid", "lo", "faint"];
  const tone = validTones.includes(raw.tone as Tone) ? (raw.tone as Tone) : "hi";

  return {
    id:
      typeof raw.id === "string" && raw.id.trim()
        ? raw.id.trim().slice(0, 32)
        : `part-${index + 1}`,
    kind,
    label:
      typeof raw.label === "string"
        ? raw.label.slice(0, 24)
        : `PART ${index + 1}`,
    x: clampNum(Number(raw.x), -140, 140, 0),
    y: clampNum(Number(raw.y), -100, 100, 0),
    z: clampNum(Number(raw.z), 0, 120, 0),
    w: clampNum(Number(raw.w), 8, 160, 44),
    d: clampNum(Number(raw.d), 8, 120, 34),
    h: clampNum(Number(raw.h), 2, 70, 12),
    r: clampNum(Number(raw.r), 0, 24, 3),
    explodeZ: clampNum(Number(raw.explodeZ), -20, 120, 18),
    explodeX: clampNum(Number(raw.explodeX ?? 0), -80, 80, 0),
    explodeY: clampNum(Number(raw.explodeY ?? 0), -80, 80, 0),
    lit: Boolean(raw.lit),
    tone,
    showDots: Boolean(raw.showDots),
  };
}

export function sanitizeIsoSceneConfig(
  raw: Partial<IsoSceneConfig>,
  fallback: IsoSceneConfig
): IsoSceneConfig {
  const rawParts =
    Array.isArray(raw.parts) && raw.parts.length > 0 ? raw.parts : fallback.parts;
  const parts = rawParts
    .slice(0, 20)
    .map((p, idx) => sanitizeIsoPart(p, idx));
  const partIds = new Set(parts.map((p) => p.id));

  const rawWires = Array.isArray(raw.wires) ? raw.wires : fallback.wires;
  const wires: IsoSceneWire[] = rawWires
    .filter((w) => partIds.has(w.fromPartId) && partIds.has(w.toPartId))
    .slice(0, 16)
    .map((w, idx) => ({
      id: typeof w.id === "string" && w.id ? w.id : `wire-${idx + 1}`,
      fromPartId: w.fromPartId,
      toPartId: w.toPartId,
      tone: w.tone ?? "mid",
      flow: Boolean(w.flow),
      dashed: Boolean(w.dashed),
    }));

  return {
    fig: (typeof raw.fig === "string" ? raw.fig : fallback.fig).slice(0, 18),
    title: (typeof raw.title === "string" ? raw.title : fallback.title).slice(
      0,
      44
    ),
    hint: (typeof raw.hint === "string" ? raw.hint : fallback.hint).slice(0, 56),
    readout: (
      typeof raw.readout === "string" ? raw.readout : fallback.readout
    ).slice(0, 56),
    theme: raw.theme === "dark" ? "dark" : "light",
    azimuth: clampNum(Number(raw.azimuth ?? fallback.azimuth), 15, 75, 44),
    elevation: clampNum(Number(raw.elevation ?? fallback.elevation), 16, 48, 29),
    explodePct: clampNum(Number(raw.explodePct ?? fallback.explodePct), 0, 100, 0),
    scalePct: clampNum(Number(raw.scalePct ?? fallback.scalePct), 75, 130, 100),
    showBasePlate: raw.showBasePlate ?? fallback.showBasePlate,
    showRuler: raw.showRuler ?? fallback.showRuler,
    showGridDots: raw.showGridDots ?? fallback.showGridDots,
    parts,
    wires,
  };
}
