import type { Metadata } from "next";
import { PdfHubClient } from "@/components/pdf/PdfHubClient";

export const metadata: Metadata = {
  title: "PDF & Document Studio",
  description:
    "Convert images to PDF, render PDFs to PNG/JPG/WebP, merge, split, rotate, compress, watermark, sign, and encrypt PDFs 100% locally and offline.",
};

export default function PdfHubPage() {
  return <PdfHubClient />;
}
