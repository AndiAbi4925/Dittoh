import { Suspense } from "react";
import { SocialMockupsStudio } from "@/components/social/SocialMockupsStudio";
import { buildRouteMetadata } from "@/lib/seo-meta";

export const metadata = buildRouteMetadata({
  title: "Social Mockups, iOS Widgets & Post Cards",
  description:
    "Create 4K transparent iOS widgets, thread post cards, iMessage and WhatsApp bubbles, follow pills, rating cards, location pills, and macOS notification toasts locally.",
  path: "/studio/social/mockups",
});

export default function SocialMockupsPage() {
  return (
    <Suspense fallback={null}>
      <SocialMockupsStudio />
    </Suspense>
  );
}
