"use client";

import { useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  buildColourAtlasReport,
  computeWcagContrast,
  extractPaletteFromRgba,
  generateOklchHarmony,
  generateTailwindScale,
  normalizeHex,
  type HarmonyScheme,
} from "@/lib/design/colour-engine";

const HARMONY_OPTIONS: Array<{ id: HarmonyScheme; label: string }> = [
  { id: "complementary", label: "Complementary" },
  { id: "analogous", label: "Analogous" },
  { id: "triadic", label: "Triadic" },
  { id: "split-complementary", label: "Split-Comp" },
  { id: "tetradic", label: "Tetradic" },
  { id: "monochromatic", label: "Monochrome" },
];

export function ColourAtlasStudio() {
  const [hex, setHex] = useState("#d71921");
  const [hexInput, setHexInput] = useState("#d71921");
  const [scheme, setScheme] = useState<HarmonyScheme>("triadic");
  const [extracted, setExtracted] = useState<string[]>([]);
  const [copiedLabel, setCopiedLabel] = useState<string | null>(null);

  const report = useMemo(() => buildColourAtlasReport(hex), [hex]);
  const harmony = useMemo(
    () => generateOklchHarmony(hex, scheme),
    [hex, scheme]
  );
  const scale = useMemo(() => generateTailwindScale(hex), [hex]);

  const matrixSwatches = useMemo(() => {
    const base = extracted.length >= 3 ? extracted.slice(0, 5) : harmony;
    return Array.from(new Set(["#ffffff", "#000000", ...base])).slice(0, 6);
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
    const bitmap = await createImageBitmap(first);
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

  const tailwindCssSnippet = `@theme {\n${scale
    .map((s) => `  --color-brand-${s.step}: ${s.oklch}; /* ${s.hex} */`)
    .join("\n")}\n}`;

  return (
    <StudioShell
      toolId="design-colour-atlas"
      sectionLabel="Design Studio"
      sectionHref="/tools"
      title="Colour Atlas, OKLCH & WCAG Matrix"
      description="Everything about one colour on one page: HEX, RGB, HSL, OKLCH, CMYK, WCAG contrast matrix, OKLCH harmonies, Tailwind 50-950 scale, and image palette extraction."
    >
      <div className="space-y-8">
        {/* Top Inspector Bar */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#ffffff] p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-4">
              <label className="relative h-20 w-20 shrink-0 cursor-pointer border border-[#000000]">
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
                    className="w-32 border border-[#000000] px-3 py-2 font-mono text-sm uppercase focus:outline-none"
                  />
                  {["#d71921", "#000000", "#2563eb", "#059669", "#f59e0b"].map(
                    (preset) => (
                      <button
                        key={preset}
                        type="button"
                        aria-label={`Select ${preset}`}
                        onClick={() => selectHex(preset)}
                        data-theme-preserve="true"
                        style={{ backgroundColor: preset }}
                        className="h-7 w-7 border border-[#000000]"
                      />
                    )
                  )}
                </div>
                <p className="font-mono text-[11px] text-[#525252]">
                  Relative luminance: {report.luminance} · Click any notation to
                  copy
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
                  className="flex items-center justify-between gap-2 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-3 py-2 text-left font-mono text-xs hover:border-[#000000]"
                >
                  <span className="text-[10px] uppercase text-[#525252]">
                    {entry.label}
                  </span>
                  <span className="truncate text-[#000000]">
                    {copiedLabel === entry.label ? "Copied!" : entry.value}
                  </span>
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3 pt-1 font-mono text-xs">
              <div
                data-theme-preserve="true"
                style={{ backgroundColor: "#ffffff", color: report.hex }}
                className="flex items-center justify-between border border-[#d4d4d4] p-3"
              >
                <span className="font-bold">On White</span>
                <span>
                  {report.contrastWhite}:1 ({report.aaaWhite ? "AAA" : report.aaWhite ? "AA" : "Low"})
                </span>
              </div>
              <div
                data-theme-preserve="true"
                style={{ backgroundColor: "#000000", color: report.hex }}
                className="flex items-center justify-between border border-[#000000] p-3"
              >
                <span className="font-bold">On Black</span>
                <span>
                  {report.contrastBlack}:1 ({report.aaaBlack ? "AAA" : report.aaBlack ? "AA" : "Low"})
                </span>
              </div>
            </div>
          </div>

          {/* Image Palette Extractor */}
          <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 lg:col-span-5">
            <span className="block font-mono text-xs font-medium uppercase text-[#000000]">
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
                    className="flex flex-col overflow-hidden border border-[#000000] text-left"
                  >
                    <span
                      data-theme-preserve="true"
                      className="block h-10 w-full"
                      style={{ backgroundColor: swatch }}
                    />
                    <span className="bg-[#ffffff] px-2 py-1 font-mono text-[10px] uppercase text-[#000000]">
                      {swatch}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        {/* OKLCH Harmonies */}
        <section className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-medium uppercase text-[#000000]">
              OKLCH Colour Harmonies
            </h2>
            <div className="flex flex-wrap gap-1.5">
              {HARMONY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setScheme(opt.id)}
                  className={`border px-2.5 py-1 font-mono text-[11px] ${
                    scheme === opt.id
                      ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                      : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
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
                className="overflow-hidden border border-[#000000] text-left"
              >
                <span
                  data-theme-preserve="true"
                  className="block h-16 w-full"
                  style={{ backgroundColor: swatch }}
                />
                <div className="flex items-center justify-between bg-[#ffffff] px-2.5 py-2 font-mono text-[11px] text-[#000000]">
                  <span className="uppercase">{swatch}</span>
                  <span className="text-[10px] text-[#525252]">
                    {copiedLabel === `harm-${idx}` ? "Copied" : "Copy"}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* Tailwind 50-950 Scale */}
        <section className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-mono text-xs font-medium uppercase text-[#000000]">
              Tailwind v4 Scale (50-950 in OKLCH)
            </h2>
            <button
              type="button"
              onClick={() => copyText(tailwindCssSnippet, "tw-css")}
              className="dittoh-btn border border-[#000000] bg-[#000000] px-3 py-1.5 font-mono text-[11px] text-[#ffffff]"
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
                className="overflow-hidden border border-[#d4d4d4] text-left hover:border-[#000000]"
              >
                <span
                  data-theme-preserve="true"
                  className="block h-12 w-full"
                  style={{ backgroundColor: entry.hex }}
                />
                <div className="bg-[#ffffff] px-1.5 py-1.5 font-mono text-[10px] text-[#000000]">
                  <span className="block font-medium">{entry.step}</span>
                  <span className="block uppercase text-[#525252]">
                    {copiedLabel === `tw-${entry.step}` ? "Copied" : entry.hex}
                  </span>
                </div>
              </button>
            ))}
          </div>
        </section>

        {/* WCAG Contrast Matrix */}
        <section className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
          <h2 className="font-mono text-xs font-medium uppercase text-[#000000]">
            WCAG 2.1 Contrast Matrix (Text / Background Pairs)
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full border-collapse font-mono text-[11px]">
              <thead>
                <tr>
                  <th className="border border-[#d4d4d4] bg-[#f4f4f4] p-2 text-left">
                    FG \ BG
                  </th>
                  {matrixSwatches.map((bg) => (
                    <th
                      key={bg}
                      className="border border-[#d4d4d4] bg-[#f4f4f4] p-2 uppercase"
                    >
                      {bg}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {matrixSwatches.map((fg) => (
                  <tr key={fg}>
                    <td className="border border-[#d4d4d4] bg-[#f4f4f4] p-2 font-medium uppercase">
                      {fg}
                    </td>
                    {matrixSwatches.map((bg) => {
                      const ratio = computeWcagContrast(fg, bg);
                      const grade =
                        ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "LG" : "FAIL";
                      return (
                        <td
                          key={`${fg}-${bg}`}
                          data-theme-preserve="true"
                          style={{ backgroundColor: bg, color: fg }}
                          className="border border-[#d4d4d4] p-2 text-center font-medium"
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
