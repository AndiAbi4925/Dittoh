import { PdfOcrStudio } from "@/components/pdf/PdfOcrStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Local PDF OCR & Searchable Text Layer",
  description:
    "Extract per-page text from PDFs, search inline, export Markdown, and embed selectable Cmd+F text layers completely locally with zero uploads.",
  path: "/studio/pdf/ocr",
});

export default function PdfOcrPage() {
  return <PdfOcrStudio />;
}
