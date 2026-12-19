"use client";

import { useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  SpecSheetExportControl,
  type SpecSheetExportSelection,
} from "@/components/studio/SpecSheetExportControl";
import { StudioPlateFrame } from "@/components/studio/StudioPlateFrame";
import {
  buildColourAtlasReport,
  computeWcagContrast,
  extractPaletteFromRgba,
  generateOklchHarmony,
  generateTailwindScale,
  normalizeHex,
  type HarmonyScheme,
} from "@/lib/design/colour-engine";
import { renderColourSpecimenCanvas } from "@/lib/design/colour-spec-plate";
import {
  canvasToSpecSheetPngBytes,
  downloadSpecSheetPdf,
} from "@/lib/export/spec-sheet-canvas";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { formatBytes } from "@/lib/pdf/pdf-operations";

const HARMONY_OPTIONS: Array<{ id: HarmonyScheme; label: string }> = [
  { id: "complementary", label: "Complementary" },
  { id: "analogous", label: "Analogous" },
  { id: "triadic", label: "Triadic" },
  { id: "split-complementary", label: "Split-Comp" },
  { id: "tetradic", label: "Tetradic" },
  { id: "monochromatic", label: "Monochrome" },
];

const STARTER_SWATCHES = [
  "#ff5722",
  "#18191b",
  "#2563eb",
  "#008f66",
  "#d97706",
] as const;

