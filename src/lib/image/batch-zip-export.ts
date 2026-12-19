import JSZip from "jszip";
import { isLikelyImageFile } from "@/lib/media/safe-bitmap";
import { sanitizePdfStem } from "@/lib/pdf/pdf-operations";

export interface NamedBinaryEntry {
  filename: string;
  data: Uint8Array | Blob;
}

export interface BatchZipProgress {
  completed: number;
  total: number;
  currentName: string;
}

export interface BatchZipResult {
  zipBlob: Blob;
  processedCount: number;
  skippedCount: number;
}

/**
 * Packs named binary artifacts (PNGs, SVGs, PDFs) into a single client-side ZIP archive.
 */
export async function packNamedEntriesToZip(
  entries: readonly NamedBinaryEntry[]
): Promise<Blob> {
  const zip = new JSZip();
  const seenNames = new Map<string, number>();

  for (const entry of entries) {
    const count = seenNames.get(entry.filename) ?? 0;
    seenNames.set(entry.filename, count + 1);
    const uniqueName =
      count === 0
        ? entry.filename
        : entry.filename.replace(/(\.[^.]+)$/, `-${count + 1}$1`);
    zip.file(uniqueName, entry.data);
  }

  return zip.generateAsync({ type: "blob" });
}

/**
 * Processes an array of local image files through a caller-provided render function
 * and packs all rendered PNG blobs into a single ZIP archive.
 */
export async function runBatchImageZip(
  files: readonly File[],
  suffix: string,
  renderItem: (file: File) => Promise<Blob | null>,
  onProgress?: (progress: BatchZipProgress) => void
): Promise<BatchZipResult> {
  const imageFiles = files.filter(isLikelyImageFile).slice(0, 30);
  const entries: NamedBinaryEntry[] = [];
  let skippedCount = 0;

  for (let i = 0; i < imageFiles.length; i += 1) {
    const file = imageFiles[i]!;
    onProgress?.({
      completed: i,
      total: imageFiles.length,
      currentName: file.name,
    });
    try {
      const blob = await renderItem(file);
      if (!blob) {
        skippedCount += 1;
        continue;
      }
      const stem = sanitizePdfStem(file.name, `item-${i + 1}`);
      entries.push({
        filename: `${stem}-${suffix}.png`,
        data: blob,
      });
    } catch {
      skippedCount += 1;
    }
  }

  onProgress?.({
    completed: imageFiles.length,
    total: imageFiles.length,
    currentName: "Packing ZIP archive...",
  });

  if (entries.length === 0) {
    throw new Error("No valid images could be processed in this batch.");
  }

  const zipBlob = await packNamedEntriesToZip(entries);
  return {
    zipBlob,
    processedCount: entries.length,
    skippedCount,
  };
}
