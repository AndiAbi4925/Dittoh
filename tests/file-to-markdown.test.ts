import JSZip from "jszip";
import { describe, expect, it } from "vitest";
import {
  CONVERTIBLE_FORMATS,
  convertDelimitedToMarkdown,
  convertDocxBytesToMarkdown,
  convertEmlToMarkdown,
  convertEpubBytesToMarkdown,
  convertFileToMarkdown,
  convertHtmlToMarkdown,
  convertJsonToMarkdown,
  convertPdfPagesToMarkdown,
  convertPptxBytesToMarkdown,
  convertRtfToMarkdown,
  convertSubtitlesToMarkdown,
  convertXlsxBytesToMarkdown,
  detectConvertibleFormat,
  sanitizeMarkdownFileName,
} from "@/lib/docs/to-markdown-engine";
import { detectToolsForDroppedFiles } from "@/lib/tools/omni-detect";
import { getLiveTools } from "@/lib/tools/registry";

async function buildSampleDocx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "word/_rels/document.xml.rels",
    `<?xml version="1.0" encoding="UTF-8"?>
    <Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
      <Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/hyperlink" Target="https://dittoh.vercel.app" TargetMode="External"/>
    </Relationships>`
  );
  zip.file(
    "word/document.xml",
    `<?xml version="1.0" encoding="UTF-8"?>
    <w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships">
      <w:body>
        <w:p>
          <w:pPr><w:pStyle w:val="Heading1"/></w:pPr>
          <w:r><w:t>Project Brief</w:t></w:r>
        </w:p>
        <w:p>
          <w:r><w:t>Hello </w:t></w:r>
          <w:r><w:rPr><w:b/></w:rPr><w:t>Dittoh</w:t></w:r>
          <w:r><w:t> visit </w:t></w:r>
          <w:hyperlink r:id="rId1"><w:r><w:t>Homepage</w:t></w:r></w:hyperlink>
        </w:p>
        <w:p>
          <w:pPr><w:numPr><w:ilvl w:val="0"/></w:numPr></w:pPr>
          <w:r><w:t>Works 100% offline</w:t></w:r>
        </w:p>
        <w:tbl>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Tool</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Status</w:t></w:r></w:p></w:tc>
          </w:tr>
          <w:tr>
            <w:tc><w:p><w:r><w:t>Markdown</w:t></w:r></w:p></w:tc>
            <w:tc><w:p><w:r><w:t>Live</w:t></w:r></w:p></w:tc>
          </w:tr>
        </w:tbl>
      </w:body>
    </w:document>`
  );
  return zip.generateAsync({ type: "uint8array" });
}

async function buildSamplePptx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "ppt/slides/slide1.xml",
    `<p:sld xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <p:cSld><p:spTree>
        <p:sp>
          <p:nvSpPr><p:nvPr><p:ph type="title"/></p:nvPr></p:nvSpPr>
          <p:txBody><a:p><a:r><a:t>Q4 Launch Deck</a:t></a:r></a:p></p:txBody>
        </p:sp>
        <p:sp>
          <p:nvSpPr><p:nvPr/></p:nvSpPr>
          <p:txBody>
            <a:p><a:r><a:t>Zero server uploads</a:t></a:r></a:p>
            <a:p><a:r><a:t>Offline PWA ready</a:t></a:r></a:p>
          </p:txBody>
        </p:sp>
      </p:spTree></p:cSld>
    </p:sld>`
  );
  zip.file(
    "ppt/notesSlides/notesSlide1.xml",
    `<p:notes xmlns:p="http://schemas.openxmlformats.org/presentationml/2006/main" xmlns:a="http://schemas.openxmlformats.org/drawingml/2006/main">
      <a:p><a:r><a:t>Emphasize local privacy.</a:t></a:r></a:p>
    </p:notes>`
  );
  return zip.generateAsync({ type: "uint8array" });
}

