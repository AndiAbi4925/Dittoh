import {
  sanitizeIsoSceneConfig,
  type IsoSceneConfig,
} from "@/lib/design/iso-scene-types";

export function serializeIsoSceneJson(config: IsoSceneConfig): string {
  return JSON.stringify(config, null, 2);
}

export function parseIsoSceneJson(
  rawText: string,
  fallback: IsoSceneConfig
): { config: IsoSceneConfig; error: string | null } {
  try {
    const parsed = JSON.parse(rawText) as unknown;
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return {
        config: fallback,
        error: "Scene JSON must be a valid object with a parts array.",
      };
    }
    const sanitized = sanitizeIsoSceneConfig(
      parsed as Partial<IsoSceneConfig>,
      fallback
    );
    return { config: sanitized, error: null };
  } catch (err) {
    return {
      config: fallback,
      error:
        err instanceof Error
          ? `Invalid JSON syntax: ${err.message}`
          : "Could not parse scene JSON.",
    };
  }
}
