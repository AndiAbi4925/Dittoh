import type { Metadata } from "next";
import { ImageCompressorStudio } from "@/components/image/ImageCompressorStudio";

export const metadata: Metadata = {
  title: "Smart Image Compressor & Converter",
  description:
    "Compress and convert PNG, JPG, and WebP images locally with live split-diff comparison, target KB auto-fit, and batch ZIP export.",
};

export default function ImageCompressorPage() {
  return <ImageCompressorStudio />;
}
