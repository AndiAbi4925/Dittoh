import type { Metadata } from "next";
import { ToolsDirectoryClient } from "@/components/ToolsDirectoryClient";

export const metadata: Metadata = {
  title: "All Creative Tools",
  description:
    "Browse all local-first Dittoh creative tools: PDF suite, ASCII art studio, video, audio, and design utilities that run offline in your browser.",
};

export default function ToolsDirectoryPage() {
  return <ToolsDirectoryClient />;
}
