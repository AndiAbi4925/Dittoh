import type { Metadata } from "next";
import { Suspense } from "react";
import { QrFaviconStudio } from "@/components/design/QrFaviconStudio";

export const metadata: Metadata = {
  title: "QR Code & Favicon Icon Bundle Studio",
  description:
    "Generate scannable SVG/PNG QR codes with WCAG contrast checks and complete multi-size Favicon & PWA icon bundles locally.",
};

export default function QrFaviconPage() {
  return (
    <Suspense fallback={null}>
      <QrFaviconStudio />
    </Suspense>
  );
}
