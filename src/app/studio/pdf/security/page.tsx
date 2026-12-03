import type { Metadata } from "next";
import { PdfSecurityStudio } from "@/components/pdf/PdfSecurityStudio";

export const metadata: Metadata = {
  title: "PDF Protect & Unlock",
  description:
    "Encrypt PDFs with AES-256 password protection and permission controls, or unlock a PDF locally with your password.",
};

export default function PdfSecurityPage() {
  return <PdfSecurityStudio />;
}
