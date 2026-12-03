import type { Metadata } from "next";
import { PdfSignStudio } from "@/components/pdf/PdfSignStudio";

export const metadata: Metadata = {
  title: "PDF Sign Studio",
  description:
    "Draw, type, or upload a signature and place it accurately onto any PDF page locally in your browser.",
};

export default function PdfSignPage() {
  return <PdfSignStudio />;
}
