import type { Metadata } from "next";
import { VideoCompressStudio } from "@/components/video/VideoCompressStudio";

export const metadata: Metadata = {
  title: "Video Compressor - Target File Size",
  description:
    "Compress MP4, MOV, or WebM videos locally to fit Discord (10 MB), WhatsApp (16 MB), Email (25 MB), or any custom MB budget.",
};

export default function VideoCompressPage() {
  return <VideoCompressStudio />;
}