async function buildSampleXlsx(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "xl/workbook.xml",
    `<workbook><sheets><sheet name="Budget" sheetId="1"/></sheets></workbook>`
  );
  zip.file(
    "xl/sharedStrings.xml",
    `<sst><si><t>Item</t></si><si><t>Notes</t></si><si><t>Hosting</t></si><si><t>Free Tier</t></si></sst>`
  );
  zip.file(
    "xl/worksheets/sheet1.xml",
    `<worksheet><sheetData>
      <row r="1">
        <c r="A1" t="s"><v>0</v></c>
        <c r="C1" t="s"><v>1</v></c>
      </row>
      <row r="2">
        <c r="A2" t="s"><v>2</v></c>
        <c r="B2"><v>0</v></c>
        <c r="C2" t="s"><v>3</v></c>
      </row>
    </sheetData></worksheet>`
  );
  return zip.generateAsync({ type: "uint8array" });
}

async function buildSampleEpub(): Promise<Uint8Array> {
  const zip = new JSZip();
  zip.file(
    "META-INF/container.xml",
    `<container><rootfiles><rootfile full-path="OEBPS/content.opf"/></rootfiles></container>`
  );
  zip.file(
    "OEBPS/content.opf",
    `<package>
      <manifest><item id="ch1" href="ch1.xhtml" media-type="application/xhtml+xml"/></manifest>
      <spine><itemref idref="ch1"/></spine>
    </package>`
  );
  zip.file(
    "OEBPS/ch1.xhtml",
    `<html><body><h1>Chapter One</h1><p>Local reading in <em>Markdown</em>.</p></body></html>`
  );
  return zip.generateAsync({ type: "uint8array" });
}

