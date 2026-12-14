import { describe, expect, it } from "vitest";
import {
  clearHandoffFiles,
  consumeHandoffFiles,
  stageHandoffFiles,
} from "@/lib/tools/artifact-handoff";
import {
  analyzeOmniInput,
  detectToolsForDroppedFiles,
  parseHexColour,
} from "@/lib/tools/omni-detect";
import {
  TOOL_REGISTRY,
  getLiveTools,
  getPdfTools,
  matchToolsForFile,
  searchTools,
} from "@/lib/tools/registry";

describe("Dittoh Creative Studio tool registry and omni-detector", () => {
  it("registers unique tool IDs and exposes all 8 live PDF studio tools plus ASCII and v5 labs", () => {
    const ids = TOOL_REGISTRY.map((t) => t.id);
    expect(new Set(ids).size).toBe(ids.length);

    const pdfTools = getPdfTools();
    expect(pdfTools.length).toBe(8);

    const liveIds = getLiveTools().map((t) => t.id);
    expect(liveIds).toContain("pdf-from-image");
    expect(liveIds).toContain("pdf-to-image");
    expect(liveIds).toContain("pdf-organize");
    expect(liveIds).toContain("pdf-compress");
    expect(liveIds).toContain("pdf-annotate");
    expect(liveIds).toContain("pdf-sign");
    expect(liveIds).toContain("pdf-security");
    expect(liveIds).toContain("pdf-ocr");
    expect(liveIds).toContain("ascii-photo");
    expect(liveIds).toContain("ascii-video");
    expect(liveIds).toContain("ascii-text");
    expect(liveIds).toContain("image-sticker");
    expect(liveIds).toContain("image-vectorize");
    expect(liveIds).toContain("audio-audiogram");
    expect(liveIds).toContain("social-mockups");
    expect(liveIds).toContain("social-chat");
    expect(liveIds).toContain("design-charts");
  });

  it("matches dropped PDFs and images to the right studios", () => {
    const pdfMatches = matchToolsForFile({
      name: "deck.pdf",
      type: "application/pdf",
    }).map((t) => t.id);
    expect(pdfMatches).toContain("pdf-organize");
    expect(pdfMatches).toContain("pdf-to-image");
    expect(pdfMatches).toContain("pdf-compress");
    expect(pdfMatches).not.toContain("ascii-photo");

    const imgMatches = matchToolsForFile({
      name: "poster.png",
      type: "image/png",
    }).map((t) => t.id);
    expect(imgMatches).toContain("pdf-from-image");
    expect(imgMatches).toContain("ascii-photo");
    expect(imgMatches).toContain("image-sticker");

    const multiPdf = detectToolsForDroppedFiles([
      new File([new Uint8Array([1])], "a.pdf", { type: "application/pdf" }),
      new File([new Uint8Array([2])], "b.pdf", { type: "application/pdf" }),
    ]);
    expect(multiPdf[0]?.id).toBe("pdf-organize");
  });

  it("parses hex colours with accurate RGB, HSL, and WCAG contrast ratios", () => {
    const red = parseHexColour("#d71921");
    expect(red).not.toBeNull();
    expect(red?.hex).toBe("#d71921");
    expect(red?.rgb).toBe("rgb(215, 25, 33)");
    expect(red?.contrastOnWhite).toBeGreaterThan(4.5);
    expect(red?.aaWhite).toBe(true);

    const detected = analyzeOmniInput("#d71921");
    expect(detected.kind).toBe("colour");
    expect(detected.colour?.hex).toBe("#d71921");

    const queryResult = searchTools("merge pdf");
    expect(queryResult.some((t) => t.id === "pdf-organize")).toBe(true);
    expect(searchTools("postage stamp").some((t) => t.id === "image-sticker")).toBe(
      true
    );
    expect(searchTools("ios widget").some((t) => t.id === "social-mockups")).toBe(
      true
    );
    expect(searchTools("chat story").some((t) => t.id === "social-chat")).toBe(
      true
    );
    expect(searchTools("motion chart").some((t) => t.id === "design-charts")).toBe(
      true
    );
  });

  it("stages and consumes handoff files cleanly by target tool", () => {
    clearHandoffFiles();
    const sample = new File(["hello"], "sample.pdf", {
      type: "application/pdf",
    });
    stageHandoffFiles([sample], {
      sourceToolId: "pdf-from-image",
      targetToolId: "pdf-compress",
    });

    expect(consumeHandoffFiles("pdf-sign")).toHaveLength(0);
    const consumed = consumeHandoffFiles("pdf-compress");
    expect(consumed).toHaveLength(1);
    expect(consumed[0]?.name).toBe("sample.pdf");
    // Second consume returns empty after transfer
    expect(consumeHandoffFiles("pdf-compress")).toHaveLength(0);
  });
});
