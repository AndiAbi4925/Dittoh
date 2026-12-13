import type { Metadata } from "next";
import { TemplatesGalleryClient } from "@/components/templates/TemplatesGalleryClient";

export const metadata: Metadata = {
  title: "Creator Templates Gallery",
  description:
    "Browse 24 one-click zero-upload visual starter recipes for iOS widgets, animated chat stories, die-cut stickers, postage stamps, motion charts, retro CamLab mockups, halftones, and QR codes.",
};

export default function TemplatesPage() {
  return <TemplatesGalleryClient />;
}
