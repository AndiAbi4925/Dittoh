import type { Metadata } from "next";
import { Suspense } from "react";
import { ChatStoryStudio } from "@/components/social/ChatStoryStudio";

export const metadata: Metadata = {
  title: "Animated Chat Story Studio",
  description:
    "Script and animate realistic iMessage, WhatsApp, Instagram DM, Discord, and X chat stories with typing indicators, reaction tags, and 9:16 WebM video export locally.",
};

export default function ChatStoryPage() {
  return (
    <Suspense fallback={null}>
      <ChatStoryStudio />
    </Suspense>
  );
}
