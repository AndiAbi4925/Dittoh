import type { Metadata } from "next";
import { VideoTrimStudio } from "@/components/video/VideoTrimStudio";

export const metadata: Metadata = {
  title: "Video Trimmer, Reframer & GIF Maker",
  description:
    "Cut video clips losslessly, reframe into 9:16 Reels or 1:1 Square with blurred fill, or export crisp looping GIFs locally.",
};

export default function VideoTrimPage() {
  return <VideoTrimStudio />;
}
