import type { Metadata } from "next";
import { ColourAtlasStudio } from "@/components/design/ColourAtlasStudio";

export const metadata: Metadata = {
  title: "Colour Atlas, OKLCH & WCAG Matrix",
  description:
    "Inspect HEX, RGB, HSL, OKLCH, CMYK, WCAG contrast matrix, Tailwind 50-950 scales, harmonies, and extract palettes from photos locally.",
};

export default function ColourAtlasPage() {
  return <ColourAtlasStudio />;
}
