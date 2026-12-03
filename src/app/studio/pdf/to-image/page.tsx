import type { Metadata } from "next";
import { PdfToImagesStudio } from "@/components/pdf/PdfToImagesStudio";

export const metadata: Metadata = {
  title: "PDF to Images",
  description:
    "Render PDF pages into crisp PNG, JPG, or WebP images at 72 to 300 DPI or download all pages as a ZIP locally.",
};

export default function PdfToImagesPage() {
  return <PdfToImagesStudio />;
}
