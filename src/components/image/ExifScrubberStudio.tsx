"use client";

import { useEffect, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import {
  inspectImageMetadata,
  scrubImageMetadataLossless,
  type MetadataInspectionResult,
  type ScrubMetadataResult,
} from "@/lib/media/exif-scrubber";
import { decodeImageBitmapResilient } from "@/lib/media/safe-bitmap";
import { triggerBlobDownload } from "@/lib/pdf/browser-utils";
import { formatBytes, sanitizePdfStem } from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

export function ExifScrubberStudio() {
  const [file, setFile] = useState<File | null>(null);
  const [rawBytes, setRawBytes] = useState<Uint8Array | null>(null);
  const [inspection, setInspection] = useState<MetadataInspectionResult | null>(
    null
  );
  const [scrubResult, setScrubResult] = useState<ScrubMetadataResult | null>(
    null
  );
  const [cleanFile, setCleanFile] = useState<File | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadFile = async (files: File[]) => {
    const first = files[0];
    if (!first) return;
    setError(null);
    setScrubResult(null);
    setCleanFile(null);

    try {
      const bytes = new Uint8Array(await first.arrayBuffer());
      const report = inspectImageMetadata(bytes);
      setFile(first);
      setRawBytes(bytes);
      setInspection(report);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not inspect image metadata."
      );
    }
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("image-exif");
      if (active && staged.length > 0) {
        await loadFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleScrub = async () => {
    if (!file || !rawBytes) return;
    setError(null);

    const scrubbed = scrubImageMetadataLossless(rawBytes);
    let outBlob: Blob;
    let ext = scrubbed.format === "png" ? "png" : "jpg";
    let mime = scrubbed.format === "png" ? "image/png" : "image/jpeg";

    if (scrubbed.lossless) {
      const copy = new Uint8Array(scrubbed.bytes);
      outBlob = new Blob([copy], { type: mime });
    } else {
      // Fallback for WebP/AVIF: re-encode via Canvas which strips all EXIF/XMP cleanly
      let bitmap: ImageBitmap;
      try {
        bitmap = await decodeImageBitmapResilient(file, {
          maxDimension: 4096,
          fileName: file.name,
        });
      } catch (err) {
        setError(
          err instanceof Error ? err.message : `Could not decode ${file.name}.`
        );
        return;
      }
      const canvas = document.createElement("canvas");
      canvas.width = bitmap.width;
      canvas.height = bitmap.height;
      const ctx = canvas.getContext("2d");
      if (!ctx) {
        bitmap.close();
        setError("Canvas context unavailable.");
        return;
      }
      ctx.drawImage(bitmap, 0, 0);
      bitmap.close();
      mime = "image/png";
      ext = "png";
      const blob = await new Promise<Blob | null>((res) =>
        canvas.toBlob(res, mime)
      );
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) return;
      outBlob = blob;
    }

    const outName = `${sanitizePdfStem(file.name, "dittoh")}-clean.${ext}`;
    triggerBlobDownload(outBlob, outName);
    setScrubResult(scrubbed);
    setCleanFile(new File([outBlob], outName, { type: mime }));
  };

  const handoffTargets = ["image-compress", "pdf-from-image", "ascii-photo"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="image-exif"
      sectionLabel="Image Studio"
      sectionHref="/tools"
      title="EXIF Inspector & Privacy Scrubber"
      description="Inspect hidden camera make, timestamps, and GPS location inside photos, then strip all EXIF metadata losslessly without re-compressing pixels."
    >
      <div className="mx-auto max-w-3xl space-y-6">
        <PdfDropzone
          accept="image/jpeg,image/png,image/webp"
          label={
            file
              ? `Loaded: ${file.name} (${formatBytes(file.size)})`
              : "Drop a JPEG, PNG, or WebP photo to inspect and scrub EXIF"
          }
          hint="Lossless binary scrubbing for JPEG and PNG preserves 100% pixel quality"
          buttonLabel={file ? "Inspect Another Photo" : "Choose Photo"}
          onFiles={(files) => void loadFile(files)}
        />

        {error && (
          <p className="border border-[#d71921] bg-[#f4f4f4] p-3 font-mono text-xs text-[#d71921]">
            {error}
          </p>
        )}

        {inspection && file && (
          <div className="space-y-5 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e5e5e5] pb-4">
              <div className="space-y-0.5">
                <span className="font-mono text-xs uppercase text-[#525252]">
                  Metadata Audit ({inspection.format.toUpperCase()})
                </span>
                <p className="font-sans text-sm font-medium text-[#000000]">
                  {inspection.metadataSegmentsFound > 0
                    ? `${inspection.metadataSegmentsFound} metadata block(s) detected`
                    : "No EXIF, GPS, or text metadata blocks found"}
                </p>
              </div>
              <div className="flex items-center gap-2 font-mono text-[11px]">
                {inspection.hasGps && (
                  <span className="bg-[#d71921] px-2 py-1 text-[#ffffff]">
                    GPS FOUND
                  </span>
                )}
                {inspection.hasExif && (
                  <span className="bg-[#000000] px-2 py-1 text-[#ffffff]">
                    EXIF FOUND
                  </span>
                )}
              </div>
            </div>

            {inspection.tags.length > 0 ? (
              <div className="divide-y divide-[#e5e5e5] border border-[#e5e5e5]">
                {inspection.tags.map((tag, idx) => (
                  <div
                    key={`${tag.label}-${idx}`}
                    className="flex flex-wrap items-center justify-between gap-2 px-3 py-2 font-mono text-xs"
                  >
                    <span className="text-[#525252]">
                      [{tag.group}] {tag.label}
                    </span>
                    <span
                      className={
                        tag.sensitive
                          ? "font-medium text-[#d71921]"
                          : "text-[#000000]"
                      }
                    >
                      {tag.value}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <p className="rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-4 font-mono text-xs text-[#525252]">
                This file appears clean of EXIF/GPS segments. You can still run
                scrubbing to export a guaranteed metadata-free copy.
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleScrub()}
              className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
            >
              Strip All Metadata &amp; Download Clean Copy
            </button>

            {scrubResult && (
              <div className="rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-3.5 font-mono text-xs text-[#000000]">
                Removed {scrubResult.removedSegments} metadata segment(s)
                {scrubResult.lossless ? " losslessly" : ""}. Size:{" "}
                {formatBytes(scrubResult.originalBytes)} -&gt;{" "}
                {formatBytes(scrubResult.scrubbedBytes)}.
              </div>
            )}

            {cleanFile && (
              <HandoffBar
                files={[cleanFile]}
                sourceToolId="image-exif"
                targets={handoffTargets}
              />
            )}
          </div>
        )}
      </div>
    </StudioShell>
  );
}
