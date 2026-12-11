import JSZip from "jszip";
import type { PdfExtractedPage } from "@/lib/pdf/pdf-renderer";
import { formatVttTimestamp, parseSubtitlesText } from "@/lib/video/subtitle-engine";

export type ConvertibleFormatId =
  | "pdf"
  | "docx"
  | "pptx"
  | "xlsx"
  | "epub"
  | "html"
  | "csv"
  | "tsv"
  | "json"
  | "subtitles"
  | "rtf"
  | "eml"
  | "xml"
  | "text";

export interface ConvertibleFormatMeta {
  id: ConvertibleFormatId;
  label: string;
  extensions: readonly string[];
  category: "Documents" | "Office & E-Books" | "Web & Data" | "Notes & Transcripts";
  summary: string;
}

export const CONVERTIBLE_FORMATS: readonly ConvertibleFormatMeta[] = [
  {
    id: "pdf",
    label: "PDF",
    extensions: [".pdf"],
    category: "Documents",
    summary: "Detects headings by font size, cleans wrapped lines, and keeps page structure.",
  },
  {
    id: "docx",
    label: "Word (DOCX)",
    extensions: [".docx"],
    category: "Office & E-Books",
    summary: "Preserves H1-H6 headings, bold/italic/strike, bullet lists, links, and tables.",
  },
  {
    id: "pptx",
    label: "PowerPoint (PPTX)",
    extensions: [".pptx"],
    category: "Office & E-Books",
    summary: "Exports ordered slides, titles, bullet decks, tables, and speaker notes.",
  },
  {
    id: "xlsx",
    label: "Excel (XLSX)",
    extensions: [".xlsx"],
    category: "Office & E-Books",
    summary: "Converts every worksheet into a named section with a GitHub-Flavored table.",
  },
  {
    id: "epub",
    label: "E-Book (EPUB)",
    extensions: [".epub"],
    category: "Office & E-Books",
    summary: "Reads chapter spine order and transforms XHTML chapters into clean Markdown.",
  },
  {
    id: "html",
    label: "HTML / Web Page",
    extensions: [".html", ".htm", ".xhtml"],
    category: "Web & Data",
    summary: "Strips scripts/styles and converts headings, links, code, lists, and tables.",
  },
  {
    id: "csv",
    label: "CSV / TSV",
    extensions: [".csv", ".tsv"],
    category: "Web & Data",
    summary: "Parses RFC-4180 quoted rows into clean Markdown pipe tables.",
  },
  {
    id: "json",
    label: "JSON",
    extensions: [".json"],
    category: "Web & Data",
    summary: "Turns object arrays into tables and nested objects into structured sections.",
  },
  {
    id: "subtitles",
    label: "Subtitles (SRT / VTT)",
    extensions: [".srt", ".vtt"],
    category: "Notes & Transcripts",
    summary: "Formats subtitle timelines as timestamped notes or clean merged paragraphs.",
  },
  {
    id: "rtf",
    label: "Rich Text (RTF)",
    extensions: [".rtf"],
    category: "Documents",
    summary: "Decodes RTF control sequences and Unicode escapes into readable Markdown.",
  },
  {
    id: "eml",
    label: "Email (EML)",
    extensions: [".eml"],
    category: "Notes & Transcripts",
    summary: "Extracts From/To/Subject/Date metadata plus HTML or plain-text email body.",
  },
  {
    id: "xml",
    label: "XML",
    extensions: [".xml"],
    category: "Web & Data",
    summary: "Extracts readable tag hierarchies or exports formatted XML blocks.",
  },
  {
    id: "text",
    label: "Plain Text / YAML / Logs",
    extensions: [".txt", ".log", ".yaml", ".yml", ".md"],
    category: "Notes & Transcripts",
    summary: "Normalizes line breaks and optionally wraps with YAML frontmatter.",
  },
] as const;

export const FILE_TO_MD_ACCEPT_STRING = CONVERTIBLE_FORMATS.flatMap(
  (f) => f.extensions
).join(",");

export interface ToMarkdownOptions {
  includeFrontmatter: boolean;
  includePageBreaks: boolean;
  includeSubtitleTimestamps: boolean;
  jsonMode: "structured" | "codeblock";
}

export interface MarkdownConversionResult {
  fileName: string;
  outputFileName: string;
  format: ConvertibleFormatId;
  markdown: string;
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
  warnings: string[];
}

export function detectConvertibleFormat(
  fileName: string,
  mimeType = ""
): ConvertibleFormatId | null {
  const lower = fileName.toLowerCase();
  const mime = mimeType.toLowerCase();

  if (lower.endsWith(".pdf") || mime === "application/pdf") return "pdf";
  if (
    lower.endsWith(".docx") ||
    mime === "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return "docx";
  }
  if (
    lower.endsWith(".pptx") ||
    mime === "application/vnd.openxmlformats-officedocument.presentationml.presentation"
  ) {
    return "pptx";
  }
  if (
    lower.endsWith(".xlsx") ||
    mime === "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
  ) {
    return "xlsx";
  }
  if (lower.endsWith(".epub") || mime === "application/epub+zip") return "epub";
  if (
    lower.endsWith(".html") ||
    lower.endsWith(".htm") ||
    lower.endsWith(".xhtml") ||
    mime === "text/html" ||
    mime === "application/xhtml+xml"
  ) {
    return "html";
  }
  if (lower.endsWith(".csv") || mime === "text/csv") return "csv";
  if (lower.endsWith(".tsv") || mime === "text/tab-separated-values") return "tsv";
  if (lower.endsWith(".json") || mime === "application/json") return "json";
  if (lower.endsWith(".srt") || lower.endsWith(".vtt") || mime === "text/vtt") {
    return "subtitles";
  }
  if (lower.endsWith(".rtf") || mime === "application/rtf" || mime === "text/rtf") {
    return "rtf";
  }
  if (lower.endsWith(".eml") || mime === "message/rfc822") return "eml";
  if (lower.endsWith(".xml") || mime === "application/xml" || mime === "text/xml") {
    return "xml";
  }
  if (
    lower.endsWith(".txt") ||
    lower.endsWith(".log") ||
    lower.endsWith(".yaml") ||
    lower.endsWith(".yml") ||
    lower.endsWith(".md") ||
    mime.startsWith("text/")
  ) {
    return "text";
  }
  return null;
}

