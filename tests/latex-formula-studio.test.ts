import { describe, expect, it } from "vitest";
import {
  analyzeLatexSymbols,
  extractLatexBlocksFromText,
  latexToCode,
  latexToPlainEnglish,
  latexToUnicode,
  looksLikeLatex,
  plainMathToLatex,
  prettyFormatLatex,
  stripMathDelimiters,
  wrapLatexForTarget,
} from "@/lib/docs/latex-readable";
import {
  composeFormulaCardSvg,
  renderLatexDocument,
} from "@/lib/docs/latex-svg-engine";
import {
  DEFAULT_FORMULA_CONFIG,
  FORMULA_STARTERS,
  FORMULA_THEMES,
  sanitizeFormulaConfig,
} from "@/lib/docs/latex-types";
import { analyzeOmniInput } from "@/lib/tools/omni-detect";
import {
  decodeRecipeFromHash,
  encodeRecipeToHash,
} from "@/lib/tools/recipe-codec";
import { getLiveTools, getToolById } from "@/lib/tools/registry";
import { getStudioChannelGroups } from "@/lib/tools/studio-channels";

describe("LaTeX Formula Converter & Studio Engine", () => {
  it("strips standard TeX delimiters without damaging inner expressions", () => {
    expect(stripMathDelimiters("$$x^2 + y^2 = r^2$$")).toBe("x^2 + y^2 = r^2");
    expect(stripMathDelimiters("$\\alpha + \\beta$")).toBe("\\alpha + \\beta");
    expect(stripMathDelimiters("\\[\\frac{a}{b}\\]")).toBe("\\frac{a}{b}");
    expect(stripMathDelimiters("\\(E = mc^2\\)")).toBe("E = mc^2");
    expect(
      stripMathDelimiters("\\begin{equation}\na + b = c\n\\end{equation}")
    ).toBe("a + b = c");
  });

  it("accurately detects LaTeX in Omni-Drop without false positives on queries, hex, or URLs", () => {
    expect(looksLikeLatex(String.raw`\frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`)).toBe(
      true
    );
    expect(looksLikeLatex("$$E = mc^2$$")).toBe(true);
    expect(looksLikeLatex(String.raw`\ce{H2O}`)).toBe(true);

    expect(looksLikeLatex("whisper")).toBe(false);
    expect(looksLikeLatex("pdf merge")).toBe(false);
    expect(looksLikeLatex("#ff5722")).toBe(false);
    expect(looksLikeLatex("https://youtube.com/watch?v=123")).toBe(false);

    const detected = analyzeOmniInput(
      String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`
    );
    expect(detected.kind).toBe("latex");
    expect(detected.latex?.unicode).toContain("\u00b1");
    expect(detected.latex?.unicode).toContain("\u221a");
    expect(detected.latex?.english.toLowerCase()).toContain("square root");
  });

  it("converts LaTeX formulas into clean readable Unicode across math, matrices, cases, and chemistry", () => {
    const quad = latexToUnicode(
      String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`
    );
    expect(quad).toContain("x =");
    expect(quad).toContain("\u00b1");
    expect(quad).toContain("\u221a");
    expect(quad).toContain("b\u00b2");
    expect(quad).toContain("/ 2a");

    const chem = latexToUnicode(String.raw`\ce{6CO2 + 6H2O -> C6H12O6 + 6O2}`);
    expect(chem).toContain("CO\u2082");
    expect(chem).toContain("H\u2082O");
    expect(chem).toContain("\u2192");

    const piecewise = latexToUnicode(
      String.raw`f(x) = \begin{cases} x & x > 0 \\ 0 & x \le 0 \end{cases}`
    );
    expect(piecewise).toContain("{");
    expect(piecewise).toContain("\u2264");
  });

  it("translates LaTeX into clear spoken Plain English", () => {
    const quad = latexToPlainEnglish(
      String.raw`x = \frac{-b \pm \sqrt{b^2 - 4ac}}{2a}`
    );
    expect(quad).not.toContain("Negative");
    expect(quad.toLowerCase()).toContain("x equals");
    expect(quad.toLowerCase()).toContain("plus or minus");
    expect(quad.toLowerCase()).toContain("square root");
    expect(quad.toLowerCase()).toContain("squared");
    expect(quad.toLowerCase()).toContain("divided by");

    const sum = latexToPlainEnglish(String.raw`\sum_{i=1}^{n} x_i`);
    expect(sum.toLowerCase()).toContain("the sum from");
    expect(sum.toLowerCase()).toContain("to n of");
  });

  it("pretty-formats LaTeX environments and wraps for Markdown, Notion, and Overleaf", () => {
    const raw = String.raw`\begin{pmatrix} 1 & 0 \\ 0 & 1 \end{pmatrix}`;
    const pretty = prettyFormatLatex(raw);
    expect(pretty).toContain("\\begin{pmatrix}\n");
    expect(pretty).toContain("\n\\end{pmatrix}");

    expect(wrapLatexForTarget("a + b", "markdown-inline")).toBe("$a + b$");
    expect(wrapLatexForTarget("a + b", "markdown-block")).toBe("$$\na + b\n$$");
    expect(wrapLatexForTarget("a + b", "overleaf")).toContain(
      "\\begin{equation}"
    );
  });

  it("generates JavaScript and Python math code expressions", () => {
    const code = latexToCode(String.raw`x = \frac{-b + \sqrt{b^2 - 4ac}}{2a}`);
    expect(code.javascript).toContain("Math.sqrt");
    expect(code.javascript).toContain("**");
    expect(code.python).toContain("math.sqrt");
    expect(code.python).toContain("2 * a");
  });

  it("converts plain math / AsciiMath into valid LaTeX", () => {
    const quadTex = plainMathToLatex("x = (-b +- sqrt(b^2 - 4ac)) / (2a)");
    expect(quadTex).toContain("\\frac");
    expect(quadTex).toContain("\\pm");
    expect(quadTex).toContain("\\sqrt{b^2 - 4ac}");

    const sumTex = plainMathToLatex("sum_(i=1)^n x_i^2 / n");
    expect(sumTex).toContain("\\sum_{i=1}");
    expect(sumTex).toContain("\\frac");

    const rendered = renderLatexDocument(quadTex, true);
    expect(rendered.ok).toBe(true);
  });

  it("extracts inline and display LaTeX blocks from Markdown while ignoring currency", () => {
    const md = [
      "The item costs $100 and shipping is $4.99.",
      "Inline math $a^2 + b^2 = c^2$ and \\(\\alpha + \\beta\\).",
      "Display block:",
      "$$\\int_0^1 x^2 dx = \\frac{1}{3}$$",
    ].join("\n");

    const blocks = extractLatexBlocksFromText(md);
    expect(blocks.length).toBe(3);
    expect(blocks[0]?.latex).toBe("a^2 + b^2 = c^2");
    expect(blocks[1]?.latex).toBe("\\alpha + \\beta");
    expect(blocks[2]?.display).toBe(true);
    expect(blocks[2]?.latex).toContain("\\int_0^1");
  });

  it("analyzes LaTeX commands into a readable symbol breakdown table", () => {
    const list = analyzeLatexSymbols(
      String.raw`\mathcal{L}(\theta) = \frac{1}{N} \sum_{i=1}^{N} (y_i - \hat{y}_i)^2`
    );
    const cmds = list.map((s) => s.command);
    expect(cmds).toContain("\\mathcal");
    expect(cmds).toContain("\\theta");
    expect(cmds).toContain("\\frac");
    expect(cmds).toContain("\\sum");
  });

  it("compiles every starter formula synchronously into standalone Vector SVG + MathML and composes styled cards", () => {
    for (const starter of FORMULA_STARTERS) {
      const res = renderLatexDocument(starter.latex, true);
      expect(res.ok, `starter ${starter.id} failed`).toBe(true);
      if (res.ok) {
        expect(res.svgMarkup).toContain("<svg");
        expect(res.svgMarkup).toContain("<path");
        expect(res.mathml).toContain("<math");
        expect(res.mathml).toContain("http://www.w3.org/1998/Math/MathML");
      }
    }

    const base = renderLatexDocument(DEFAULT_FORMULA_CONFIG.latex, true);
    expect(base.ok).toBe(true);
    if (base.ok) {
      for (const theme of FORMULA_THEMES) {
        const card = composeFormulaCardSvg(base, {
          ...DEFAULT_FORMULA_CONFIG,
          theme: theme.id,
          aspect: "16:9",
          showGrid: true,
        });
        expect(card.svg).toContain("<svg");
        expect(card.svg).not.toContain("<foreignObject");
        expect(card.width).toBeGreaterThanOrEqual(960);
        expect(Math.round((card.width / card.height) * 10)).toBe(18);
      }
    }

    // Syntax error returns structured non-throwing error
    const bad = renderLatexDocument("\\frac{only_one_arg}", true);
    expect(bad.ok).toBe(false);
    if (!bad.ok) {
      expect(bad.error.length).toBeGreaterThan(3);
    }
  });

  it("sanitizes configs, round-trips #recipe= hashes, and registers docs-latex in registry + CH 02 channel", () => {
    const safe = sanitizeFormulaConfig({
      latex: "E = mc^2",
      scalePct: 999,
      paddingPx: -5,
      theme: "nonexistent",
    });
    expect(safe.scalePct).toBe(180);
    expect(safe.paddingPx).toBe(16);
    expect(safe.theme).toBe(DEFAULT_FORMULA_CONFIG.theme);

    const encoded = encodeRecipeToHash("docs-latex", "Einstein", safe);
    expect(encoded.ok).toBe(true);
    if (encoded.ok) {
      const decoded = decodeRecipeFromHash<typeof safe>(
        encoded.hash,
        "docs-latex"
      );
      expect(decoded && decoded.ok).toBe(true);
      if (decoded && decoded.ok) {
        expect(decoded.recipe.payload.latex).toBe("E = mc^2");
      }
    }

    const tool = getToolById("docs-latex");
    expect(tool?.href).toBe("/studio/docs/latex");
    expect(getLiveTools().some((t) => t.id === "docs-latex")).toBe(true);
    const blueGroup = getStudioChannelGroups().find((g) => g.channel === "blue");
    expect(blueGroup?.tools.some((t) => t.id === "docs-latex")).toBe(true);
  });
});
