import type { Metadata } from "next";
import { MediaFetchStudio } from "@/components/media/MediaFetchStudio";

export const metadata: Metadata = {
  title: "Social Media Fetch (MP4 / MP3)",
  description:
    "Fetch public YouTube, X, and Instagram clips to MP4 or MP3 through a stateless, SSRF-hardened ephemeral media worker.",
};

export default function MediaFetchPage() {
  return <MediaFetchStudio />;
}