export function sanitizeMarkdownFileName(sourceName: string): string {
  const stem = sourceName
    .replace(/\.[^.]+$/, "")
    .trim()
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return `${stem || "converted"}.md`;
}

export function computeMarkdownStats(markdown: string): {
  wordCount: number;
  charCount: number;
  estimatedTokens: number;
} {
  const trimmed = markdown.trim();
  const wordCount = trimmed ? trimmed.split(/\s+/).filter(Boolean).length : 0;
  const charCount = markdown.length;
  // Standard heuristic: ~4 chars per token for English/Markdown
  const estimatedTokens = Math.max(1, Math.ceil(charCount / 4));
  return { wordCount, charCount, estimatedTokens };
}

function escapeTableCell(cell: string): string {
  return cell
    .replace(/\r?\n/g, " ")
    .replace(/\|/g, "\\|")
    .replace(/\s+/g, " ")
    .trim();
}

export function buildMarkdownTable(rows: readonly (readonly string[])[]): string {
  const nonEmpty = rows.filter((r) => r.some((cell) => cell.trim() !== ""));
  if (nonEmpty.length === 0) return "";

  const colCount = Math.max(...nonEmpty.map((r) => r.length));
  if (colCount === 0) return "";

  const normalizeRow = (row: readonly string[]): string[] =>
    Array.from({ length: colCount }, (_, i) => escapeTableCell(row[i] ?? ""));

  const header = normalizeRow(nonEmpty[0] ?? []);
  const divider = Array.from({ length: colCount }, () => "---");
  const body = nonEmpty.slice(1).map(normalizeRow);

  const lines = [
    `| ${header.join(" | ")} |`,
    `| ${divider.join(" | ")} |`,
    ...body.map((r) => `| ${r.join(" | ")} |`),
  ];

  return lines.join("\n");
}

function decodeHtmlEntities(input: string): string {
  const named: Record<string, string> = {
    amp: "&",
    lt: "<",
    gt: ">",
    quot: '"',
    apos: "'",
    nbsp: " ",
    copy: "(c)",
    reg: "(R)",
    trade: "(TM)",
    hellip: "...",
    mdash: " - ",
    ndash: "-",
  };
  return input.replace(/&(#x?[0-9a-fA-F]+|[a-zA-Z]+);/g, (_full, entity: string) => {
    if (entity.startsWith("#x") || entity.startsWith("#X")) {
      const code = parseInt(entity.slice(2), 16);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    }
    if (entity.startsWith("#")) {
      const code = parseInt(entity.slice(1), 10);
      return Number.isFinite(code) ? String.fromCodePoint(code) : "";
    }
    return named[entity.toLowerCase()] ?? `&${entity};`;
  });
}

