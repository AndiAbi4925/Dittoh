import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import {
  decodeRecipeFromHash,
  encodeRecipeToHash,
  serializeDittohRecipe,
  type RecipeStudioKind,
} from "@/lib/tools/recipe-codec";

export function downloadDittohRecipeFile<T>(
  studioId: RecipeStudioKind,
  label: string,
  payload: T
): number {
  const json = serializeDittohRecipe(studioId, label, payload);
  const blob = new Blob([json], { type: "application/json;charset=utf-8" });
  const stem = sanitizePdfStem(label || studioId);
  triggerBlobDownload(blob, `${stem}.dittoh.json`);
  return blob.size;
}

export async function copyDittohShareUrl<T>(
  studioId: RecipeStudioKind,
  label: string,
  payload: T
): Promise<{ ok: true; url: string } | { ok: false; error: string }> {
  const encoded = encodeRecipeToHash(studioId, label, payload);
  if (!encoded.ok) return encoded;
  const base = `${window.location.origin}${window.location.pathname}`;
  const fullUrl = `${base}${encoded.hash}`;
  window.history.replaceState(null, "", encoded.hash);
  try {
    await navigator.clipboard?.writeText(fullUrl);
  } catch {
    // Still updated URL bar even if clipboard API is blocked.
  }
  return { ok: true, url: fullUrl };
}

export function readRecipeFromWindowHash<T>(
  expectedStudioId: RecipeStudioKind
) {
  if (typeof window === "undefined") return null;
  return decodeRecipeFromHash<T>(window.location.hash, expectedStudioId);
}
