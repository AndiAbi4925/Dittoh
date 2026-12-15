export const DEFAULT_CONTACT_EMAIL = "contact@dittoh.app";

export interface NavItem {
  href: string;
  label: string;
  description?: string;
}

export const SITE_NAV_ITEMS: readonly NavItem[] = [
  { href: "/", label: "Dashboard" },
  { href: "/tools", label: "Tools" },
  { href: "/templates", label: "Templates" },
  { href: "/guide", label: "Guide" },
] as const;

export const SITE_MENU_ITEMS: readonly NavItem[] = [
  {
    href: "/templates",
    label: "Creator Templates (32)",
    description: "One-click starter recipes for widgets, stickers, chats, charts, vectors, and isometric plates",
  },
  {
    href: "/tools",
    label: "All Creative Tools",
    description: "Browse PDF, Markdown, video, image, design, and ASCII local studios",
  },
  {
    href: "/studio/pdf",
    label: "PDF & Document Studio",
    description: "Convert, merge, split, compress, sign, OCR, and lock PDFs locally",
  },
  {
    href: "/studio/docs/to-markdown",
    label: "File to Markdown (.md)",
    description: "Convert 13 document formats (PDF, DOCX, PPTX, XLSX, HTML, CSV, JSON, EPUB) to .md",
  },
  {
    href: "/studio/social/chat",
    label: "Animated Chat Stories & Mockups",
    description: "9:16 iMessage/WhatsApp reels, 4K iOS widgets, thread cards, and follow tags",
  },
  {
    href: "/studio/design/charts",
    label: "Motion Charts & Data Cards",
    description: "Animated bars, area curves, donuts, and KPI cards with SVG and WebM export",
  },
  {
    href: "/studio/video/captions",
    label: "Whisper Video Captions",
    description: "Transcribe speech locally, style kinetic captions, and burn MP4 or copy SRT",
  },
  {
    href: "/studio/image/sticker",
    label: "Sticker & Stamp Cutter Lab",
    description: "Die-cut vinyl borders, postage teeth, and holographic foil seals",
  },
  {
    href: "/studio/image/vectorize",
    label: "SVG Vectorizer Lab",
    description: "Trace logos, sketches, and icons into crisp multi-colour SVG paths",
  },
  {
    href: "/studio/audio/audiogram",
    label: "Podcast Audiogram Maker",
    description: "Animated waveform cards and quote loops exported at 60fps",
  },
  {
    href: "/studio/design/isometric",
    label: "Isometric Diagram & Plate Lab",
    description: "Exploded technical illustrations, hardware plates, Vector SVG, and WebM loops",
  },
  {
    href: "/studio/image/compress",
    label: "Image Compressor & BG Remover",
    description: "Optimize WebP/JPG/PNG, strip EXIF, or lift subjects with U-2-Net",
  },
  {
    href: "/studio/design/colour",
    label: "Colour Atlas & Mockup Studio",
    description: "OKLCH palettes, WCAG contrast, device frames, and carousels",
  },
  {
    href: "/studio/print/zine",
    label: "Zine, Halftone & QR Assets",
    description: "8-page mini-zines, booklets, Risograph FX, QR codes, and favicons",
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
    description: "Interactive architecture plates and supported file types",
  },
] as const;
