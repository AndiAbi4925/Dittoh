import type { Metadata } from "next";
import { ImagesToPdfStudio } from "@/components/pdf/ImagesToPdfStudio";

export const metadata: Metadata = {
  title: "Images to PDF",
  description:
    "Convert PNG, JPG, WebP, or AVIF photos into A4, Letter, or fit-to-image PDFs locally in your browser.",
};

export default function ImagesToPdfPage() {
  return <ImagesToPdfStudio />;
}
