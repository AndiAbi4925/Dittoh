export type PdfOcrMethod = "pdf-text-layer" | "browser-text-detector" | "manual-edit";

export interface PdfOcrPageResult {
  pageNumber: number;
  text: string;
  wordCount: number;
  method: PdfOcrMethod;
  previewDataUrl?: string;
}

export interface PdfOcrSummary {
  pageCount: number;
  totalWords: number;
  totalChars: number;
  searchablePages: number;
}

export function countWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function countSearchMatches(
  pages: readonly PdfOcrPageResult[],
  query: string
): number {
  const needle = query.trim().toLowerCase();
  if (!needle) return 0;
  let total = 0;
  for (const page of pages) {
    const hay = page.text.toLowerCase();
    let idx = 0;
    while ((idx = hay.indexOf(needle, idx)) !== -1) {
      total += 1;
      idx += needle.length;
    }
  }
  return total;
}

export function summarizeOcrPages(
  pages: readonly PdfOcrPageResult[]
): PdfOcrSummary {
  let totalWords = 0;
  let totalChars = 0;
  let searchablePages = 0;
  for (const page of pages) {
    const wc = countWords(page.text);
    totalWords += wc;
    totalChars += page.text.length;
    if (wc > 0) searchablePages += 1;
  }
  return {
    pageCount: pages.length,
    totalWords,
    totalChars,
    searchablePages,
  };
}

export function formatOcrMarkdown(
  documentName: string,
  pages: readonly PdfOcrPageResult[]
): string {
  const summary = summarizeOcrPages(pages);
  const lines: string[] = [
    `# ${documentName}`,
    "",
    `> Extracted locally by Dittoh PDF OCR (${summary.pageCount} pages, ${summary.totalWords} words, 0 KB uploaded)`,
    "",
  ];
  for (const page of pages) {
    lines.push(`## Page ${page.pageNumber}`);
    lines.push("");
    lines.push(page.text.trim() || "_No text recognized on this page._");
    lines.push("");
  }
  return lines.join("\n");
}
