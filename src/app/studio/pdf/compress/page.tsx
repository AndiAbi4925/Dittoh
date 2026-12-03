import type { Metadata } from "next";
import { PdfCompressStudio } from "@/components/pdf/PdfCompressStudio";

export const metadata: Metadata = {
  title: "PDF Compressor",
  description:
    "Compress PDF file sizes locally in your browser with selectable DPI presets or lossless object-stream optimization.",
};

export default function PdfCompressPage() {
  return <PdfCompressStudio />;
}