export function ColourAtlasStudio() {
  const [hex, setHex] = useState("#ff5722");
  const [hexInput, setHexInput] = useState("#ff5722");
  const [scheme, setScheme] = useState<HarmonyScheme>("triadic");
  const [extracted, setExtracted] = useState<string[]>([]);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);
  const [isPressingPdf, setIsPressingPdf] = useState(false);
  const [pdfNotice, setPdfNotice] = useState<string | null>(null);

  const report = useMemo(() => buildColourAtlasReport(hex), [hex]);
  const harmony = useMemo(
    () => generateOklchHarmony(hex, scheme),
    [hex, scheme]
  );
  const scale = useMemo(() => generateTailwindScale(hex), [hex]);

  const matrixSwatches = useMemo(() => {
    const base = extracted.length >= 3 ? extracted.slice(0, 5) : harmony;
    return Array.from(new Set(["#ecebe6", "#18191b", ...base])).slice(0, 6);
  }, [extracted, harmony]);

  const selectHex = (value: string) => {
    const norm = normalizeHex(value);
    if (norm) {
      setHex(norm);
      setHexInput(norm);
    }
  };

  const copyText = (text: string, label: string) => {
    void navigator.clipboard?.writeText(text);
    setCopiedLabel(label);
    window.setTimeout(() => setCopiedLabel(null), 1500);
  };

  const handleExtractFromImage = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    let bitmap: ImageBitmap;
    try {
      bitmap = await decodeImageBitmapResilient(first, {
        maxDimension: 1024,
        fileName: first.name,
      });
    } catch {
      return;
    }
    const maxDim = 240;
    const scaleFactor = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const w = Math.max(1, Math.round(bitmap.width * scaleFactor));
    const h = Math.max(1, Math.round(bitmap.height * scaleFactor));
    const canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return;
    }
    ctx.drawImage(bitmap, 0, 0, w, h);
    bitmap.close();
    const imgData = ctx.getImageData(0, 0, w, h);
    canvas.width = 0;
    canvas.height = 0;

    const palette = extractPaletteFromRgba(imgData.data, 6);
    setExtracted(palette);
    const lead = palette[0];
    if (lead) selectHex(lead);
  };

  const handleExportSpecPdf = async (prefs: SpecSheetExportSelection) => {
    setIsPressingPdf(true);
    setPdfNotice(null);
    const canvas = document.createElement("canvas");
    try {
      renderColourSpecimenCanvas(canvas, report, scale, harmony);
      const pngBytes = await canvasToSpecSheetPngBytes(canvas);
      const bytes = await downloadSpecSheetPdf(
        {
          ...prefs,
          plateCode: `CH 03 | ${report.hex.toUpperCase()}`,
          studioName: "Colour Atlas, OKLCH & WCAG Matrix",
          title: `Brand Colour Spec ${report.hex.toUpperCase()}`,
          subtitle: `${report.oklchString} | ${report.cmykString} | Harmony: ${scheme}`,
          pngBytes,
          meta: [
            { label: "HEX / RGB", value: `${report.hex.toUpperCase()} / ${report.rgbString}` },
            { label: "OKLCH", value: report.oklchString },
            { label: "HSL", value: report.hslString },
            { label: "CMYK Process", value: report.cmykString },
            {
              label: "Contrast On White",
              value: `${report.contrastWhite}:1 (${report.aaaWhite ? "AAA" : report.aaWhite ? "AA" : "Low"})`,
            },
            {
              label: "Contrast On Ink",
              value: `${report.contrastBlack}:1 (${report.aaaBlack ? "AAA" : report.aaBlack ? "AA" : "Low"})`,
            },
          ],
          swatches: harmony.map((swatch, idx) => ({
            label: idx === 0 ? "Primary" : `Harm 0${idx + 1}`,
            hex: swatch,
          })),
        },
        `colour-spec-${report.hex.replace("#", "")}`
      );
      setPdfNotice(
        `Pressed ${prefs.paper.toUpperCase()} ${prefs.orientation} colour spec sheet PDF (${formatBytes(bytes)}).`
      );
    } catch (err) {
      setPdfNotice(
        err instanceof Error ? err.message : "Could not export colour spec sheet."
      );
    } finally {
      canvas.width = 0;
      canvas.height = 0;
      setIsPressingPdf(false);
    }
  };

  const tailwindCssSnippet = `@theme {\n${scale
    .map((s) => `  --color-brand-${s.step}: ${s.oklch}; /* ${s.hex} */`)
    .join("\n")}\n}`;

  return (
    <StudioShell
      toolId="design-colour-atlas"
      sectionLabel="Design Studio"
      sectionHref="/tools#design"
      title="Colour Atlas, OKLCH & WCAG Matrix"
      description="Everything about one colour on one page: HEX, RGB, HSL, OKLCH, CMYK, WCAG contrast matrix, OKLCH harmonies, Tailwind 50-950 scale, photo extraction, and printable A4/Letter spec sheets."
    >
      <div className="space-y-8">
        {/* Top Inspector Bar wrapped in Editorial StudioPlateFrame */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <StudioPlateFrame
            plateCode="CH 03 · PLATE CA"
            title="Colour Specimen & Contrast"
            channel="green"
            hint="Click any swatch or notation to copy locally"
            readout={`${report.hex.toUpperCase()} · L ${report.luminance} · ${scheme.toUpperCase()}`}
            className="lg:col-span-7"
            topActions={
              <SpecSheetExportControl
                busy={isPressingPdf}
                label="Colour Spec PDF"
                onExport={handleExportSpecPdf}
              />
            }
          >
            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-4">
                <label className="relative h-20 w-20 shrink-0 cursor-pointer overflow-hidden rounded-[4px] border border-[var(--rule-strong)]">
                  <span
                    data-theme-preserve="true"
                    className="block h-full w-full"
                    style={{ backgroundColor: report.hex }}
                  />
                  <input
                    type="color"
                    aria-label="Pick colour"
                    value={report.hex}
                    onChange={(e) => selectHex(e.target.value)}
                    className="sr-only"
                  />
                </label>

                <div className="flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="text"
                      value={hexInput}
                      aria-label="Hex colour code"
                      onChange={(e) => {
                        setHexInput(e.target.value);
                        const norm = normalizeHex(e.target.value);
                        if (norm) setHex(norm);
                      }}
                      className="w-32 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--paper)] px-3 py-2 font-mono text-sm uppercase text-[var(--ink)]"
                    />
                    {STARTER_SWATCHES.map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        aria-label={`Select ${preset}`}
                        onClick={() => selectHex(preset)}
                        data-theme-preserve="true"
                        style={{ backgroundColor: preset }}
                        className="h-7 w-7 rounded-[2px] border border-[var(--rule-strong)]"
                      />
                    ))}
                  </div>
                  <p className="font-mono text-[11px] font-medium text-[var(--muted-ink)]">
                    Relative luminance: {report.luminance} · Click any notation to copy
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                {[
                  { label: "HEX", value: report.hex.toUpperCase() },
                  { label: "RGB", value: report.rgbString },
                  { label: "HSL", value: report.hslString },
                  { label: "OKLCH", value: report.oklchString },
                  { label: "CMYK", value: report.cmykString },
                ].map((entry) => (
                  <button
                    key={entry.label}
                    type="button"
                    onClick={() => copyText(entry.value, entry.label)}
                    className="flex items-center justify-between gap-2 rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 text-left font-mono text-xs transition-colors hover:border-[var(--ink)] hover:bg-[var(--card)]"
                  >
                    <span className="text-[10.5px] font-medium uppercase text-[var(--muted-ink)]">
                      {entry.label}
                    </span>
                    <span className="truncate font-semibold text-[var(--ink)]">
                      {copiedLabel === entry.label ? "Copied!" : entry.value}
                    </span>
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1 font-mono text-xs">
                <div
                  data-theme-preserve="true"
                  style={{ backgroundColor: "#fbf8f3", color: report.hex }}
                  className="flex items-center justify-between rounded-[4px] border border-[var(--rule)] p-3"
                >
                  <span className="font-bold">On Paper</span>
                  <span>
                    {report.contrastWhite}:1 (
                    {report.aaaWhite ? "AAA" : report.aaWhite ? "AA" : "Low"})
                  </span>
                </div>
                <div
                  data-theme-preserve="true"
                  style={{ backgroundColor: "#1f1a14", color: report.hex }}
                  className="flex items-center justify-between rounded-[4px] border border-[var(--rule-strong)] p-3"
                >
                  <span className="font-bold">On Ink</span>
                  <span>
                    {report.contrastBlack}:1 (
                    {report.aaaBlack ? "AAA" : report.aaBlack ? "AA" : "Low"})
                  </span>
                </div>
              </div>

              {pdfNotice && (
                <p
                  role="status"
                  className="rounded-[4px] border border-[var(--rule)] bg-[var(--paper)] px-3 py-2 font-mono text-[11px] font-medium text-[var(--ink)]"
                >
                  {pdfNotice}
                </p>
              )}
            </div>
          </StudioPlateFrame>

          {/* Image Palette Extractor */}
          <div className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5 lg:col-span-5">
            <span className="block font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
              Extract Palette from Photo
            </span>
            <PdfDropzone
              accept="image/png,image/jpeg,image/webp"
              label="Drop any image to extract 6 dominant swatches"
              hint="Click an extracted swatch to load it into Colour Atlas"
              buttonLabel="Pick Photo"
              onFiles={(files) => void handleExtractFromImage(files)}
            />
            {extracted.length > 0 && (
              <div className="grid grid-cols-3 gap-2">
                {extracted.map((swatch) => (
                  <button
                    key={swatch}
                    type="button"
                    onClick={() => selectHex(swatch)}
                    className="flex flex-col overflow-hidden rounded-[4px] border border-[var(--rule-strong)] text-left"
                  >
                    <span
                      data-theme-preserve="true"
                      className="block h-10 w-full"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="bg-[var(--paper)] px-2 py-1 font-mono text-[10.5px] font-medium uppercase text-[var(--ink)]">
                      {swatch}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* OKLCH Harmonies */}
        <section className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
              OKLCH Colour Harmonies
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {HARMONY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScheme(opt.id)}
                  className={`whitespace-nowrap rounded-[2px] border px-2.5 py-1 font-mono text-[11px] font-medium transition-colors ${
                    scheme === opt.id
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule)] bg-[var(--paper)] text-[var(--muted-ink)] hover:border-[var(--ink)] hover:text-[var(--ink)]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {harmony.map((swatch, idx) => (
              <button
                key={`${swatch}-${idx}`}
                type="button"
                onClick={() => copyText(swatch, `harm-${idx}`)}
                className="overflow-hidden rounded-[4px] border border-[var(--rule-strong)] text-left transition-colors hover:border-[var(--ink)]"
              >
                <span
                  data-theme-preserve="true"
                  className="block h-16 w-full"
                  style={{ backgroundColor: swatch }}
                />
                <div className="flex items-center justify-between bg-[var(--paper)] px-2.5 py-2 font-mono text-[11px] text-[var(--ink)]">
                  <span className="font-semibold uppercase">{swatch}</span>
                  <span className="text-[10.5px] text-[var(--muted-ink)]">
                    {copiedLabel === `harm-${idx}` ? "Copied" : "Copy"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Tailwind 50-950 Scale */}
        <section className="space-y-4 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
              Tailwind v4 Scale (50-950 in OKLCH)
            </h2>
            <button
              type="button"
              onClick={() => copyText(tailwindCssSnippet, "tw-css")}
              className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-3 py-1.5 font-mono text-[11px] text-[var(--paper)]"
            >
              {copiedLabel === "tw-css" ? "Copied @theme CSS!" : "Copy @theme CSS"}
            </button>
          </div>

          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-11">
            {scale.map((entry) => (
              <button
                key={entry.step}
                type="button"
                onClick={() => copyText(entry.hex, `tw-${entry.step}`)}
                className="overflow-hidden rounded-[4px] border border-[var(--rule)] text-left transition-colors hover:border-[var(--ink)]"
              >
                <span
                  data-theme-preserve="true"
                  className="block h-12 w-full"
                  style={{ backgroundColor: entry.hex }}
                />
                <div className="bg-[var(--paper)] px-1.5 py-1.5 font-mono text-[10.5px] text-[var(--ink)]">
                  <span className="block font-semibold">{entry.step}</span>
                  <span className="block uppercase text-[var(--muted-ink)]">
                    {copiedLabel === `tw-${entry.step}` ? "Copied" : entry.hex}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* WCAG Contrast Matrix */}
        <section className="space-y-3 rounded-[4px] border border-[var(--rule)] bg-[var(--card)] p-5">
          <h2 className="font-mono text-xs font-semibold uppercase tracking-[0.14em] text-[var(--ink)]">
            WCAG 2.1 Contrast Matrix (Text / Background Pairs)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="border border-[var(--rule)] bg-[var(--paper)] p-2 text-left text-[var(--ink)]">
                    FG \ BG
                  </th>
                  {matrixSwatches.map((bg) => (
                    <th
                      key={bg}
                      className="border border-[var(--rule)] bg-[var(--paper)] p-2 uppercase text-[var(--ink)]"
                    >
                      {bg}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixSwatches.map((fg) => (
                  <tr key={fg}>
                    <td className="border border-[var(--rule)] bg-[var(--paper)] p-2 font-semibold uppercase text-[var(--ink)]">
                      {fg}
                    </td>
                    {matrixSwatches.map((bg) => {
                      const ratio = computeWcagContrast(fg, bg);
                      const grade =
                        ratio >= 7
                          ? "AAA"
                          : ratio >= 4.5
                            ? "AA"
                            : ratio >= 3
                              ? "LG"
                              : "FAIL";
                      return (
                        <td
                          key={`${fg}-${bg}`}
                          data-theme-preserve="true"
                          style={{ backgroundColor: bg, color: fg }}
                          className="border border-[var(--rule)] p-2 text-center font-semibold"
                        >
                          {fg === bg ? "-" : `${ratio}:1 ${grade}`}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </StudioShell>
  );
}
