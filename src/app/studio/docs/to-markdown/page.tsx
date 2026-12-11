import type { Metadata } from "next";
import { FileToMarkdownStudio } from "@/components/docs/FileToMarkdownStudio";

export const metadata: Metadata = {
  title: "File to Markdown Studio",
  description:
    "Convert PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, TSV, JSON, SRT, VTT, RTF, EML, XML, and TXT files into clean GitHub-Flavored Markdown 100% locally and offline.",
};

export default function FileToMarkdownPage() {
  return <FileToMarkdownStudio />;
}
