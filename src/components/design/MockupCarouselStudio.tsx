"use client";

import { useEffect, useRef, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  triggerBlobDownload,
  triggerPdfBytesDownload,
} from "@/lib/pdf/browser-utils";
import {
  bundleFilesToZip,
  createPdfFromImageBuffers,
  sanitizePdfStem,
} from "@/lib/pdf/pdf-operations";
import { getToolById } from "@/lib/tools/registry";

type MockupFrame = "browser" | "macbook" | "phone" | "matte";
type MockupBackdrop = "light" | "obsidian" | "grid" | "crimson" | "editorial";
type MockupAspect = "auto" | "16:9" | "4:3" | "1:1" | "4:5";

interface CarouselSlide {
  index: number;
  url: string;
  blob: Blob;
  bytes: Uint8Array;
  fileName: string;
}

export function MockupCarouselStudio() {
  const [tab, setTab] = useState<"mockup" | "carousel">("mockup");

  // Mockup state
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [shotFile, setShotFile] = useState<File | null>(null);
  const [shotBitmap, setShotBitmap] = useState<ImageBitmap | null>(null);
  const [frame, setFrame] = useState<MockupFrame>("browser");
  const [backdrop, setBackdrop] = useState<MockupBackdrop>("grid");
  const [aspect, setAspect] = useState<MockupAspect>("16:9");
  const [paddingPx, setPaddingPx] = useState(72);
  const [shadowDepth, setShadowDepth] = useState(32);
  const [browserUrl, setBrowserUrl] = useState("dittoh.vercel.app");
  const [exportedShot, setExportedShot] = useState<File | null>(null);

  // Carousel slicer state
  const [panoFile, setPanoFile] = useState<File | null>(null);
  const [slideCount, setSlideCount] = useState(3);
  const [slideRatio, setSlideRatio] = useState<"4:5" | "1:1">("4:5");
  const [slides, setSlides] = useState<CarouselSlide[]>([]);
  const [isSlicing, setIsSlicing] = useState(false);

  const slidesRef = useRef<CarouselSlide[]>([]);
  useEffect(() => {
    slidesRef.current = slides;
  }, [slides]);

  useEffect(() => {
    return () => {
      shotBitmap?.close();
      for (const s of slidesRef.current) URL.revokeObjectURL(s.url);
    };
  }, [shotBitmap]);

  const loadScreenshot = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    shotBitmap?.close();
    const bm = await createImageBitmap(first);
    setShotFile(first);
    setShotBitmap(bm);
    setExportedShot(null);
  };

  // Render live Mockup Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || !shotBitmap) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const chromeTop = frame === "browser" ? 36 : frame === "macbook" ? 24 : 0;
    const baseW = Math.min(1600, Math.max(900, shotBitmap.width + paddingPx * 2));
    const outW = baseW;
    let outH = shotBitmap.height + chromeTop + paddingPx * 2;

    if (aspect === "16:9") outH = Math.round((outW * 9) / 16);
    else if (aspect === "4:3") outH = Math.round((outW * 3) / 4);
    else if (aspect === "1:1") outH = outW;
    else if (aspect === "4:5") outH = Math.round((outW * 5) / 4);

    canvas.width = outW;
    canvas.height = outH;

    // Draw backdrop
    if (backdrop === "obsidian") {
      ctx.fillStyle = "#0a0a0a";
      ctx.fillRect(0, 0, outW, outH);
    } else if (backdrop === "crimson") {
      const grad = ctx.createLinearGradient(0, 0, outW, outH);
      grad.addColorStop(0, "#141414");
      grad.addColorStop(0.7, "#3a0b0f");
      grad.addColorStop(1, "#d71921");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, outW, outH);
    } else if (backdrop === "editorial") {
      ctx.fillStyle = "#eceae4";
      ctx.fillRect(0, 0, outW, outH);
    } else {
      ctx.fillStyle = "#f4f4f4";
      ctx.fillRect(0, 0, outW, outH);
    }

    if (backdrop === "grid") {
      ctx.fillStyle = "#d4d4d4";
      for (let y = 24; y < outH; y += 28) {
        for (let x = 24; x < outW; x += 28) {
          ctx.fillRect(x, y, 2, 2);
        }
      }
    }

    const availW = Math.max(120, outW - paddingPx * 2);
    const availH = Math.max(120, outH - paddingPx * 2 - chromeTop);
    const scale = Math.min(availW / shotBitmap.width, availH / shotBitmap.height);
    const imgW = Math.round(shotBitmap.width * scale);
    const imgH = Math.round(shotBitmap.height * scale);
    const boxW = imgW;
    const boxH = imgH + chromeTop;
    const boxX = Math.round((outW - boxW) / 2);
    const boxY = Math.round((outH - boxH) / 2);

    ctx.save();
    if (shadowDepth > 0) {
      ctx.shadowColor = "rgba(0, 0, 0, 0.28)";
      ctx.shadowBlur = shadowDepth * 1.6;
      ctx.shadowOffsetY = Math.round(shadowDepth * 0.55);
    }
    ctx.fillStyle = frame === "phone" || frame === "macbook" ? "#111111" : "#ffffff";
    const bezel = frame === "phone" ? 14 : frame === "macbook" ? 10 : frame === "matte" ? 16 : 0;
    ctx.fillRect(boxX - bezel, boxY - bezel, boxW + bezel * 2, boxH + bezel * 2);
    ctx.restore();

    if (frame === "browser") {
      ctx.fillStyle = "#171717";
      ctx.fillRect(boxX, boxY, boxW, chromeTop);
      ctx.fillStyle = "#d71921";
      ctx.fillRect(boxX + 14, boxY + 13, 10, 10);
      ctx.fillStyle = "#525252";
      ctx.fillRect(boxX + 30, boxY + 13, 10, 10);
      ctx.fillRect(boxX + 46, boxY + 13, 10, 10);
      ctx.fillStyle = "#a3a3a3";
      ctx.font = '13px "JetBrains Mono", monospace';
      ctx.textBaseline = "middle";
      ctx.fillText(browserUrl, boxX + 74, boxY + chromeTop / 2);
    } else if (frame === "macbook") {
      ctx.fillStyle = "#111111";
      ctx.fillRect(boxX, boxY, boxW, chromeTop);
      ctx.fillStyle = "#404040";
      ctx.fillRect(Math.round(outW / 2 - 4), boxY + 8, 8, 8);
      // Base lip below screen
      ctx.fillStyle = "#262626";
      ctx.fillRect(boxX - 42, boxY + boxH + bezel, boxW + 84, 14);
    }

    ctx.drawImage(shotBitmap, boxX, boxY + chromeTop, imgW, imgH);
    ctx.strokeStyle = "#000000";
    ctx.lineWidth = 1;
    ctx.strokeRect(boxX - bezel, boxY - bezel, boxW + bezel * 2, boxH + bezel * 2);
  }, [shotBitmap, frame, backdrop, aspect, paddingPx, shadowDepth, browserUrl]);

  const handleDownloadMockup = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !shotFile) return;
    const blob = await new Promise<Blob | null>((res) =>
      canvas.toBlob(res, "image/png")
    );
    if (!blob) return;
    const name = `${sanitizePdfStem(shotFile.name, "dittoh")}-mockup.png`;
    triggerBlobDownload(blob, name);
    setExportedShot(new File([blob], name, { type: "image/png" }));
  };

  const slicePanorama = async (
    file: File,
    count: number,
    ratio: "4:5" | "1:1"
  ) => {
    setIsSlicing(true);
    for (const s of slidesRef.current) URL.revokeObjectURL(s.url);
    setSlides([]);

    try {
      const bm = await createImageBitmap(file);
      const slideW = 1080;
      const slideH = ratio === "4:5" ? 1350 : 1080;
      const totalCanvasW = slideW * count;

      // Render panorama stretched/fitted cleanly across full carousel strip
      const strip = document.createElement("canvas");
      strip.width = totalCanvasW;
      strip.height = slideH;
      const sctx = strip.getContext("2d");
      if (!sctx) {
        bm.close();
        return;
      }
      sctx.fillStyle = "#000000";
      sctx.fillRect(0, 0, totalCanvasW, slideH);
      const coverScale = Math.max(totalCanvasW / bm.width, slideH / bm.height);
      const drawW = bm.width * coverScale;
      const drawH = bm.height * coverScale;
      sctx.drawImage(
        bm,
        (totalCanvasW - drawW) / 2,
        (slideH - drawH) / 2,
        drawW,
        drawH
      );
      bm.close();

      const stem = sanitizePdfStem(file.name, "dittoh-carousel");
      const outSlides: CarouselSlide[] = [];
      for (let i = 0; i < count; i++) {
        const tile = document.createElement("canvas");
        tile.width = slideW;
        tile.height = slideH;
        const tctx = tile.getContext("2d");
        if (!tctx) continue;
        tctx.drawImage(strip, i * slideW, 0, slideW, slideH, 0, 0, slideW, slideH);
        const blob = await new Promise<Blob>((resolve, reject) =>
          tile.toBlob(
            (b) => (b ? resolve(b) : reject(new Error("Slide export failed"))),
            "image/png"
          )
        );
        const bytes = new Uint8Array(await blob.arrayBuffer());
        outSlides.push({
          index: i + 1,
          blob,
          bytes,
          url: URL.createObjectURL(blob),
          fileName: `${stem}-slide-${String(i + 1).padStart(2, "0")}.png`,
        });
        tile.width = 0;
        tile.height = 0;
      }
      strip.width = 0;
      strip.height = 0;
      setSlides(outSlides);
    } finally {
      setIsSlicing(false);
    }
  };

  const handleDownloadSlidesZip = async () => {
    if (slides.length === 0 || !panoFile) return;
    const zip = await bundleFilesToZip(
      slides.map((s) => ({ name: s.fileName, data: s.blob }))
    );
    triggerBlobDownload(
      zip,
      `${sanitizePdfStem(panoFile.name, "dittoh")}-carousel.zip`
    );
  };

  const handleExportLinkedInPdf = async () => {
    if (slides.length === 0 || !panoFile) return;
    const pdfBytes = await createPdfFromImageBuffers(
      slides.map((s) => ({ bytes: s.bytes, mime: "image/png", name: s.fileName })),
      {
        pageSize: "fit",
        orientation: "auto",
        fit: "contain",
        marginMm: 0,
        addBleed3mm: false,
      }
    );
    triggerPdfBytesDownload(
      pdfBytes,
      `${sanitizePdfStem(panoFile.name, "dittoh")}-linkedin-carousel.pdf`
    );
  };

  const handoffTargets = ["image-compress", "pdf-from-image"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="design-mockup"
      sectionLabel="Design Studio"
      sectionHref="/tools"
      title="Device Mockup & Seamless Carousel Studio"
      description="Wrap screenshots in crisp browser, MacBook, phone, or Swiss editorial frames, or slice panoramic visuals into seamless Instagram and LinkedIn carousels."
    >
      <div className="space-y-6">
        <div className="grid max-w-md grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => setTab("mockup")}
            className={`dittoh-btn border py-2.5 font-mono text-xs ${
              tab === "mockup"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
            }`}
          >
            Screenshot Mockup
          </button>
          <button
            type="button"
            onClick={() => setTab("carousel")}
            className={`dittoh-btn border py-2.5 font-mono text-xs ${
              tab === "carousel"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
            }`}
          >
            Carousel Slicer
          </button>
        </div>

        {tab === "mockup" ? (
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5 lg:col-span-4">
              <div className="space-y-1.5">
                <span className="block font-mono text-xs">Frame style</span>
                <div className="grid grid-cols-2 gap-1.5">
                  {(
                    [
                      { id: "browser", label: "Browser" },
                      { id: "macbook", label: "Laptop" },
                      { id: "phone", label: "Phone" },
                      { id: "matte", label: "Swiss Matte" },
                    ] as Array<{ id: MockupFrame; label: string }>
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setFrame(f.id)}
                      className={`border py-1.5 font-mono text-xs ${
                        frame === f.id
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {frame === "browser" && (
                <div className="space-y-1">
                  <label htmlFor="mockup-url" className="block font-mono text-xs">
                    Address bar label
                  </label>
                  <input
                    id="mockup-url"
                    type="text"
                    value={browserUrl}
                    onChange={(e) => setBrowserUrl(e.target.value)}
                    className="w-full border border-[#d4d4d4] px-2.5 py-1.5 font-mono text-xs"
                  />
                </div>
              )}

              <div className="space-y-1.5">
                <span className="block font-mono text-xs">Backdrop</span>
                <div className="grid grid-cols-3 gap-1">
                  {(
                    [
                      { id: "grid", label: "Dot Grid" },
                      { id: "light", label: "Light" },
                      { id: "obsidian", label: "Obsidian" },
                      { id: "crimson", label: "Crimson" },
                      { id: "editorial", label: "Paper" },
                    ] as Array<{ id: MockupBackdrop; label: string }>
                  ).map((b) => (
                    <button
                      key={b.id}
                      type="button"
                      onClick={() => setBackdrop(b.id)}
                      className={`border py-1.5 font-mono text-[10px] ${
                        backdrop === b.id
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {b.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <span className="block font-mono text-xs">Aspect ratio</span>
                <div className="grid grid-cols-5 gap-1">
                  {(["auto", "16:9", "4:3", "1:1", "4:5"] as MockupAspect[]).map(
                    (r) => (
                      <button
                        key={r}
                        type="button"
                        onClick={() => setAspect(r)}
                        className={`border py-1.5 font-mono text-[10px] ${
                          aspect === r
                            ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                            : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                        }`}
                      >
                        {r}
                      </button>
                    )
                  )}
                </div>
              </div>

              <div className="space-y-2 font-mono text-xs">
                <div className="flex justify-between">
                  <label htmlFor="mock-pad">Padding</label>
                  <span>{paddingPx} px</span>
                </div>
                <input
                  id="mock-pad"
                  type="range"
                  min={20}
                  max={160}
                  step={4}
                  value={paddingPx}
                  onChange={(e) => setPaddingPx(Number(e.target.value))}
                  className="w-full accent-[#d71921]"
                />
                <div className="flex justify-between">
                  <label htmlFor="mock-shadow">Shadow depth</label>
                  <span>{shadowDepth} px</span>
                </div>
                <input
                  id="mock-shadow"
                  type="range"
                  min={0}
                  max={60}
                  step={4}
                  value={shadowDepth}
                  onChange={(e) => setShadowDepth(Number(e.target.value))}
                  className="w-full accent-[#d71921]"
                />
              </div>

              <button
                type="button"
                disabled={!shotBitmap}
                onClick={() => void handleDownloadMockup()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                Download Mockup PNG
              </button>
            </div>

            <div className="space-y-5 lg:col-span-8">
              <PdfDropzone
                accept="image/png,image/jpeg,image/webp"
                label={
                  shotFile
                    ? `Loaded: ${shotFile.name}`
                    : "Drop any UI screenshot or product photo"
                }
                hint="Rendered locally at full sharpness - ideal for portfolios, X, and LinkedIn"
                buttonLabel={shotFile ? "Replace Screenshot" : "Choose Screenshot"}
                onFiles={(files) => void loadScreenshot(files)}
              />

              {shotBitmap && (
                <div className="rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-3">
                  <canvas ref={canvasRef} className="w-full border border-[#d4d4d4]" />
                </div>
              )}

              {exportedShot && (
                <HandoffBar
                  files={[exportedShot]}
                  sourceToolId="design-mockup"
                  targets={handoffTargets}
                />
              )}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-4 font-mono text-xs">
              <div className="flex flex-wrap items-center gap-3">
                <label className="flex items-center gap-2">
                  <span>Slides:</span>
                  <input
                    type="number"
                    min={2}
                    max={8}
                    value={slideCount}
                    onChange={(e) => {
                      const next = Math.max(2, Math.min(8, Number(e.target.value) || 3));
                      setSlideCount(next);
                      if (panoFile) void slicePanorama(panoFile, next, slideRatio);
                    }}
                    className="w-16 border border-[#d4d4d4] px-2 py-1 text-center"
                  />
                </label>
                <div className="flex gap-1">
                  {(["4:5", "1:1"] as const).map((r) => (
                    <button
                      key={r}
                      type="button"
                      onClick={() => {
                        setSlideRatio(r);
                        if (panoFile) void slicePanorama(panoFile, slideCount, r);
                      }}
                      className={`border px-2.5 py-1 ${
                        slideRatio === r
                          ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                          : "border-[#d4d4d4] bg-[#ffffff] text-[#000000]"
                      }`}
                    >
                      {r}
                    </button>
                  ))}
                </div>
              </div>

              {slides.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => void handleDownloadSlidesZip()}
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-3 py-2 text-[#ffffff]"
                  >
                    Download ZIP ({slides.length} PNGs)
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleExportLinkedInPdf()}
                    className="dittoh-btn border border-[#000000] bg-[#ffffff] px-3 py-2 text-[#000000] hover:bg-[#f4f4f4]"
                  >
                    Export LinkedIn Carousel PDF
                  </button>
                </div>
              )}
            </div>

            <PdfDropzone
              accept="image/png,image/jpeg,image/webp"
              label={
                panoFile
                  ? `Slicing: ${panoFile.name} into ${slideCount} seamless slides`
                  : "Drop a wide panoramic image to slice into seamless swipeable slides"
              }
              hint="Exports 1080px crisp slides for Instagram ZIP or LinkedIn PDF"
              buttonLabel={panoFile ? "Replace Image" : "Choose Panorama"}
              onFiles={(files) => {
                const first = files[0];
                if (!first) return;
                setPanoFile(first);
                void slicePanorama(first, slideCount, slideRatio);
              }}
            />

            {isSlicing && (
              <p className="font-mono text-xs text-[#525252]">
                Slicing seamless slides locally...
              </p>
            )}

            {slides.length > 0 && (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                {slides.map((slide) => (
                  <div
                    key={slide.index}
                    className="space-y-2 border border-[#d4d4d4] bg-[#ffffff] p-2"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={slide.url}
                      alt={`Slide ${slide.index}`}
                      className="w-full border border-[#e5e5e5]"
                    />
                    <div className="flex items-center justify-between font-mono text-[10px]">
                      <span>Slide {slide.index}</span>
                      <button
                        type="button"
                        onClick={() => triggerBlobDownload(slide.blob, slide.fileName)}
                        className="underline"
                      >
                        Save
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
