import type { Metadata } from "next";
import { Suspense } from "react";
import { SocialMockupsStudio } from "@/components/social/SocialMockupsStudio";

export const metadata: Metadata = {
  title: "Social Mockups, iOS Widgets & Post Cards",
  description:
    "Create 4K transparent iOS widgets, thread post cards, iMessage and WhatsApp bubbles, follow pills, rating cards, location pills, and macOS notification toasts locally.",
};

export default function SocialMockupsPage() {
  return (
    <Suspense fallback={null}>
      <SocialMockupsStudio />
    </Suspense>
  );
}
