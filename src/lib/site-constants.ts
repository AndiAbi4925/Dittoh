export const DEFAULT_CONTACT_EMAIL = "contact@dittoh.app";

export interface NavItem {
  href: string;
  label: string;
  description?: string;
}

export const SITE_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Home" },
  { href: "/tools", label: "Tools" },
  { href: "/templates", label: "Templates" },
  { href: "/guide", label: "Guide" },
] as const;

export const SITE_MENU_ITEMS: readonly NavItem[] = [
  {
    href: "/templates",
    label: "Creator Templates (28)",
    description: "One-click starter recipes for widgets, stickers, chats, charts, and isometric plates",
  },
  {
    href: "/tools",
    label: "All Creative Tools",
    description: "Browse PDF, ASCII, and local offline studios",
  },
  {
    href: "/studio/design/isometric",
    label: "Isometric Diagram & Plate Lab",
    description: "Exploded technical illustrations, hardware plates, Vector SVG, and WebM loops",
  },
  {
    href: "/studio/image/sticker",
    label: "Sticker & Stamp Cutter Lab",
    description: "Die-cut vinyl borders, postage teeth, and holographic foil seals",
  },
  {
    href: "/studio/social/mockups",
    label: "Social Mockups & Chat Stories",
    description: "4K iOS widgets, thread cards, follow pills, and animated 9:16 chats",
  },
  {
    href: "/studio/design/charts",
    label: "Motion Charts & Data Cards",
    description: "Animated bars, area curves, donuts, and KPI cards with SVG/WebM",
  },
  {
    href: "/studio/pdf",
    label: "PDF & Document Studio",
    description: "Convert, merge, split, compress, sign, and lock PDFs",
  },
  {
    href: "/studio/docs/to-markdown",
    label: "File to Markdown (.md)",
    description: "Convert PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, and EPUB to .md",
  },
  {
    href: "/studio/video/captions",
    label: "Video Captions & Burn-In",
    description: "Auto-time scripts, style kinetic captions, and burn MP4s",
  },
  {
    href: "/studio/image/compress",
    label: "Image Compressor & BG Remover",
    description: "Optimize WebP/JPG/PNG, strip EXIF, or cut out backgrounds",
  },
  {
    href: "/studio/design/colour",
    label: "Colour Atlas & Mockup Studio",
    description: "OKLCH palettes, WCAG contrast, device frames, and carousels",
  },
  {
    href: "/studio/print/zine",
    label: "Zine, Halftone & QR Assets",
    description: "8-page mini-zines, booklets, Risograph FX, QR, and favicons",
  },
  {
    href: "/studio/media/fetch",
    label: "Social Media Fetch (MP4 / MP3)",
    description: "Fetch YouTube, X, or Instagram clips via stateless worker",
  },
  {
    href: "/convert/photo",
    label: "Photo to ASCII",
    description: "Turn a photo into text art step by step",
  },
  {
    href: "/video",
    label: "Video & GIF to ASCII",
    description: "Turn an MP4, MOV, or GIF into moving ASCII",
  },
  {
    href: "/text",
    label: "Text Banner Studio",
    description: "Create ASCII headers, ANSI banners, and title loops",
  },
  {
    href: "/guide",
    label: "Visual Guide",
    description: "Step-by-step demos and supported file types",
  },
] as const;
