import type { Metadata } from "next";
import { PdfOrganizeStudio } from "@/components/pdf/PdfOrganizeStudio";

export const metadata: Metadata = {
  title: "PDF Organiser - Merge, Split & Rotate",
  description:
    "Merge multiple PDFs, reorder pages visually, rotate 90 degrees, delete pages, or split by ranges locally.",
};

export default function PdfOrganizePage() {
  return <PdfOrganizeStudio />;
}
