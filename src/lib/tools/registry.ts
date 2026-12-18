export type ToolCategoryId =
  | "pdf"
  | "ascii"
  | "image"
  | "video"
  | "audio"
  | "design";

export type ToolExecutionMode = "local-offline" | "network-assist";
export type ToolStatus = "live" | "coming-soon";

export interface ToolCategoryMeta {
  id: ToolCategoryId;
  label: string;
  shortLabel: string;
  description: string;
}

export interface ToolDefinition {
  id: string;
  title: string;
  shortTitle: string;
  description: string;
  href: string;
  category: ToolCategoryId;
  execution: ToolExecutionMode;
  status: ToolStatus;
  phase: 1 | 2 | 3 | 4;
  acceptedMimes: readonly string[];
  acceptedExtensions: readonly string[];
  keywords: readonly string[];
  featured?: boolean;
}

export const TOOL_CATEGORIES: readonly ToolCategoryMeta[] = [
  {
    id: "pdf",
    label: "PDF & Documents",
    shortLabel: "PDF",
    description:
      "Convert, merge, split, compress, sign, watermark, and protect PDFs locally.",
  },
  {
    id: "ascii",
    label: "ASCII & Retro FX",
    shortLabel: "ASCII",
    description:
      "Turn photos, clips, GIFs, and headlines into crisp ASCII, ANSI, and halftone art.",
  },
  {
    id: "image",
    label: "Image & AI Cutout",
    shortLabel: "Image",
    description:
      "Compress, convert, remove backgrounds, develop RAW, and clean EXIF metadata.",
  },
  {
    id: "video",
    label: "Video & Captions",
    shortLabel: "Video",
    description:
      "Auto-caption locally with Whisper, burn subtitles, compress, trim, and make GIFs.",
  },
  {
    id: "audio",
    label: "Audio & Podcast",
    shortLabel: "Audio",
    description:
      "Extract audio, normalize loudness (LUFS), trim, clean noise, and render waveforms.",
  },
  {
    id: "design",
    label: "Colour, Print & Assets",
    shortLabel: "Design",
    description:
      "Colour atlases, WCAG contrast, mockups, zine imposer, SVG tracer, and QR codes.",
  },
] as const;

