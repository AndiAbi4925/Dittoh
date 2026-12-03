import type { Metadata } from "next";
import { PdfAnnotateStudio } from "@/components/pdf/PdfAnnotateStudio";

export const metadata: Metadata = {
  title: "PDF Page Numbers & Watermark",
  description:
    "Add formatted page numbers and customizable diagonal text watermarks to PDF documents locally.",
};

export default function PdfAnnotatePage() {
  return <PdfAnnotateStudio />;
}
