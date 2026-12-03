import type { Metadata } from "next";
import { VideoCaptionsStudio } from "@/components/video/VideoCaptionsStudio";

export const metadata: Metadata = {
  title: "Video Captions & Kinetic Burn-In Studio",
  description:
    "Auto-transcribe video speech into synced captions locally with Whisper AI, style kinetic typography, and burn into MP4 or export SRT, VTT, and ASS.",
};

export default function VideoCaptionsPage() {
  return <VideoCaptionsStudio />;
}