export const TOOL_REGISTRY: readonly ToolDefinition[] = [
  // --- LIVE: PDF & DOCUMENTS SUITE (Phase 1) ---
  {
    id: "pdf-hub",
    title: "PDF Studio Hub",
    shortTitle: "PDF Hub",
    description: "All 8 local PDF tools in one workspace with instant file routing.",
    href: "/studio/pdf",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["pdf", "document", "ilovepdf", "suite", "hub", "all pdf"],
    featured: true,
  },
  {
    id: "pdf-from-image",
    title: "Images to PDF",
    shortTitle: "Images -> PDF",
    description: "Combine PNG, JPG, WebP, or AVIF photos into A4, Letter, or fit-to-image PDFs.",
    href: "/studio/pdf/from-image",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/avif"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif"],
    keywords: ["png to pdf", "jpg to pdf", "image to pdf", "photos to pdf", "bleed", "a4"],
    featured: true,
  },
  {
    id: "pdf-to-image",
    title: "PDF to Images",
    shortTitle: "PDF -> Images",
    description: "Render PDF pages into crisp PNG, JPG, or WebP files at 72 to 300 DPI or ZIP.",
    href: "/studio/pdf/to-image",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["pdf to png", "pdf to jpg", "pdf to webp", "render pdf", "export pages", "dpi"],
    featured: true,
  },
  {
    id: "pdf-organize",
    title: "PDF Organiser (Merge, Split & Rotate)",
    shortTitle: "Merge & Split",
    description: "Merge multiple PDFs, drag-reorder pages, rotate 90 deg, delete, or split ranges.",
    href: "/studio/pdf/organize",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["merge pdf", "combine pdf", "split pdf", "rotate pdf", "reorder pages", "delete pages"],
    featured: true,
  },
  {
    id: "pdf-compress",
    title: "PDF Compressor",
    shortTitle: "Compress PDF",
    description: "Shrink PDF file sizes locally with DPI presets, quality control, and live savings.",
    href: "/studio/pdf/compress",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["compress pdf", "shrink pdf", "reduce pdf size", "optimize pdf", "smaller pdf"],
    featured: true,
  },
  {
    id: "pdf-annotate",
    title: "PDF Page Numbers & Watermark",
    shortTitle: "Numbers & Stamp",
    description: "Stamp formatted page numbers (1/N, Roman, Alpha) and diagonal text watermarks.",
    href: "/studio/pdf/annotate",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["page numbers", "watermark pdf", "stamp pdf", "draft", "confidential", "footer"],
  },
  {
    id: "pdf-sign",
    title: "PDF Sign Studio",
    shortTitle: "Sign PDF",
    description: "Draw, type, or upload a signature and place it accurately on any PDF page.",
    href: "/studio/pdf/sign",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["sign pdf", "signature", "esign", "autograph", "fill and sign"],
    featured: true,
  },
  {
    id: "pdf-security",
    title: "PDF Protect & Unlock",
    shortTitle: "Lock & Unlock",
    description: "Encrypt PDFs with passwords and permission locks, or unlock with your password.",
    href: "/studio/pdf/security",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["protect pdf", "encrypt pdf", "password pdf", "lock pdf", "unlock pdf", "decrypt"],
  },
  {
    id: "pdf-ocr",
    title: "Local PDF OCR & Searchable Text",
    shortTitle: "PDF OCR",
    description: "Extract per-page text locally, search across PDFs, edit transcripts inline, and embed selectable Cmd+F text layers.",
    href: "/studio/pdf/ocr",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["application/pdf"],
    acceptedExtensions: [".pdf"],
    keywords: ["pdf ocr", "searchable pdf", "extract text", "scanned pdf", "ocr", "text layer", "transcript"],
    featured: true,
  },
  {
    id: "docs-to-markdown",
    title: "File to Markdown Studio (.md)",
    shortTitle: "File -> MD",
    description: "Convert PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, JSON, SRT, RTF, or EML into clean Markdown locally.",
    href: "/studio/docs/to-markdown",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: [
      "application/pdf",
      "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      "application/vnd.openxmlformats-officedocument.presentationml.presentation",
      "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "application/epub+zip",
      "text/html",
      "application/xhtml+xml",
      "text/csv",
      "text/tab-separated-values",
      "application/json",
      "text/vtt",
      "application/rtf",
      "text/rtf",
      "message/rfc822",
      "application/xml",
      "text/xml",
      "text/plain",
    ],
    acceptedExtensions: [
      ".pdf",
      ".docx",
      ".pptx",
      ".xlsx",
      ".epub",
      ".html",
      ".htm",
      ".xhtml",
      ".csv",
      ".tsv",
      ".json",
      ".srt",
      ".vtt",
      ".rtf",
      ".eml",
      ".xml",
      ".txt",
      ".log",
      ".yaml",
      ".yml",
    ],
    keywords: [
      "markdown",
      "md",
      "to md",
      "markitdown",
      "pdf to markdown",
      "docx to markdown",
      "word to md",
      "excel to md",
      "xlsx to markdown",
      "pptx to markdown",
      "html to markdown",
      "csv to markdown",
      "json to markdown",
      "epub to markdown",
      "obsidian",
      "notion",
      "llm",
    ],
    featured: true,
  },
  {
    id: "docs-latex",
    title: "LaTeX Formula Converter & Studio",
    shortTitle: "LaTeX Formula",
    description:
      "Convert LaTeX or plain math into crisp Vector SVGs, 4K PNGs, readable Unicode, spoken English, Word MathML, and runnable code locally.",
    href: "/studio/docs/latex",
    category: "pdf",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["text/plain", "application/x-tex", "text/markdown"],
    acceptedExtensions: [".tex", ".latex", ".md", ".txt"],
    keywords: [
      "latex",
      "formula",
      "equation",
      "math",
      "tex",
      "katex",
      "mathjax",
      "mathml",
      "unicode math",
      "asciimath",
      "readable formula",
      "word equation",
      "svg formula",
      "chemistry",
      "mhchem",
    ],
    featured: true,
  },

  // --- LIVE: ASCII & RETRO FX STUDIO (Existing Signature Tools) ---
  {
    id: "ascii-photo",
    title: "Photo to ASCII Studio",
    shortTitle: "Photo -> ASCII",
    description: "4-step photo converter with AI background cutout, camera RAW, dithering, and SVG/PNG/TXT.",
    href: "/convert/photo",
    category: "ascii",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: [
      "image/png",
      "image/jpeg",
      "image/webp",
      "image/heic",
      "image/avif",
    ],
    acceptedExtensions: [
      ".png",
      ".jpg",
      ".jpeg",
      ".webp",
      ".heic",
      ".dng",
      ".cr2",
      ".nef",
      ".arw",
    ],
    keywords: ["ascii", "photo to ascii", "text art", "dither", "braille", "cutout", "raw"],
    featured: true,
  },
  {
    id: "ascii-video",
    title: "Video & GIF to ASCII",
    shortTitle: "Video -> ASCII",
    description: "Convert MP4, MOV, WebM, or GIF clips into moving ASCII art with FFmpeg.wasm.",
    href: "/video",
    category: "ascii",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["video/mp4", "video/quicktime", "video/webm", "image/gif"],
    acceptedExtensions: [".mp4", ".mov", ".webm", ".gif"],
    keywords: ["video to ascii", "gif to ascii", "animated ascii", "mp4 ascii", "terminal video"],
    featured: true,
  },
  {
    id: "ascii-text",
    title: "ASCII Text Banner Studio",
    shortTitle: "Text Banner",
    description: "Generate bold ASCII headlines, ANSI headers, and animated text loops with 8 fonts.",
    href: "/text",
    category: "ascii",
    execution: "local-offline",
    status: "live",
    phase: 1,
    acceptedMimes: ["text/plain"],
    acceptedExtensions: [".txt", ".md"],
    keywords: ["text banner", "figlet", "ascii text", "readme header", "ansi", "banner"],
    featured: true,
  },

  // --- LIVE: IMAGE, VIDEO, CAPTIONS & AUDIO STUDIOS (Phase 2) ---
  {
    id: "image-bg-remove",
    title: "AI Background Remover",
    shortTitle: "BG Remover",
    description: "Standalone transparent PNG/WebP cutout powered by local U-2-Net ONNX and refine brush.",
    href: "/studio/image/background",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/heic"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".heic", ".dng", ".cr2", ".nef", ".arw"],
    keywords: ["remove background", "cutout", "transparent png", "u2net", "ai mask", "bg remover"],
    featured: true,
  },
  {
    id: "image-sticker",
    title: "Sticker & Stamp Cutter Lab",
    shortTitle: "Sticker Lab",
    description: "Cut die-cut vinyl borders, perforated postage stamps, holographic foil seals, and peel-lift PNGs locally.",
    href: "/studio/image/sticker",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/avif"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif"],
    keywords: ["sticker", "die cut", "postage stamp", "vinyl border", "holographic", "badge", "peel", "cutout"],
    featured: true,
  },
  {
    id: "image-vectorize",
    title: "Image-to-SVG Vectorizer & Tracer",
    shortTitle: "SVG Vectorizer",
    description: "Quantize logos, icons, and photos into crisp multi-layer Vector SVG paths locally with OP-1 detail dials.",
    href: "/studio/image/vectorize",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/avif"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif"],
    keywords: ["svg", "vectorize", "png to svg", "image to svg", "trace", "vectorizer", "logo vector", "paths"],
    featured: true,
  },
  {
    id: "image-compress",
    title: "Image Compressor & Format Converter",
    shortTitle: "Compress Image",
    description: "Optimize PNG, JPG, and WebP locally with live split-diff slider, target KB auto-fit, and ZIP batch.",
    href: "/studio/image/compress",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/avif"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".avif"],
    keywords: ["compress image", "webp", "squoosh", "shrink png", "convert image", "jpg", "target kb"],
    featured: true,
  },
  {
    id: "image-exif",
    title: "EXIF Inspector & Privacy Scrubber",
    shortTitle: "EXIF Scrubber",
    description: "Inspect hidden camera EXIF and GPS coordinates, then strip all metadata losslessly.",
    href: "/studio/image/exif",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["image/jpeg", "image/png", "image/webp"],
    acceptedExtensions: [".jpg", ".jpeg", ".png", ".webp"],
    keywords: ["exif", "gps", "metadata", "strip exif", "privacy", "remove gps", "photo info"],
  },
  {
    id: "video-captions",
    title: "Video Captions & Kinetic Burn-In",
    shortTitle: "Video Captions",
    description: "Auto-transcribe speech on upload with local Whisper AI, style kinetic captions, and burn into MP4.",
    href: "/studio/video/captions",
    category: "video",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["video/mp4", "video/quicktime", "video/webm"],
    acceptedExtensions: [".mp4", ".mov", ".webm"],
    keywords: ["captions", "subtitles", "srt", "vtt", "ass", "burn subtitles", "reels", "tiktok"],
    featured: true,
  },
  {
    id: "video-compress",
    title: "Video Compressor (Target MB)",
    shortTitle: "Compress Video",
    description: "Shrink clips locally to fit Discord (10 MB), WhatsApp (16 MB), Email (25 MB), or custom MB.",
    href: "/studio/video/compress",
    category: "video",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["video/mp4", "video/quicktime", "video/webm"],
    acceptedExtensions: [".mp4", ".mov", ".webm"],
    keywords: ["compress video", "discord 10mb", "whatsapp video", "shrink mp4", "reduce video size"],
    featured: true,
  },
  {
    id: "video-trim",
    title: "Video Trimmer, Reframer & GIF Maker",
    shortTitle: "Trim & GIF",
    description: "Cut clips losslessly, reframe to 9:16 Reels or 1:1 Square with blurred fill, or export crisp GIFs.",
    href: "/studio/video/trim",
    category: "video",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["video/mp4", "video/quicktime", "video/webm"],
    acceptedExtensions: [".mp4", ".mov", ".webm"],
    keywords: ["trim video", "cut video", "video to gif", "reframe 9:16", "mute video", "reels"],
  },
  {
    id: "audio-studio",
    title: "Audio Extractor, Trimmer & LUFS Studio",
    shortTitle: "Audio Studio",
    description: "Rip MP3/WAV/M4A/FLAC from videos, view waveform, trim with fades, and normalize to -14 LUFS.",
    href: "/studio/audio/studio",
    category: "audio",
    execution: "local-offline",
    status: "live",
    phase: 2,
    acceptedMimes: ["audio/mpeg", "audio/wav", "audio/flac", "audio/mp4", "audio/ogg", "video/mp4"],
    acceptedExtensions: [".mp3", ".wav", ".flac", ".m4a", ".ogg", ".mp4", ".mov"],
    keywords: ["audio", "mp3", "wav", "extract audio", "lufs", "podcast", "normalize", "waveform"],
    featured: true,
  },
  {
    id: "audio-audiogram",
    title: "Podcast Audiogram & Waveform Maker",
    shortTitle: "Audiogram Lab",
    description: "Turn voice notes and podcast clips into animated 9:16, 1:1, and 16:9 waveform WebM videos and 4K episode covers locally.",
    href: "/studio/audio/audiogram",
    category: "audio",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["audio/mpeg", "audio/wav", "audio/mp4", "audio/ogg", "audio/webm"],
    acceptedExtensions: [".mp3", ".wav", ".m4a", ".ogg", ".webm"],
    keywords: ["audiogram", "podcast", "waveform video", "audio visualizer", "reels podcast", "voice clip", "cover"],
    featured: true,
  },

  // --- LIVE: DESIGN, PRINT, HALFTONE & NETWORK-ASSIST FETCH (Phase 3) ---
  {
    id: "design-colour-atlas",
    title: "Colour Atlas, OKLCH & WCAG Matrix",
    shortTitle: "Colour Atlas",
    description: "Inspect HEX, RGB, HSL, OKLCH, and CMYK, generate Tailwind 50-950 ramps, harmonies, and WCAG contrast.",
    href: "/studio/design/colour",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 3,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["colour", "color", "hex", "oklch", "cmyk", "wcag", "contrast", "tailwind", "palette", "harmony"],
    featured: true,
  },
  {
    id: "design-mockup",
    title: "Device Mockup & Carousel Studio",
    shortTitle: "Mockups & Carousel",
    description: "Frame screenshots in Browser, Phone, and Editorial frames or slice seamless 2-6 slide carousels.",
    href: "/studio/design/mockup",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 3,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["mockup", "screenshot", "beautifier", "carousel", "instagram", "linkedin", "browser frame", "phone frame"],
    featured: true,
  },
  {
    id: "social-mockups",
    title: "Social Mockups, iOS Widgets & Post Cards",
    shortTitle: "Social Overlays",
    description: "Build transparent 4K iOS widgets, thread post cards, message bubbles, follow pills, ratings, and macOS toasts with spring-pop WebM export.",
    href: "/studio/social/mockups",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["ios widget", "social mockup", "thread card", "imessage bubble", "follow pill", "rating card", "location pill", "macos toast", "overlay"],
    featured: true,
  },
  {
    id: "social-chat",
    title: "Animated Chat Story Studio",
    shortTitle: "Chat Stories",
    description: "Script multi-turn iMessage, WhatsApp, Instagram DM, Discord, and X conversations with typing dots, reaction tags, and 9:16 WebM video export.",
    href: "/studio/social/chat",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["text/plain"],
    acceptedExtensions: [".txt"],
    keywords: ["chat story", "texting story", "fake chat", "imessage video", "whatsapp video", "discord thread", "typing indicator", "reels chat"],
    featured: true,
  },
  {
    id: "design-charts",
    title: "Motion Chart & Data Card Lab",
    shortTitle: "Motion Charts",
    description: "Turn CSV or JSON rows into animated 16:9, 1:1, and 9:16 trend bars, smooth areas, donut rings, progress gauges, and KPI cards with SVG, PNG, and WebM export.",
    href: "/studio/design/charts",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["text/csv", "application/json", "text/plain"],
    acceptedExtensions: [".csv", ".json", ".txt"],
    keywords: ["chart", "motion chart", "data card", "bar chart", "area chart", "donut chart", "kpi card", "infographic", "csv to chart"],
    featured: true,
  },
  {
    id: "design-isometric",
    title: "Isometric Diagram & Exploded Plate Lab",
    shortTitle: "Isometric Lab",
    description: "Build Anatomy-style 4-tone shaded isometric diagrams, exploded system stacks, and hardware plates with Vector SVG, 4K PNG, and WebM export.",
    href: "/studio/design/isometric",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 4,
    acceptedMimes: ["application/json"],
    acceptedExtensions: [".json"],
    keywords: ["isometric", "diagram", "exploded view", "architecture", "anatomy", "technical illustration", "svg", "hardware plate", "blueprint"],
    featured: true,
  },
  {
    id: "print-zine",
    title: "Print Zine & Saddle-Stitch Booklet Imposer",
    shortTitle: "Zine & Booklet",
    description: "Build 8-page single-sheet mini-zines or impose PDFs into 2-up duplex saddle-stitch print booklets.",
    href: "/studio/print/zine",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 3,
    acceptedMimes: ["application/pdf", "image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".pdf", ".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["zine", "booklet", "impose", "saddle stitch", "print", "fold", "duplex", "a4", "letter"],
  },
  {
    id: "design-assets",
    title: "QR Code & Favicon/PWA Bundle Studio",
    shortTitle: "QR & Favicons",
    description: "Design sharp Swiss-styled SVG/PNG QR codes and generate complete favicon and PWA icon ZIP packs.",
    href: "/studio/design/assets",
    category: "design",
    execution: "local-offline",
    status: "live",
    phase: 3,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp", "image/svg+xml"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp", ".svg"],
    keywords: ["qr", "qr code", "favicon", "pwa icons", "apple touch icon", "manifest", "svg"],
  },
  {
    id: "image-halftone",
    title: "Halftone, Dither & Risograph Print FX",
    shortTitle: "Halftone & Riso",
    description: "Transform photos with Dot Halftone, 2-Ink Risograph misregistration, Bayer 4x4, and 1-bit Atkinson dither.",
    href: "/studio/image/halftone",
    category: "image",
    execution: "local-offline",
    status: "live",
    phase: 3,
    acceptedMimes: ["image/png", "image/jpeg", "image/webp"],
    acceptedExtensions: [".png", ".jpg", ".jpeg", ".webp"],
    keywords: ["halftone", "risograph", "riso", "dither", "bayer", "atkinson", "print fx", "grain"],
    featured: true,
  },
  {
    id: "social-downloader",
    title: "Social Media Fetch (MP4 / MP3)",
    shortTitle: "Media Fetch",
    description: "Fetch public YouTube, X, and Instagram clips to MP4 or MP3 via an isolated stateless worker.",
    href: "/studio/media/fetch",
    category: "video",
    execution: "network-assist",
    status: "live",
    phase: 3,
    acceptedMimes: [],
    acceptedExtensions: [],
    keywords: ["youtube", "mp4", "mp3", "x video", "twitter", "instagram", "download", "fetch"],
  },
] as const;

