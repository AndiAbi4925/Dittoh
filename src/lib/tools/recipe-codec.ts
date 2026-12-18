export const DITTOH_RECIPE_SCHEMA = "dittoh-recipe-v1" as const;
export const MAX_RECIPE_JSON_BYTES = 48 * 1024;
export const RECIPE_HASH_PREFIX = "#recipe=";

export type RecipeStudioKind =
  | "design-isometric"
  | "design-charts"
  | "social-chat"
  | "social-mockups"
  | "docs-latex";

export interface DittohRecipeEnvelope<T = unknown> {
  schema: typeof DITTOH_RECIPE_SCHEMA;
  studioId: RecipeStudioKind;
  label: string;
  createdAt: string;
  payload: T;
}

export interface RecipeParseResult<T> {
  ok: true;
  recipe: DittohRecipeEnvelope<T>;
}

export interface RecipeParseError {
  ok: false;
  error: string;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]!);
  }
  const base64 =
    typeof btoa === "function"
      ? btoa(binary)
      : Buffer.from(bytes).toString("base64");
  return base64.replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

function base64UrlToBytes(input: string): Uint8Array {
  const padded = input
    .replace(/-/g, "+")
    .replace(/_/g, "/")
    .padEnd(Math.ceil(input.length / 4) * 4, "=");
  if (typeof atob === "function") {
    const binary = atob(padded);
    const out = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      out[i] = binary.charCodeAt(i);
    }
    return out;
  }
  return new Uint8Array(Buffer.from(padded, "base64"));
}

export function serializeDittohRecipe<T>(
  studioId: RecipeStudioKind,
  label: string,
  payload: T
): string {
  const envelope: DittohRecipeEnvelope<T> = {
    schema: DITTOH_RECIPE_SCHEMA,
    studioId,
    label: label.trim().slice(0, 72) || "Custom Dittoh Recipe",
    createdAt: new Date().toISOString(),
    payload,
  };
  return JSON.stringify(envelope, null, 2);
}

export function parseDittohRecipe<T>(
  rawJson: string,
  expectedStudioId: RecipeStudioKind
): RecipeParseResult<T> | RecipeParseError {
  const byteLength = new TextEncoder().encode(rawJson).byteLength;
  if (byteLength > MAX_RECIPE_JSON_BYTES) {
    return {
      ok: false,
      error: "Recipe exceeds the 48 KB local safety limit.",
    };
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(rawJson);
  } catch {
    return { ok: false, error: "Invalid JSON syntax in recipe file." };
  }
  if (!parsed || typeof parsed !== "object") {
    return { ok: false, error: "Recipe must be a JSON object." };
  }
  const rec = parsed as Record<string, unknown>;
  if (rec.schema !== DITTOH_RECIPE_SCHEMA) {
    return {
      ok: false,
      error: "Unsupported recipe schema. Expected dittoh-recipe-v1.",
    };
  }
  if (rec.studioId !== expectedStudioId) {
    return {
      ok: false,
      error: `Recipe belongs to ${String(rec.studioId)}, not ${expectedStudioId}.`,
    };
  }
  if (!rec.payload || typeof rec.payload !== "object") {
    return { ok: false, error: "Recipe payload is missing or invalid." };
  }
  return {
    ok: true,
    recipe: {
      schema: DITTOH_RECIPE_SCHEMA,
      studioId: expectedStudioId,
      label:
        typeof rec.label === "string" && rec.label.trim()
          ? rec.label.trim().slice(0, 72)
          : "Imported Recipe",
      createdAt:
        typeof rec.createdAt === "string"
          ? rec.createdAt
          : new Date().toISOString(),
      payload: rec.payload as T,
    },
  };
}

export function encodeRecipeToHash<T>(
  studioId: RecipeStudioKind,
  label: string,
  payload: T
): { ok: true; hash: string } | { ok: false; error: string } {
  const json = JSON.stringify({
    schema: DITTOH_RECIPE_SCHEMA,
    studioId,
    label: label.trim().slice(0, 72) || "Shared Dittoh Recipe",
    createdAt: new Date().toISOString(),
    payload,
  });
  const bytes = new TextEncoder().encode(json);
  if (bytes.byteLength > MAX_RECIPE_JSON_BYTES) {
    return {
      ok: false,
      error: "State is too large for a URL hash. Save as a .dittoh.json file instead.",
    };
  }
  return {
    ok: true,
    hash: `${RECIPE_HASH_PREFIX}${bytesToBase64Url(bytes)}`,
  };
}

export function decodeRecipeFromHash<T>(
  hashString: string,
  expectedStudioId: RecipeStudioKind
): RecipeParseResult<T> | RecipeParseError | null {
  const trimmed = hashString.trim();
  if (!trimmed.startsWith(RECIPE_HASH_PREFIX)) {
    return null;
  }
  const encoded = trimmed.slice(RECIPE_HASH_PREFIX.length).trim();
  if (!encoded || encoded.length > MAX_RECIPE_JSON_BYTES * 2) {
    return { ok: false, error: "Recipe link is empty or exceeds size limit." };
  }
  try {
    const bytes = base64UrlToBytes(encoded);
    const json = new TextDecoder().decode(bytes);
    return parseDittohRecipe<T>(json, expectedStudioId);
  } catch {
    return { ok: false, error: "Could not decode shared recipe link." };
  }
}
