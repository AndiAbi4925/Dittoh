import fs from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { buildEasedCssGradient } from "@/lib/design/eased-gradients";
import {
  V4_EASED_STOPS,
  V4_NEUTRAL_HUE_DEG,
  V4_PALETTE,
  V4_SHADOWS,
} from "@/lib/design/tokens-v4";
import {
  follow,
  settleCritically,
  stepSpring,
} from "@/lib/motion/tactile-loop";

const SRC_ROOT = path.resolve(import.meta.dirname, "../src");

function collectTsxFiles(dir: string): string[] {
  const out: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      out.push(...collectTsxFiles(full));
    } else if (entry.name.endsWith(".tsx") || entry.name.endsWith(".ts")) {
      out.push(full);
    }
  }
  return out;
}

describe("Dittoh v4.1 17 UI Craft & Polish Values", () => {
  const css = fs.readFileSync(path.join(SRC_ROOT, "app/globals.css"), "utf8");
  const layout = fs.readFileSync(path.join(SRC_ROOT, "app/layout.tsx"), "utf8");
  const allFiles = collectTsxFiles(SRC_ROOT);

  it("enforces core CSS craft primitives: slashed zeros, hanging quotes, overflow clip, single-line buttons, focus rings, highlight bleed, group fades, tinted shadows, and eased scrims", () => {
    expect(css).toContain("overflow-x: clip");
    expect(css).toContain("slashed-zero tabular-nums");
    expect(css).toContain('font-feature-settings: "zero" 1, "tnum" 1');
    expect(css).toContain("hanging-punctuation: first allow-end last");
    expect(css).toContain(".dittoh-hang-quote");
    expect(css).toContain(".dittoh-fade-group");
    expect(css).toContain("isolation: isolate");
    expect(css).toContain(".dittoh-highlight-bleed");
    expect(css).toContain("white-space: nowrap");
    expect(css).toContain("outline: 2px solid var(--highlight)");
    expect(css).toContain("--shadow-accent:");
    expect(css).toContain("--eased-scrim-top:");
    expect(css).toContain("--eased-scrim-bottom:");
    expect(css).toContain("--highlight-ink:");
    expect(css).toContain("--highlight-fill:");
    expect(css).toContain("caret-color: var(--highlight)");
    expect(css).toContain("text-wrap: balance");
    expect(css).toContain("text-wrap: pretty");
    expect(css).not.toContain("animation-duration: 0.01ms !important");
  });

  it("ships OpenGraph & Twitter preview image routes and complete root metadata", () => {
    expect(fs.existsSync(path.join(SRC_ROOT, "app/opengraph-image.tsx"))).toBe(
      true
    );
    expect(fs.existsSync(path.join(SRC_ROOT, "app/twitter-image.tsx"))).toBe(
      true
    );
    expect(layout).toContain("openGraph:");
    expect(layout).toContain("twitter:");
    expect(layout).toContain("summary_large_image");
    expect(layout).toContain("/opengraph-image");
    expect(layout).toContain("min-h-[100svh]");
  });

  it("uses svh instead of vh/min-h-screen across every route and component", () => {
    const violations: string[] = [];
    for (const file of allFiles) {
      const content = fs.readFileSync(file, "utf8");
      if (/\b(?:min-h-screen|h-screen)\b|100vh|\b\d+vh\b/.test(content)) {
        violations.push(path.relative(SRC_ROOT, file));
      }
    }
    expect(violations).toEqual([]);
  });

  it("eliminates transition-all and destructive focus:outline-none across src/", () => {
    const transitionViolations: string[] = [];
    const outlineViolations: string[] = [];
    for (const file of allFiles) {
      const content = fs.readFileSync(file, "utf8");
      if (/\btransition-all\b/.test(content)) {
        transitionViolations.push(path.relative(SRC_ROOT, file));
      }
      if (/\boutline-none\b/.test(content)) {
        outlineViolations.push(path.relative(SRC_ROOT, file));
      }
    }
    expect(transitionViolations).toEqual([]);
    expect(outlineViolations).toEqual([]);
  });

  it("keeps same-hue anodized neutral tokens, tinted shadows, and cubic-eased gradient stops", () => {
    expect(V4_NEUTRAL_HUE_DEG).toBe(48);
    expect(V4_PALETTE.light.muted).toBe("#575651");
    expect(V4_SHADOWS.light.accent).toContain("255, 87, 34");
    expect(V4_SHADOWS.dark.accent).toContain("255, 87, 34");
    expect(V4_EASED_STOPS.length).toBeGreaterThanOrEqual(10);

    const grad = buildEasedCssGradient("to bottom", "#ecebe6", "#18191b", 1, 0);
    expect(grad).toContain("linear-gradient(to bottom");
    expect(grad).toContain("0%");
    expect(grad).toContain("100%");
  });

  it("enforces zero pill capsules and zero user-facing offline copy across core chrome", () => {
    const noPillFiles = [
      "components/SiteHeader.tsx",
      "components/SiteFooter.tsx",
      "components/ThemeToggle.tsx",
      "components/MinimalHomeHero.tsx",
      "components/home/ArchitecturalStudioGrid.tsx",
      "components/StudioShell.tsx",
      "components/studio/SuiteSidebar.tsx",
      "components/studio/BottomExportDock.tsx",
      "components/studio/AnimateReplayPill.tsx",
      "components/templates/TemplateFilterBar.tsx",
      "components/templates/TemplateRecipeCard.tsx",
      "components/ToolsDirectoryClient.tsx",
      "components/guide/GuideAnchorBar.tsx",
    ];
    for (const rel of noPillFiles) {
      const content = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      expect(content, `rounded-full pill found in ${rel}`).not.toContain(
        "rounded-full"
      );
    }

    const noOfflineCopyFiles = [
      "components/SiteFooter.tsx",
      "components/MinimalHomeHero.tsx",
      "components/StudioShell.tsx",
      "components/studio/SuiteSidebar.tsx",
      "components/ToolsDirectoryClient.tsx",
      "components/pdf/PdfHubClient.tsx",
    ];
    for (const rel of noOfflineCopyFiles) {
      const content = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      expect(content, `offline UI copy found in ${rel}`).not.toMatch(
        /\b(?:offline ready|runs offline|full offline)\b/i
      );
    }
  });

  it("converges tactile-loop springs, eased follow, and critically damped settle deterministically", () => {
    expect(follow(0, 100, 1 / 60, 0.1, true)).toBe(100);
    const next = follow(0, 100, 1 / 60, 0.1, false);
    expect(next).toBeGreaterThan(10);
    expect(next).toBeLessThan(30);

    const springState = { at: 0, rate: 0 };
    for (let i = 0; i < 120; i += 1) {
      stepSpring(springState, 1, 1 / 60, 320, 26, false);
    }
    expect(springState.at).toBeCloseTo(1, 2);

    const settleState = { at: 0, rate: 0 };
    for (let i = 0; i < 120; i += 1) {
      settleCritically(settleState, 1, 1 / 60, 0.15, false);
    }
    expect(settleState.at).toBeCloseTo(1, 2);
  });

  it("keeps migrated v4.1 routes and home instruments free of legacy v1 monochrome hex leaks", () => {
    const guardedFiles = [
      "app/guide/page.tsx",
      "app/privacy/page.tsx",
      "app/terms/page.tsx",
      "app/error.tsx",
      "app/not-found.tsx",
      "components/CommandPalette.tsx",
      "components/CopyEmailButton.tsx",
      "components/home/LocalManifestoSection.tsx",
      "components/studio/StepProgressHeader.tsx",
      "components/studio/MediaDropzone.tsx",
      "components/studio/ConvertStepViews.tsx",
      "components/design/ColourAtlasStudio.tsx",
      "components/print/ZineImposerStudio.tsx",
      "components/pdf/PdfDropzone.tsx",
      "components/pdf/PdfOcrStudio.tsx",
      "components/image/SvgVectorizerStudio.tsx",
      "components/audio/AudiogramStudio.tsx",
      "components/docs/LatexFormulaStudio.tsx",
      "components/docs/LatexReadableOutputs.tsx",
    ];
    const legacyHex = /#(?:d71921|ffffff|000000|525252)\b/i;

    for (const rel of guardedFiles) {
      const content = fs.readFileSync(path.join(SRC_ROOT, rel), "utf8");
      expect(content, `legacy v1 hex found in ${rel}`).not.toMatch(legacyHex);
    }
  });
});
