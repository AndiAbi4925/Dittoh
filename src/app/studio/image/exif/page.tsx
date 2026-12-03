import type { Metadata } from "next";
import { ExifScrubberStudio } from "@/components/image/ExifScrubberStudio";

export const metadata: Metadata = {
  title: "EXIF Inspector & Privacy Scrubber",
  description:
    "Inspect camera EXIF and GPS coordinates inside photos and strip all metadata losslessly on your own device.",
};

export default function ExifScrubberPage() {
  return <ExifScrubberStudio />;
}
