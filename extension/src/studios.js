export const DEFAULT_DITTOH_ORIGIN = "https://dittoh.vercel.app";

export const DITTOH_CAPTURE_TARGETS = [
  {
    id: "design-mockup",
    label: "Device & Cam Mockups",
    shortLabel: "Mockup Frame",
    href: "/studio/design/mockup",
    channel: "#2d7a4f",
  },
  {
    id: "image-sticker",
    label: "Sticker & Stamp Cutter",
    shortLabel: "Sticker Cut",
    href: "/studio/image/sticker",
    channel: "#d65530",
  },
  {
    id: "image-bg-remove",
    label: "AI Background Remover",
    shortLabel: "AI Cutout",
    href: "/studio/image/background",
    channel: "#d65530",
  },
  {
    id: "image-vectorize",
    label: "Image -> SVG Vectorizer",
    shortLabel: "SVG Trace",
    href: "/studio/image/vectorize",
    channel: "#d65530",
  },
  {
    id: "image-halftone",
    label: "Halftone & Risograph",
    shortLabel: "Halftone FX",
    href: "/studio/image/halftone",
    channel: "#d65530",
  },
  {
    id: "ascii-photo",
    label: "Photo -> ASCII Studio",
    shortLabel: "ASCII Art",
    href: "/convert/photo",
    channel: "#d65530",
  },
];

export function resolveTargetById(id) {
  return (
    DITTOH_CAPTURE_TARGETS.find((t) => t.id === id) || DITTOH_CAPTURE_TARGETS[0]
  );
}
