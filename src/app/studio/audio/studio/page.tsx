import type { Metadata } from "next";
import { AudioStudio } from "@/components/audio/AudioStudio";

export const metadata: Metadata = {
  title: "Audio Extractor, Trimmer & LUFS Normalizer",
  description:
    "Extract audio from videos, convert MP3/WAV/M4A/OGG/FLAC, trim with fades, and normalize loudness (-14/-16/-23 LUFS) locally.",
};

export default function AudioStudioPage() {
  return <AudioStudio />;
}
