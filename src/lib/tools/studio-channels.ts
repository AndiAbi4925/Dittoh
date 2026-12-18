import { OP1_CHANNELS, type Op1ChannelId } from "@/lib/design/tokens-v4";
import { getLiveTools, type ToolDefinition } from "@/lib/tools/registry";

export interface StudioChannelGroup {
  channel: Op1ChannelId;
  code: string;
  heading: string;
  tools: readonly (ToolDefinition & { glyph: string })[];
}

const GLYPH_OVERRIDES: Record<string, string> = {
  "video-captions": "W",
  "video-compress": "VC",
  "video-trim": "VT",
  "audio-studio": "A",
  "audio-audiogram": "AG",
  "social-downloader": "MF",
  "image-bg-remove": "BG",
  "image-sticker": "ST",
  "image-vectorize": "SV",
  "image-compress": "IC",
  "image-halftone": "H",
  "image-exif": "EX",
  "ascii-photo": "PA",
  "ascii-video": "VA",
  "ascii-text": "TB",
  "docs-to-markdown": "MD",
  "docs-latex": "TX",
  "pdf-hub": "PF",
  "pdf-from-image": "I2P",
  "pdf-to-image": "P2I",
  "pdf-organize": "MS",
  "pdf-compress": "CP",
  "pdf-sign": "SG",
  "pdf-annotate": "NM",
  "pdf-security": "LK",
  "pdf-ocr": "OC",
  "design-colour-atlas": "CA",
  "design-mockup": "MK",
  "social-mockups": "SM",
  "social-chat": "CH",
  "design-charts": "MC",
  "design-isometric": "IS",
  "print-zine": "ZN",
  "design-assets": "QR",
};

export function getGlyphForTool(tool: ToolDefinition): string {
  const override = GLYPH_OVERRIDES[tool.id];
  if (override) {
    return override;
  }
  return tool.shortTitle.slice(0, 2).toUpperCase();
}

export function getStudioChannelGroups(): StudioChannelGroup[] {
  const live = getLiveTools();
  const byChannel: Record<Op1ChannelId, (ToolDefinition & { glyph: string })[]> = {
    ochre: [],
    orange: [],
    blue: [],
    green: [],
  };

  for (const tool of live) {
    const tagged = { ...tool, glyph: getGlyphForTool(tool) };
    if (tool.category === "video" || tool.category === "audio") {
      byChannel.ochre.push(tagged);
    } else if (tool.category === "image" || tool.category === "ascii") {
      byChannel.orange.push(tagged);
    } else if (tool.category === "pdf") {
      byChannel.blue.push(tagged);
    } else {
      byChannel.green.push(tagged);
    }
  }

  return [
    {
      channel: "ochre",
      code: OP1_CHANNELS.ochre.code,
      heading: "Video & Audio",
      tools: byChannel.ochre,
    },
    {
      channel: "orange",
      code: OP1_CHANNELS.orange.code,
      heading: "Photo & ASCII",
      tools: byChannel.orange,
    },
    {
      channel: "blue",
      code: OP1_CHANNELS.blue.code,
      heading: "PDF & Docs",
      tools: byChannel.blue,
    },
    {
      channel: "green",
      code: OP1_CHANNELS.green.code,
      heading: "Design & Print",
      tools: byChannel.green,
    },
  ];
}

const RECENT_KEY = "dittoh-recent-studios-v4";
const RAIL_COLLAPSED_KEY = "dittoh-rail-collapsed-v4";

export function recordRecentStudio(toolId: string): string[] {
  if (typeof window === "undefined" || !toolId) {
    return [];
  }
  try {
    const raw = window.localStorage.getItem(RECENT_KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    const existing = Array.isArray(parsed)
      ? parsed.filter((x): x is string => typeof x === "string")
      : [];
    const next = [toolId, ...existing.filter((id) => id !== toolId)].slice(0, 5);
    window.localStorage.setItem(RECENT_KEY, JSON.stringify(next));
    return next;
  } catch {
    return [toolId];
  }
}

export function readRailCollapsedPreference(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  try {
    return window.localStorage.getItem(RAIL_COLLAPSED_KEY) === "1";
  } catch {
    return false;
  }
}

export function writeRailCollapsedPreference(collapsed: boolean): void {
  if (typeof window === "undefined") {
    return;
  }
  try {
    window.localStorage.setItem(RAIL_COLLAPSED_KEY, collapsed ? "1" : "0");
  } catch {
    // Ignore storage quota or private mode failures
  }
}
