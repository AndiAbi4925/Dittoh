import type { Metadata } from "next";
import { VideoCaptionsStudio } from "@/components/video/VideoCaptionsStudio";

export const metadata: Metadata = {
  title: "Video Captions & Kinetic Burn-In Studio",
  description:
    "Create, auto-time, style, and hardcode kinetic captions into MP4 videos or export SRT, VTT, and ASS files locally in your browser.",
};

export default function VideoCaptionsPage() {
  return <VideoCaptionsStudio />;
}
