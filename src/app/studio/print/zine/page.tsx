import type { Metadata } from "next";
import { ZineImposerStudio } from "@/components/print/ZineImposerStudio";

export const metadata: Metadata = {
  title: "Print Zine & Booklet Imposer",
  description:
    "Impose 8-page single-sheet mini-zines with folding cut marks or arrange any PDF into 2-up saddle-stitch duplex booklets locally.",
};

export default function ZineImposerPage() {
  return <ZineImposerStudio />;
}