describe("File to Markdown local conversion engine", () => {
  it("converts DOCX with headings, bold, hyperlinks, bullets, and tables", async () => {
    const bytes = await buildSampleDocx();
    const md = await convertDocxBytesToMarkdown(bytes);
    expect(md).toContain("# Project Brief");
    expect(md).toContain("**Dittoh**");
    expect(md).toContain("[Homepage](https://dittoh.vercel.app)");
    expect(md).toContain("- Works 100% offline");
    expect(md).toContain("| Tool | Status |");
    expect(md).toContain("| Markdown | Live |");
  });

  it("converts PPTX slides, bullets, and speaker notes", async () => {
    const bytes = await buildSamplePptx();
    const md = await convertPptxBytesToMarkdown(bytes);
    expect(md).toContain("## Slide 1: Q4 Launch Deck");
    expect(md).toContain("- Zero server uploads");
    expect(md).toContain("> **Speaker Notes:** Emphasize local privacy.");
  });

  it("converts XLSX shared strings and sparse cell columns into GFM tables", async () => {
    const bytes = await buildSampleXlsx();
    const md = await convertXlsxBytesToMarkdown(bytes);
    expect(md).toContain("## Budget");
    expect(md).toContain("| Item |  | Notes |");
    expect(md).toContain("| Hosting | 0 | Free Tier |");
  });

  it("converts EPUB spine chapters via HTML-to-Markdown", async () => {
    const bytes = await buildSampleEpub();
    const md = await convertEpubBytesToMarkdown(bytes);
    expect(md).toContain("# Chapter One");
    expect(md).toContain("Local reading in *Markdown*.");
  });

  it("converts HTML, CSV/TSV, JSON, SRT/VTT, RTF, EML, and PDF layouts cleanly", () => {
    const htmlMd = convertHtmlToMarkdown(
      `<style>body{color:red}</style><script>alert(1)</script><h1>Title</h1><p>Visit <a href="https://example.com">Docs</a> and run <code>npm test</code>.</p><pre><code class="language-ts">const x = 1;</code></pre>`
    );
    expect(htmlMd).not.toContain("alert(1)");
    expect(htmlMd).toContain("# Title");
    expect(htmlMd).toContain("[Docs](https://example.com)");
    expect(htmlMd).toContain("```ts\nconst x = 1;\n```");

    const csvMd = convertDelimitedToMarkdown(
      `Name,Note\n"Ada, Lovelace","Said ""Hello"""`,
      ","
    );
    expect(csvMd).toContain("| Name | Note |");
    expect(csvMd).toContain('| Ada, Lovelace | Said "Hello" |');

    const jsonTableMd = convertJsonToMarkdown(
      JSON.stringify([
        { id: 1, name: "Alpha" },
        { id: 2, name: "Beta" },
      ]),
      "structured"
    );
    expect(jsonTableMd).toContain("| id | name |");
    expect(jsonTableMd).toContain("| 2 | Beta |");

    const srtMd = convertSubtitlesToMarkdown(
      "1\n00:00:01,000 --> 00:00:03,000\nHello world\n\n2\n00:00:03,500 --> 00:00:05,000\nSecond line",
      true
    );
    expect(srtMd).toContain("- **[00:00:01]** Hello world");
    expect(srtMd).toContain("- **[00:00:03]** Second line");

    const rtfMd = convertRtfToMarkdown(
      `{\\rtf1\\ansi{\\fonttbl{\\f0 Arial;}}Caf\\'e9 Notes\\par Second paragraph.}`
    );
    expect(rtfMd).toContain("Café Notes");
    expect(rtfMd).toContain("Second paragraph.");
    expect(rtfMd).not.toContain("Arial");

    const emlMd = convertEmlToMarkdown(
      `Subject: Weekly Sync\nFrom: team@dittoh.app\nTo: you@dittoh.app\nContent-Type: text/html\n\n<p>All <strong>good</strong>.</p>`
    );
    expect(emlMd).toContain("# Weekly Sync");
    expect(emlMd).toContain("- **From:** team@dittoh.app");
    expect(emlMd).toContain("All **good**.");

    const pdfMd = convertPdfPagesToMarkdown(
      [
        {
          pageNumber: 1,
          lines: [
            { text: "Annual Report", fontSize: 22, y: 740 },
            { text: "Executive Summary", fontSize: 15, y: 710 },
            { text: "Revenue grew steadily.", fontSize: 11, y: 690 },
            { text: "• Zero server cost", fontSize: 11, y: 672 },
          ],
        },
      ],
      { includePageBreaks: true }
    );
    expect(pdfMd).toContain("# Annual Report");
    expect(pdfMd).toContain("## Executive Summary");
    expect(pdfMd).toContain("- Zero server cost");
  });

  it("wraps YAML frontmatter, detects formats, and routes dropped Office/CSV files via Omni-Drop", async () => {
    expect(CONVERTIBLE_FORMATS.length).toBeGreaterThanOrEqual(12);
    expect(detectConvertibleFormat("deck.pptx")).toBe("pptx");
    expect(detectConvertibleFormat("sheet.xlsx")).toBe("xlsx");
    expect(detectConvertibleFormat("book.epub")).toBe("epub");
    expect(sanitizeMarkdownFileName("My Report (Final).docx")).toBe(
      "My-Report-Final.md"
    );

    const sampleCsv = new File(["a,b\n1,2"], "metrics.csv", {
      type: "text/csv",
    });
    const converted = await convertFileToMarkdown(sampleCsv, {
      includeFrontmatter: true,
      includePageBreaks: true,
      includeSubtitleTimestamps: true,
      jsonMode: "structured",
    });
    expect(converted.markdown).toContain('title: "metrics"');
    expect(converted.markdown).toContain('format: "csv"');
    expect(converted.outputFileName).toBe("metrics.md");
    expect(converted.estimatedTokens).toBeGreaterThan(0);

    const liveIds = getLiveTools().map((t) => t.id);
    expect(liveIds).toContain("docs-to-markdown");

    const routed = detectToolsForDroppedFiles([
      new File(["dummy"], "proposal.docx", {
        type: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
      }),
    ]);
    expect(routed[0]?.id).toBe("docs-to-markdown");
  });
});