function cleanMarkdownOutput(md: string): string {
  return md
    .replace(/\r\n/g, "\n")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

/**
 * Pure RFC-4180 CSV/TSV parser supporting quoted fields, escaped quotes, and multiline values.
 */
export function parseDelimitedText(raw: string, delimiter = ","): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = "";
  let inQuotes = false;

  const text = raw.replace(/^\uFEFF/, "").replace(/\r\n/g, "\n");
  for (let i = 0; i < text.length; i++) {
    const ch = text.charAt(i);
    if (inQuotes) {
      if (ch === '"') {
        if (text.charAt(i + 1) === '"') {
          cell += '"';
          i += 1;
        } else {
          inQuotes = false;
        }
      } else {
        cell += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === delimiter) {
      row.push(cell);
      cell = "";
    } else if (ch === "\n") {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = "";
    } else {
      cell += ch;
    }
  }

  if (cell.length > 0 || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }

  return rows;
}

export function convertDelimitedToMarkdown(
  raw: string,
  delimiter = ","
): string {
  const rows = parseDelimitedText(raw, delimiter);
  return buildMarkdownTable(rows);
}

/**
 * Converts HTML into clean GitHub-Flavored Markdown.
 * Works identically in browser DOM and Node/Vitest environments.
 */
export function convertHtmlToMarkdown(rawHtml: string): string {
  let html = rawHtml
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<(script|style|noscript|svg|head|iframe)[^>]*>[\s\S]*?<\/\1>/gi, "");

  // Extract and preserve <pre><code> blocks first using placeholders
  const codeBlocks: string[] = [];
  html = html.replace(
    /<pre[^>]*>\s*(?:<code[^>]*?(?:class=["'][^"']*language-([a-zA-Z0-9_-]+)[^"']*["'][^>]*)?>)?([\s\S]*?)(?:<\/code>)?\s*<\/pre>/gi,
    (_m, lang: string | undefined, inner: string) => {
      const code = decodeHtmlEntities(inner.replace(/<[^>]+>/g, "")).replace(/^\n+|\n+$/g, "");
      const token = `__DITTOH_CODE_BLOCK_${codeBlocks.length}__`;
      codeBlocks.push(`\n\n\`\`\`${lang ?? ""}\n${code}\n\`\`\`\n\n`);
      return token;
    }
  );

  // Convert HTML tables into GFM pipe tables
  const tables: string[] = [];
  html = html.replace(/<table[^>]*>([\s\S]*?)<\/table>/gi, (_m, tableInner: string) => {
    const rows: string[][] = [];
    const trRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/gi;
    let trMatch: RegExpExecArray | null;
    while ((trMatch = trRegex.exec(tableInner)) !== null) {
      const rowHtml = trMatch[1] ?? "";
      const cells: string[] = [];
      const cellRegex = /<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/gi;
      let cellMatch: RegExpExecArray | null;
      while ((cellMatch = cellRegex.exec(rowHtml)) !== null) {
        const cellMd = convertInlineHtml(cellMatch[1] ?? "");
        cells.push(cellMd);
      }
      if (cells.length > 0) rows.push(cells);
    }
    const mdTable = buildMarkdownTable(rows);
    const token = `__DITTOH_TABLE_${tables.length}__`;
    tables.push(mdTable ? `\n\n${mdTable}\n\n` : "\n\n");
    return token;
  });

  // Headings h1..h6
  html = html.replace(
    /<h([1-6])[^>]*>([\s\S]*?)<\/h\1>/gi,
    (_m, level: string, inner: string) => {
      const hashes = "#".repeat(Number(level));
      const text = convertInlineHtml(inner).trim();
      return text ? `\n\n${hashes} ${text}\n\n` : "\n\n";
    }
  );

  // Blockquotes
  html = html.replace(
    /<blockquote[^>]*>([\s\S]*?)<\/blockquote>/gi,
    (_m, inner: string) => {
      const text = convertHtmlToMarkdown(inner);
      if (!text) return "\n\n";
      const quoted = text
        .split("\n")
        .map((line) => (line.trim() ? `> ${line}` : ">"))
        .join("\n");
      return `\n\n${quoted}\n\n`;
    }
  );

  // Ordered lists
  html = html.replace(/<ol[^>]*>([\s\S]*?)<\/ol>/gi, (_m, inner: string) => {
    let idx = 0;
    const items: string[] = [];
    const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
    let match: RegExpExecArray | null;
    while ((match = liRegex.exec(inner)) !== null) {
      idx += 1;
      const text = convertInlineHtml(match[1] ?? "").trim();
      if (text) items.push(`${idx}. ${text}`);
    }
    return items.length > 0 ? `\n\n${items.join("\n")}\n\n` : "\n\n";
  });

  // Unordered lists
  html = html.replace(/<ul[^>]*>([\s\S]*?)<\/ul>/gi, (_m, inner: string) => {
    const items: string[] = [];
    const liRegex = /<li[^>]*>([\s\S]*?)<\/li>/gi;
    let match: RegExpExecArray | null;
    while ((match = liRegex.exec(inner)) !== null) {
      const text = convertInlineHtml(match[1] ?? "").trim();
      if (text) items.push(`- ${text}`);
    }
    return items.length > 0 ? `\n\n${items.join("\n")}\n\n` : "\n\n";
  });

  // Horizontal rules, paragraphs, line breaks, and block wrappers
  html = html
    .replace(/<hr\s*\/?>/gi, "\n\n---\n\n")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(?:p|div|section|article|header|footer|main|aside|li)>/gi, "\n\n")
    .replace(/<(?:p|div|section|article|header|footer|main|aside)[^>]*>/gi, "\n");

  let result = convertInlineHtml(html);

  // Restore placeholders
  codeBlocks.forEach((block, i) => {
    result = result.replace(`__DITTOH_CODE_BLOCK_${i}__`, block);
  });
  tables.forEach((table, i) => {
    result = result.replace(`__DITTOH_TABLE_${i}__`, table);
  });

  return cleanMarkdownOutput(result);
}

function convertInlineHtml(fragment: string): string {
  return decodeHtmlEntities(
    fragment
      // Images
      .replace(/<img[^>]*>/gi, (tag) => {
        const src = tag.match(/src=["']([^"']+)["']/i)?.[1] ?? "";
        const alt = tag.match(/alt=["']([^"']*)["']/i)?.[1] ?? "";
        return src ? `![${alt}](${src})` : alt;
      })
      // Anchors
      .replace(/<a[^>]*href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi, (_m, href: string, inner: string) => {
        const label = inner.replace(/<[^>]+>/g, "").trim();
        if (!label) return href;
        return `[${label}](${href})`;
      })
      // Inline code
      .replace(/<code[^>]*>([\s\S]*?)<\/code>/gi, (_m, inner: string) => {
        const text = inner.replace(/<[^>]+>/g, "").trim();
        return text ? `\`${text}\`` : "";
      })
      // Bold
      .replace(/<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>/gi, (_m, inner: string) => {
        const text = inner.replace(/<[^>]+>/g, "").trim();
        return text ? `**${text}**` : "";
      })
      // Italic
      .replace(/<(?:em|i)[^>]*>([\s\S]*?)<\/(?:em|i)>/gi, (_m, inner: string) => {
        const text = inner.replace(/<[^>]+>/g, "").trim();
        return text ? `*${text}*` : "";
      })
      // Strikethrough
      .replace(/<(?:del|s|strike)[^>]*>([\s\S]*?)<\/(?:del|s|strike)>/gi, (_m, inner: string) => {
        const text = inner.replace(/<[^>]+>/g, "").trim();
        return text ? `~~${text}~~` : "";
      })
      // Strip remaining HTML tags
      .replace(/<[^>]+>/g, "")
  );
}

/**
 * Converts JSON into either structured Markdown tables/sections or a fenced JSON block.
 */
export function convertJsonToMarkdown(
  rawJson: string,
  mode: "structured" | "codeblock" = "structured"
): string {
  const parsed: unknown = JSON.parse(rawJson);
  if (mode === "codeblock") {
    return `\`\`\`json\n${JSON.stringify(parsed, null, 2)}\n\`\`\``;
  }

  const isPlainRecord = (v: unknown): v is Record<string, unknown> =>
    typeof v === "object" && v !== null && !Array.isArray(v);

  const isPrimitive = (v: unknown): boolean =>
    v === null ||
    typeof v === "string" ||
    typeof v === "number" ||
    typeof v === "boolean";

  const formatScalar = (v: unknown): string => {
    if (v === null || v === undefined) return "";
    if (typeof v === "object") return `\`${JSON.stringify(v)}\``;
    return String(v);
  };

  const renderArrayOfObjectsTable = (arr: Record<string, unknown>[]): string => {
    const keys: string[] = [];
    for (const obj of arr) {
      for (const k of Object.keys(obj)) {
        if (!keys.includes(k)) keys.push(k);
      }
    }
    const rows: string[][] = [
      keys,
      ...arr.map((obj) => keys.map((k) => formatScalar(obj[k]))),
    ];
    return buildMarkdownTable(rows);
  };

  const renderNode = (val: unknown, depth: number): string => {
    if (isPrimitive(val)) return formatScalar(val);

    if (Array.isArray(val)) {
      if (val.length === 0) return "_(empty list)_";
      if (val.every(isPlainRecord)) {
        return renderArrayOfObjectsTable(val);
      }
      return val
        .map((item) => `- ${isPrimitive(item) ? formatScalar(item) : `\`${JSON.stringify(item)}\``}`)
        .join("\n");
    }

    if (isPlainRecord(val)) {
      const entries = Object.entries(val);
      if (entries.length === 0) return "_(empty object)_";

      const lines: string[] = [];
      const headingPrefix = "#".repeat(Math.min(6, depth));

      for (const [key, child] of entries) {
        if (isPrimitive(child)) {
          lines.push(`- **${key}**: ${formatScalar(child)}`);
        } else {
          lines.push(`\n${headingPrefix} ${key}\n\n${renderNode(child, depth + 1)}`);
        }
      }
      return lines.join("\n");
    }

    return String(val);
  };

  return cleanMarkdownOutput(renderNode(parsed, 2));
}

/**
 * Converts extracted PDF pages (text lines with font sizes) into clean Markdown
 * with automatic H1/H2 heading promotion based on median body text height.
 */
export function convertPdfPagesToMarkdown(
  pages: readonly PdfExtractedPage[],
  options: { includePageBreaks?: boolean } = {}
): string {
  const allSizes = pages
    .flatMap((p) => p.lines.map((l) => l.fontSize))
    .filter((s) => s > 0)
    .sort((a, b) => a - b);

  // Estimate body font size via mode (most common size, preferring smaller on ties)
  const sizeFreq = new Map<number, number>();
  for (const s of allSizes) {
    const bucket = Math.round(s);
    sizeFreq.set(bucket, (sizeFreq.get(bucket) ?? 0) + 1);
  }
  let bodySize = allSizes[Math.floor(allSizes.length / 2)] ?? 12;
  let bestCount = 0;
  for (const [size, count] of sizeFreq.entries()) {
    if (count > bestCount || (count === bestCount && size < bodySize)) {
      bestCount = count;
      bodySize = size;
    }
  }

  const pageBlocks: string[] = [];

  for (const page of pages) {
    const outLines: string[] = [];
    if (options.includePageBreaks && pages.length > 1) {
      outLines.push(`## Page ${page.pageNumber}\n`);
    }

    let paragraphBuf: string[] = [];
    const flushPara = () => {
      if (paragraphBuf.length > 0) {
        outLines.push(paragraphBuf.join(" "));
        paragraphBuf = [];
      }
    };

    for (let i = 0; i < page.lines.length; i++) {
      const line = page.lines[i];
      if (!line) continue;
      const text = line.text.trim();
      if (!text) continue;

      const prevLine = i > 0 ? page.lines[i - 1] : undefined;
      const gapY = prevLine ? Math.abs(prevLine.y - line.y) : 0;
      const isParagraphGap = prevLine ? gapY > Math.max(line.fontSize * 1.65, 18) : false;

      if (line.fontSize >= bodySize * 1.45 && text.length <= 140) {
        flushPara();
        outLines.push(`# ${text}`);
        continue;
      }
      if (line.fontSize >= bodySize * 1.18 && text.length <= 140) {
        flushPara();
        outLines.push(`## ${text}`);
        continue;
      }

      const bulletMatch = text.match(
        /^(?:[\u2022\u25E6\u25AA\u25AB\u25CF\u25CB]|[-*])\s+(.+)$/
      );
      if (bulletMatch?.[1]) {
        flushPara();
        outLines.push(`- ${bulletMatch[1].trim()}`);
        continue;
      }

      if (isParagraphGap) {
        flushPara();
      }
      paragraphBuf.push(text);
    }
    flushPara();

    const joined = outLines.join("\n\n").trim();
    if (joined) {
      pageBlocks.push(joined);
    }
  }

  return cleanMarkdownOutput(
    pageBlocks.join(options.includePageBreaks ? "\n\n---\n\n" : "\n\n")
  );
}

/**
 * Pure XML text & tag helpers for OOXML (.docx, .pptx, .xlsx) and EPUB
 * so conversions run cleanly in both browser and Node without DOM dependencies.
 */
function decodeXmlText(xml: string): string {
  return decodeHtmlEntities(xml);
}

function extractXmlTagBlocks(xml: string, tagName: string): string[] {
  const escaped = tagName.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const regex = new RegExp(`<${escaped}(?:\\s[^>]*)?>([\\s\\S]*?)<\\/${escaped}>`, "g");
  const matches: string[] = [];
  let m: RegExpExecArray | null;
  while ((m = regex.exec(xml)) !== null) {
    matches.push(m[1] ?? "");
  }
  return matches;
}

function extractDocxParagraphMarkdown(
  paraXml: string,
  rels: Map<string, string>
): string {
  const styleVal =
    paraXml.match(/<w:pStyle\b[^>]*w:val=["']([^"']+)["']/i)?.[1] ?? "";
  const isListItem = /<w:numPr\b/.test(paraXml);

  // Replace hyperlinks first, then normal runs
  const renderRuns = (chunk: string): string => {
    const runs = extractXmlTagBlocks(chunk, "w:r");
    return runs
      .map((runXml) => {
        const textParts = extractXmlTagBlocks(runXml, "w:t").map(decodeXmlText);
        const hasTab = /<w:tab\b/.test(runXml);
        const hasBr = /<w:br\b/.test(runXml);
        let text = textParts.join("");
        if (hasTab) text = `${text} `;
        if (hasBr) text = `${text}\n`;
        if (!text.trim()) return text;

        const rPr = extractXmlTagBlocks(runXml, "w:rPr")[0] ?? "";
        const isBold =
          /<w:b(?:\s*\/>|\s+w:val=["'](?:1|true)["'])/i.test(rPr) &&
          !/<w:b\s+w:val=["'](?:0|false)["']/i.test(rPr);
        const isItalic =
          /<w:i(?:\s*\/>|\s+w:val=["'](?:1|true)["'])/i.test(rPr) &&
          !/<w:i\s+w:val=["'](?:0|false)["']/i.test(rPr);
        const isStrike = /<w:strike(?:\s*\/>|\s+w:val=["'](?:1|true)["'])/i.test(rPr);
        const isCode = /Consolas|Courier|Menlo|Monaco|JetBrains Mono/i.test(rPr);

        const leading = text.match(/^\s*/)?.[0] ?? "";
        const trailing = text.match(/\s*$/)?.[0] ?? "";
        let core = text.trim();
        if (isCode) core = `\`${core}\``;
        else {
          if (isStrike) core = `~~${core}~~`;
          if (isBold && isItalic) core = `***${core}***`;
          else if (isBold) core = `**${core}**`;
          else if (isItalic) core = `*${core}*`;
        }
        return `${leading}${core}${trailing}`;
      })
      .join("");
  };

  // Walk hyperlinks + runs in document order
  const tokenRegex =
    /<w:hyperlink\b[^>]*r:id=["']([^"']+)["'][^>]*>([\s\S]*?)<\/w:hyperlink>|<w:r(?:\s[^>]*)?>([\s\S]*?)<\/w:r>/g;
  const parts: string[] = [];
  let match: RegExpExecArray | null;
  while ((match = tokenRegex.exec(paraXml)) !== null) {
    if (match[1] !== undefined && match[2] !== undefined) {
      const href = rels.get(match[1]) ?? "";
      const label = renderRuns(match[2]).trim();
      parts.push(href && label ? `[${label}](${href})` : label);
    } else if (match[3] !== undefined) {
      parts.push(renderRuns(`<w:r>${match[3]}</w:r>`));
    }
  }

  const text = parts.join("").replace(/[ \t]+/g, " ").trim();
  if (!text) return "";

  const headingMatch = styleVal.match(/^(?:Heading|Heading\s*)([1-6])$/i);
  if (headingMatch?.[1]) {
    return `${"#".repeat(Number(headingMatch[1]))} ${text}`;
  }
  if (/^Title$/i.test(styleVal)) return `# ${text}`;
  if (/^Subtitle$/i.test(styleVal)) return `## ${text}`;
  if (/Quote/i.test(styleVal)) return `> ${text}`;
  if (isListItem) return `- ${text}`;

  return text;
}

export async function convertDocxBytesToMarkdown(
  bytes: Uint8Array
): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  const docFile = zip.file("word/document.xml");
  if (!docFile) {
    throw new Error("Invalid DOCX file: missing word/document.xml.");
  }
  const docXml = await docFile.async("string");

  // Load relationship map for hyperlinks
  const rels = new Map<string, string>();
  const relsFile = zip.file("word/_rels/document.xml.rels");
  if (relsFile) {
    const relsXml = await relsFile.async("string");
    const relRegex = /<Relationship\b[^>]*>/gi;
    let rm: RegExpExecArray | null;
    while ((rm = relRegex.exec(relsXml)) !== null) {
      const tag = rm[0];
      const id = tag.match(/\bId=["']([^"']+)["']/)?.[1];
      const target = tag.match(/\bTarget=["']([^"']+)["']/)?.[1];
      if (id && target) rels.set(id, decodeXmlText(target));
    }
  }

  const bodyXml = extractXmlTagBlocks(docXml, "w:body")[0] ?? docXml;

  // Preserve top-level order of paragraphs and tables
  const blockRegex = /<w:tbl(?:\s[^>]*)?>([\s\S]*?)<\/w:tbl>|<w:p(?:\s[^>]*)?>([\s\S]*?)<\/w:p>/g;
  const blocks: string[] = [];
  let match: RegExpExecArray | null;

  while ((match = blockRegex.exec(bodyXml)) !== null) {
    if (match[1] !== undefined) {
      const trList = extractXmlTagBlocks(match[1], "w:tr");
      const rows = trList.map((trXml) =>
        extractXmlTagBlocks(trXml, "w:tc").map((tcXml) =>
          extractXmlTagBlocks(tcXml, "w:p")
            .map((pXml) => extractDocxParagraphMarkdown(pXml, rels))
            .filter(Boolean)
            .join(" ")
        )
      );
      const tableMd = buildMarkdownTable(rows);
      if (tableMd) blocks.push(tableMd);
    } else if (match[2] !== undefined) {
      const pMd = extractDocxParagraphMarkdown(match[2], rels);
      if (pMd) blocks.push(pMd);
    }
  }

  return cleanMarkdownOutput(blocks.join("\n\n"));
}

export async function convertPptxBytesToMarkdown(
  bytes: Uint8Array
): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  const slideEntries = Object.keys(zip.files)
    .map((name) => {
      const m = name.match(/^ppt\/slides\/slide(\d+)\.xml$/i);
      return m?.[1] ? { name, num: Number(m[1]) } : null;
    })
    .filter((item): item is { name: string; num: number } => item !== null)
    .sort((a, b) => a.num - b.num);

  if (slideEntries.length === 0) {
    throw new Error("Invalid PPTX file: no slides found in ppt/slides/.");
  }

  const slideBlocks: string[] = [];

  for (const slide of slideEntries) {
    const xml = await zip.file(slide.name)!.async("string");
    const shapes = extractXmlTagBlocks(xml, "p:sp");
    let title = "";
    const bullets: string[] = [];

    for (const sp of shapes) {
      const isTitle = /<p:ph\b[^>]*type=["'](?:title|ctrTitle)["']/i.test(sp);
      const paragraphs = extractXmlTagBlocks(sp, "a:p")
        .map((pXml) =>
          extractXmlTagBlocks(pXml, "a:t").map(decodeXmlText).join("").trim()
        )
        .filter(Boolean);

      if (paragraphs.length === 0) continue;
      if (isTitle && !title) {
        title = paragraphs.join(" ");
      } else {
        for (const line of paragraphs) {
          bullets.push(`- ${line}`);
        }
      }
    }

    // Extract slide tables (<a:tbl>)
    const tableMds: string[] = [];
    for (const tblXml of extractXmlTagBlocks(xml, "a:tbl")) {
      const rows = extractXmlTagBlocks(tblXml, "a:tr").map((trXml) =>
        extractXmlTagBlocks(trXml, "a:tc").map((tcXml) =>
          extractXmlTagBlocks(tcXml, "a:t").map(decodeXmlText).join(" ").trim()
        )
      );
      const tableMd = buildMarkdownTable(rows);
      if (tableMd) tableMds.push(tableMd);
    }

    // Extract speaker notes if present
    let notesMd = "";
    const notesFile = zip.file(`ppt/notesSlides/notesSlide${slide.num}.xml`);
    if (notesFile) {
      const notesXml = await notesFile.async("string");
      const notesText = extractXmlTagBlocks(notesXml, "a:p")
        .map((pXml) =>
          extractXmlTagBlocks(pXml, "a:t").map(decodeXmlText).join("").trim()
        )
        .filter((line) => line && line !== String(slide.num))
        .join(" ");
      if (notesText) {
        notesMd = `> **Speaker Notes:** ${notesText}`;
      }
    }

    const heading = title
      ? `## Slide ${slide.num}: ${title}`
      : `## Slide ${slide.num}`;
    const section = [heading, bullets.join("\n"), ...tableMds, notesMd]
      .filter(Boolean)
      .join("\n\n");
    slideBlocks.push(section);
  }

  return cleanMarkdownOutput(slideBlocks.join("\n\n---\n\n"));
}

function excelColLettersToIndex(letters: string): number {
  let index = 0;
  for (let i = 0; i < letters.length; i++) {
    index = index * 26 + (letters.charCodeAt(i) - 64);
  }
  return Math.max(0, index - 1);
}

export async function convertXlsxBytesToMarkdown(
  bytes: Uint8Array
): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);

  // 1. Parse shared strings table
  const sharedStrings: string[] = [];
  const ssFile = zip.file("xl/sharedStrings.xml");
  if (ssFile) {
    const ssXml = await ssFile.async("string");
    for (const si of extractXmlTagBlocks(ssXml, "si")) {
      const text = extractXmlTagBlocks(si, "t").map(decodeXmlText).join("");
      sharedStrings.push(text);
    }
  }

  // 2. Parse sheet names from xl/workbook.xml
  const sheetNames: string[] = [];
  const wbFile = zip.file("xl/workbook.xml");
  if (wbFile) {
    const wbXml = await wbFile.async("string");
    const sheetTagRegex = /<sheet\b[^>]*>/gi;
    let sm: RegExpExecArray | null;
    while ((sm = sheetTagRegex.exec(wbXml)) !== null) {
      const name = sm[0].match(/\bname=["']([^"']+)["']/)?.[1];
      if (name) sheetNames.push(decodeXmlText(name));
    }
  }

  const sheetFiles = Object.keys(zip.files)
    .map((name) => {
      const m = name.match(/^xl\/worksheets\/sheet(\d+)\.xml$/i);
      return m?.[1] ? { name, num: Number(m[1]) } : null;
    })
    .filter((item): item is { name: string; num: number } => item !== null)
    .sort((a, b) => a.num - b.num);

  if (sheetFiles.length === 0) {
    throw new Error("Invalid XLSX file: no worksheets found.");
  }

  const sections: string[] = [];

  for (let idx = 0; idx < sheetFiles.length; idx++) {
    const sheet = sheetFiles[idx];
    if (!sheet) continue;
    const sheetXml = await zip.file(sheet.name)!.async("string");
    const sheetTitle = sheetNames[idx] ?? `Sheet ${sheet.num}`;

    const rows: string[][] = [];
    const rowBlocks = extractXmlTagBlocks(sheetXml, "row");

    for (const rowXml of rowBlocks) {
      const rowCells: string[] = [];
      const cellRegex = /<c\b([^>]*)>([\s\S]*?)<\/c>/gi;
      let cm: RegExpExecArray | null;
      while ((cm = cellRegex.exec(rowXml)) !== null) {
        const attrs = cm[1] ?? "";
        const inner = cm[2] ?? "";
        const ref = attrs.match(/\br=["']([A-Z]+)\d+["']/i)?.[1];
        const colIdx = ref ? excelColLettersToIndex(ref.toUpperCase()) : rowCells.length;
        const typeAttr = attrs.match(/\bt=["']([^"']+)["']/)?.[1] ?? "";

        let value = "";
        if (typeAttr === "s") {
          const idxRaw = extractXmlTagBlocks(inner, "v")[0] ?? "";
          value = sharedStrings[Number(idxRaw)] ?? "";
        } else if (typeAttr === "inlineStr") {
          value = extractXmlTagBlocks(inner, "t").map(decodeXmlText).join("");
        } else {
          value = decodeXmlText(extractXmlTagBlocks(inner, "v")[0] ?? "");
        }

        while (rowCells.length < colIdx) rowCells.push("");
        rowCells[colIdx] = value;
      }
      if (rowCells.some((c) => c.trim() !== "")) {
        rows.push(rowCells);
      }
    }

    const tableMd = buildMarkdownTable(rows);
    if (tableMd) {
      sections.push(`## ${sheetTitle}\n\n${tableMd}`);
    }
  }

  return cleanMarkdownOutput(sections.join("\n\n"));
}

export async function convertEpubBytesToMarkdown(
  bytes: Uint8Array
): Promise<string> {
  const zip = await JSZip.loadAsync(bytes);
  const containerFile = zip.file("META-INF/container.xml");
  if (!containerFile) {
    throw new Error("Invalid EPUB file: missing META-INF/container.xml.");
  }
  const containerXml = await containerFile.async("string");
  const opfPath =
    containerXml.match(/full-path=["']([^"']+)["']/i)?.[1] ?? "";
  if (!opfPath) {
    throw new Error("Invalid EPUB file: could not locate OPF package path.");
  }

  const opfFile = zip.file(opfPath);
  if (!opfFile) {
    throw new Error(`Invalid EPUB file: missing ${opfPath}.`);
  }
  const opfXml = await opfFile.async("string");
  const baseDir = opfPath.includes("/")
    ? opfPath.slice(0, opfPath.lastIndexOf("/") + 1)
    : "";

  const manifest = new Map<string, string>();
  const itemRegex = /<item\b[^>]*>/gi;
  let im: RegExpExecArray | null;
  while ((im = itemRegex.exec(opfXml)) !== null) {
    const tag = im[0];
    const id = tag.match(/\bid=["']([^"']+)["']/i)?.[1];
    const href = tag.match(/\bhref=["']([^"']+)["']/i)?.[1];
    if (id && href) manifest.set(id, decodeXmlText(href));
  }

  const spineIds: string[] = [];
  const itemRefRegex = /<itemref\b[^>]*idref=["']([^"']+)["'][^>]*>/gi;
  let rm: RegExpExecArray | null;
  while ((rm = itemRefRegex.exec(opfXml)) !== null) {
    if (rm[1]) spineIds.push(rm[1]);
  }

  const chapters: string[] = [];
  for (const idref of spineIds) {
    const relHref = manifest.get(idref);
    if (!relHref) continue;
    const chapterFile =
      zip.file(`${baseDir}${relHref}`) ?? zip.file(relHref);
    if (!chapterFile) continue;
    const html = await chapterFile.async("string");
    const md = convertHtmlToMarkdown(html);
    if (md) chapters.push(md);
  }

  return cleanMarkdownOutput(chapters.join("\n\n---\n\n"));
}

/**
 * Strips RTF control groups and converts paragraphs, tabs, hex escapes, and
 * Unicode escapes into readable Markdown prose.
 */
export function convertRtfToMarkdown(rawRtf: string): string {
  const skippedDestinations = new Set([
    "fonttbl",
    "colortbl",
    "stylesheet",
    "info",
    "pict",
    "object",
    "header",
    "footer",
    "footnote",
    "fldinst",
    "listtable",
    "listoverridetable",
    "generator",
  ]);

  let out = "";
  const stack: Array<{ skip: boolean }> = [{ skip: false }];
  let i = 0;

  while (i < rawRtf.length) {
    const ch = rawRtf.charAt(i);
    const currentSkip = stack[stack.length - 1]?.skip ?? false;

    if (ch === "{") {
      stack.push({ skip: currentSkip });
      i += 1;
      continue;
    }
    if (ch === "}") {
      if (stack.length > 1) stack.pop();
      i += 1;
      continue;
    }
    if (ch === "\r" || ch === "\n") {
      i += 1;
      continue;
    }

    if (ch === "\\") {
      const next = rawRtf.charAt(i + 1);
      if (next === "\\" || next === "{" || next === "}") {
        if (!currentSkip) out += next;
        i += 2;
        continue;
      }
      if (next === "*") {
        // Ignorable destination group (\*\...)
        const top = stack[stack.length - 1];
        if (top) top.skip = true;
        i += 2;
        continue;
      }
      if (next === "'") {
        const hex = rawRtf.slice(i + 2, i + 4);
        const code = parseInt(hex, 16);
        if (!currentSkip && Number.isFinite(code)) {
          out += String.fromCharCode(code);
        }
        i += 4;
        continue;
      }
      if (next === "~") {
        if (!currentSkip) out += " ";
        i += 2;
        continue;
      }

      const wordMatch = rawRtf.slice(i + 1).match(/^([a-zA-Z]+)(-?\d+)?[ ]?/);
      if (wordMatch?.[1]) {
        const word = wordMatch[1].toLowerCase();
        const param = wordMatch[2] ? Number(wordMatch[2]) : null;
        i += 1 + wordMatch[0].length;

        if (skippedDestinations.has(word)) {
          const top = stack[stack.length - 1];
          if (top) top.skip = true;
          continue;
        }
        if (currentSkip) continue;

        if (word === "par" || word === "line") {
          out += "\n\n";
        } else if (word === "tab") {
          out += "  ";
        } else if (word === "u" && param !== null) {
          const codePoint = param < 0 ? param + 65536 : param;
          out += String.fromCharCode(codePoint);
          // Skip RTF replacement fallback char after \uN
          if (rawRtf.charAt(i) === "?") i += 1;
        }
        continue;
      }

      i += 2;
      continue;
    }

    if (!currentSkip) out += ch;
    i += 1;
  }

  return cleanMarkdownOutput(out);
}

/**
 * Converts RFC-822 .eml email files into Markdown with header block + body.
 */
export function convertEmlToMarkdown(rawEml: string): string {
  const normalized = rawEml.replace(/\r\n/g, "\n");
  const splitIdx = normalized.indexOf("\n\n");
  const headerPart = splitIdx >= 0 ? normalized.slice(0, splitIdx) : normalized;
  let bodyPart = splitIdx >= 0 ? normalized.slice(splitIdx + 2) : "";

  const unfoldedHeaders = headerPart.replace(/\n[ \t]+/g, " ");
  const getHeader = (name: string): string => {
    const m = unfoldedHeaders.match(new RegExp(`^${name}:\\s*(.+)$`, "im"));
    return m?.[1]?.trim() ?? "";
  };

  const subject = getHeader("Subject") || "Email Message";
  const from = getHeader("From");
  const to = getHeader("To");
  const date = getHeader("Date");
  const contentType = getHeader("Content-Type");

  // Handle multipart boundary if present
  const boundaryMatch = contentType.match(/boundary=["']?([^"';\s]+)["']?/i);
  if (boundaryMatch?.[1]) {
    const boundary = boundaryMatch[1];
    const parts = bodyPart.split(`--${boundary}`);
    let htmlCandidate = "";
    let plainCandidate = "";

    for (const part of parts) {
      if (!part.trim() || part.trim() === "--") continue;
      const partSplit = part.indexOf("\n\n");
      if (partSplit < 0) continue;
      const partHeaders = part.slice(0, partSplit);
      const partBody = part.slice(partSplit + 2).trim();
      if (/text\/html/i.test(partHeaders)) {
        htmlCandidate = decodeQuotedPrintable(partBody, partHeaders);
      } else if (/text\/plain/i.test(partHeaders)) {
        plainCandidate = decodeQuotedPrintable(partBody, partHeaders);
      }
    }

    if (htmlCandidate) {
      bodyPart = convertHtmlToMarkdown(htmlCandidate);
    } else if (plainCandidate) {
      bodyPart = plainCandidate;
    }
  } else if (/text\/html/i.test(contentType)) {
    bodyPart = convertHtmlToMarkdown(
      decodeQuotedPrintable(bodyPart, headerPart)
    );
  } else {
    bodyPart = decodeQuotedPrintable(bodyPart, headerPart);
  }

  const metaLines = [
    `# ${subject}`,
    "",
    from ? `- **From:** ${from}` : "",
    to ? `- **To:** ${to}` : "",
    date ? `- **Date:** ${date}` : "",
    "",
    "---",
    "",
    bodyPart.trim(),
  ].filter((line, idx, arr) => !(line === "" && arr[idx - 1] === ""));

  return cleanMarkdownOutput(metaLines.join("\n"));
}

function decodeQuotedPrintable(body: string, headers: string): string {
  if (!/quoted-printable/i.test(headers)) return body;
  return body
    .replace(/=\n/g, "")
    .replace(/=([0-9A-Fa-f]{2})/g, (_m, hex: string) =>
      String.fromCharCode(parseInt(hex, 16))
    );
}

export function convertSubtitlesToMarkdown(
  raw: string,
  includeTimestamps = true
): string {
  const cues = parseSubtitlesText(raw);
  if (cues.length === 0) return cleanMarkdownOutput(raw);

  if (includeTimestamps) {
    return cues
      .map((cue) => `- **[${formatVttTimestamp(cue.startSec).slice(0, 8)}]** ${cue.text}`)
      .join("\n");
  }

  return cleanMarkdownOutput(cues.map((c) => c.text).join(" "));
}

export function convertXmlToMarkdown(rawXml: string): string {
  const trimmed = rawXml.trim();
  return `\`\`\`xml\n${trimmed}\n\`\`\``;
}

export function wrapWithFrontmatter(
  markdown: string,
  meta: {
    title: string;
    sourceFile: string;
    format: ConvertibleFormatId;
    wordCount: number;
  }
): string {
  const safeTitle = meta.title.replace(/"/g, '\\"');
  const safeSource = meta.sourceFile.replace(/"/g, '\\"');
  const dateIso = new Date().toISOString().slice(0, 10);
  const fm = [
    "---",
    `title: "${safeTitle}"`,
    `source: "${safeSource}"`,
    `format: "${meta.format}"`,
    `converted_at: "${dateIso}"`,
    `words: ${meta.wordCount}`,
    "---",
    "",
  ].join("\n");
  return `${fm}${markdown}`;
}

/**
 * Unified local file-to-Markdown conversion entry point for browser & tests.
 */
export async function convertFileToMarkdown(
  file: { name: string; type?: string; arrayBuffer: () => Promise<ArrayBuffer> },
  options: ToMarkdownOptions,
  hooks: {
    extractPdfPages?: (bytes: Uint8Array) => Promise<PdfExtractedPage[]>;
  } = {}
): Promise<MarkdownConversionResult> {
  const format = detectConvertibleFormat(file.name, file.type);
  if (!format) {
    throw new Error(
      `Unsupported file format for "${file.name}". Try PDF, DOCX, PPTX, XLSX, EPUB, HTML, CSV, TSV, JSON, SRT, VTT, RTF, EML, XML, or TXT.`
    );
  }

  const warnings: string[] = [];
  const bytes = new Uint8Array(await file.arrayBuffer());
  const decodeUtf8 = () => new TextDecoder("utf-8").decode(bytes);
  let body = "";

  switch (format) {
    case "pdf": {
      if (!hooks.extractPdfPages) {
        throw new Error("PDF text extractor not provided.");
      }
      const pages = await hooks.extractPdfPages(bytes);
      body = convertPdfPagesToMarkdown(pages, {
        includePageBreaks: options.includePageBreaks,
      });
      if (!body.trim()) {
        warnings.push(
          "No selectable text found in this PDF (it may be a scanned image PDF)."
        );
      }
      break;
    }
    case "docx":
      body = await convertDocxBytesToMarkdown(bytes);
      break;
    case "pptx":
      body = await convertPptxBytesToMarkdown(bytes);
      break;
    case "xlsx":
      body = await convertXlsxBytesToMarkdown(bytes);
      break;
    case "epub":
      body = await convertEpubBytesToMarkdown(bytes);
      break;
    case "html":
      body = convertHtmlToMarkdown(decodeUtf8());
      break;
    case "csv":
      body = convertDelimitedToMarkdown(decodeUtf8(), ",");
      break;
    case "tsv":
      body = convertDelimitedToMarkdown(decodeUtf8(), "\t");
      break;
    case "json":
      body = convertJsonToMarkdown(decodeUtf8(), options.jsonMode);
      break;
    case "subtitles":
      body = convertSubtitlesToMarkdown(
        decodeUtf8(),
        options.includeSubtitleTimestamps
      );
      break;
    case "rtf":
      body = convertRtfToMarkdown(decodeUtf8());
      break;
    case "eml":
      body = convertEmlToMarkdown(decodeUtf8());
      break;
    case "xml":
      body = convertXmlToMarkdown(decodeUtf8());
      break;
    case "text":
      body = cleanMarkdownOutput(decodeUtf8());
      break;
  }

  const baseStats = computeMarkdownStats(body);
  const title = file.name.replace(/\.[^.]+$/, "");
  const finalMarkdown = options.includeFrontmatter
    ? wrapWithFrontmatter(body, {
        title,
        sourceFile: file.name,
        format,
        wordCount: baseStats.wordCount,
      })
    : body;

  const finalStats = computeMarkdownStats(finalMarkdown);

  return {
    fileName: file.name,
    outputFileName: sanitizeMarkdownFileName(file.name),
    format,
    markdown: finalMarkdown,
    ...finalStats,
    warnings,
  };
}