export function getLiveTools(): ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => tool.status === "live");
}

export function getUpcomingTools(): ToolDefinition[] {
  return TOOL_REGISTRY.filter((tool) => tool.status === "coming-soon");
}

export function getToolById(id: string): ToolDefinition | undefined {
  return TOOL_REGISTRY.find((tool) => tool.id === id);
}

export function getPdfTools(): ToolDefinition[] {
  return TOOL_REGISTRY.filter(
    (tool) =>
      tool.category === "pdf" &&
      tool.href.startsWith("/studio/pdf/") &&
      tool.status === "live"
  );
}

export function searchTools(
  query: string,
  options: { includeUpcoming?: boolean; category?: ToolCategoryId | "all" } = {}
): ToolDefinition[] {
  const { includeUpcoming = true, category = "all" } = options;
  const normalized = query.trim().toLowerCase();

  return TOOL_REGISTRY.filter((tool) => {
    if (!includeUpcoming && tool.status !== "live") {
      return false;
    }
    if (category !== "all" && tool.category !== category) {
      return false;
    }
    if (!normalized) {
      return true;
    }
    const haystack = [
      tool.title,
      tool.shortTitle,
      tool.description,
      tool.category,
      ...tool.keywords,
      ...tool.acceptedExtensions,
    ]
      .join(" ")
      .toLowerCase();
    return normalized
      .split(/\s+/)
      .every((token) => haystack.includes(token));
  });
}

export function matchToolsForFile(file: { name: string; type?: string }): ToolDefinition[] {
  const mime = (file.type || "").toLowerCase();
  const extMatch = file.name.toLowerCase().match(/\.[a-z0-9]+$/);
  const ext = extMatch ? extMatch[0] : "";

  return getLiveTools().filter((tool) => {
    if (tool.id === "pdf-hub") {
      return false;
    }
    const mimeMatched = mime !== "" && tool.acceptedMimes.includes(mime);
    const extMatched = ext !== "" && tool.acceptedExtensions.includes(ext);
    return mimeMatched || extMatched;
  });
}
