import type { Metadata } from "next";
import { BackgroundRemoverStudio } from "@/components/image/BackgroundRemoverStudio";

export const metadata: Metadata = {
  title: "AI Background Remover",
  description:
    "Remove photo backgrounds locally in your browser with U-2-Net ONNX AI, refine edges with brush tools, and export transparent PNG or WebP.",
};

export default function BackgroundRemoverPage() {
  return <BackgroundRemoverStudio />;
}
