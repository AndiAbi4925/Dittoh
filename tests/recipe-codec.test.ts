import { describe, expect, it } from "vitest";
import {
  decodeRecipeFromHash,
  DITTOH_RECIPE_SCHEMA,
  encodeRecipeToHash,
  parseDittohRecipe,
  RECIPE_HASH_PREFIX,
  serializeDittohRecipe,
} from "@/lib/tools/recipe-codec";

describe("Dittoh .dittoh.json and #recipe= share codec", () => {
  const samplePayload = {
    title: "Exploded OP-1 Stack",
    azimuth: 44,
    elevation: 29,
    explodePct: 64,
  };

  it("serializes and parses a valid .dittoh.json recipe cleanly", () => {
    const json = serializeDittohRecipe(
      "design-isometric",
      "OP-1 Deck Study",
      samplePayload
    );
    const parsed = parseDittohRecipe<typeof samplePayload>(
      json,
      "design-isometric"
    );
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(parsed.recipe.schema).toBe(DITTOH_RECIPE_SCHEMA);
      expect(parsed.recipe.label).toBe("OP-1 Deck Study");
      expect(parsed.recipe.payload).toEqual(samplePayload);
    }
  });

  it("round-trips state cleanly through compact #recipe= base64url URL hashes", () => {
    const encoded = encodeRecipeToHash(
      "design-charts",
      "Q4 Growth",
      { kind: "trend-bars", rows: [{ label: "Jan", value: 42 }] }
    );
    expect(encoded.ok).toBe(true);
    if (!encoded.ok) return;
    expect(encoded.hash.startsWith(RECIPE_HASH_PREFIX)).toBe(true);
    expect(encoded.hash).not.toContain("+");
    expect(encoded.hash).not.toContain("/");

    const decoded = decodeRecipeFromHash<{ kind: string; rows: Array<{ label: string; value: number }> }>(
      encoded.hash,
      "design-charts"
    );
    expect(decoded).not.toBeNull();
    expect(decoded?.ok).toBe(true);
    if (decoded && decoded.ok) {
      expect(decoded.recipe.payload.kind).toBe("trend-bars");
      expect(decoded.recipe.payload.rows[0]?.value).toBe(42);
    }
  });

  it("rejects cross-studio mismatches, malformed inputs, and oversized payloads over 48 KB", () => {
    const json = serializeDittohRecipe(
      "social-chat",
      "Launch Thread",
      { platform: "imessage", turns: [] }
    );
    const wrongStudio = parseDittohRecipe(json, "design-charts");
    expect(wrongStudio.ok).toBe(false);

    const badJson = parseDittohRecipe("{not-json", "social-chat");
    expect(badJson.ok).toBe(false);

    expect(decodeRecipeFromHash("#other-anchor", "social-chat")).toBeNull();
    const badHash = decodeRecipeFromHash("#recipe=%%%bad%%%", "social-chat");
    expect(badHash && !badHash.ok).toBe(true);

    const huge = encodeRecipeToHash("design-isometric", "Huge", {
      blob: "x".repeat(60_000),
    });
    expect(huge.ok).toBe(false);
  });
});
