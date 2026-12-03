export interface ExifTagEntry {
  group: "Camera" | "Image" | "Location" | "Metadata";
  label: string;
  value: string;
  sensitive?: boolean;
}

export interface MetadataInspectionResult {
  format: "jpeg" | "png" | "other";
  originalBytes: number;
  hasExif: boolean;
  hasGps: boolean;
  metadataSegmentsFound: number;
  tags: ExifTagEntry[];
}

export interface ScrubMetadataResult {
  bytes: Uint8Array;
  format: "jpeg" | "png" | "other";
  originalBytes: number;
  scrubbedBytes: number;
  removedSegments: number;
  lossless: boolean;
}

const PNG_SIGNATURE = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] as const;
const STRIPPABLE_PNG_CHUNKS = new Set([
  "tEXt",
  "zTXt",
  "iTXt",
  "eXIf",
  "tIME",
]);

function isJpeg(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0xff && bytes[1] === 0xd8;
}

function isPng(bytes: Uint8Array): boolean {
  if (bytes.length < 8) return false;
  for (let i = 0; i < 8; i++) {
    if (bytes[i] !== PNG_SIGNATURE[i]) return false;
  }
  return true;
}

function readAscii(bytes: Uint8Array, offset: number, length: number): string {
  let out = "";
  const end = Math.min(bytes.length, offset + length);
  for (let i = offset; i < end; i++) {
    const code = bytes[i] ?? 0;
    if (code === 0) break;
    if (code >= 32 && code <= 126) {
      out += String.fromCharCode(code);
    }
  }
  return out.trim();
}

function readU16(bytes: Uint8Array, offset: number, le: boolean): number {
  const b0 = bytes[offset] ?? 0;
  const b1 = bytes[offset + 1] ?? 0;
  return le ? b0 | (b1 << 8) : (b0 << 8) | b1;
}

function readU32(bytes: Uint8Array, offset: number, le: boolean): number {
  const b0 = bytes[offset] ?? 0;
  const b1 = bytes[offset + 1] ?? 0;
  const b2 = bytes[offset + 2] ?? 0;
  const b3 = bytes[offset + 3] ?? 0;
  return le
    ? (b0 | (b1 << 8) | (b2 << 16) | (b3 << 24)) >>> 0
    : ((b0 << 24) | (b1 << 16) | (b2 << 8) | b3) >>> 0;
}

function readRational(
  bytes: Uint8Array,
  offset: number,
  le: boolean
): number {
  const num = readU32(bytes, offset, le);
  const den = readU32(bytes, offset + 4, le);
  return den === 0 ? 0 : num / den;
}

function parseIfdAsciiOrShort(
  bytes: Uint8Array,
  tiffStart: number,
  entryOffset: number,
  le: boolean
): { type: number; count: number; valueOffset: number } {
  const type = readU16(bytes, entryOffset + 2, le);
  const count = readU32(bytes, entryOffset + 4, le);
  const valueOffset =
    type === 2 && count <= 4
      ? entryOffset + 8
      : tiffStart + readU32(bytes, entryOffset + 8, le);
  return { type, count, valueOffset };
}

function parseExifPayload(
  bytes: Uint8Array,
  payloadStart: number,
  payloadLen: number
): { tags: ExifTagEntry[]; hasGps: boolean } {
  const tags: ExifTagEntry[] = [];
  let hasGps = false;

  if (
    payloadLen < 14 ||
    readAscii(bytes, payloadStart, 4) !== "Exif"
  ) {
    return { tags, hasGps };
  }

  const tiffStart = payloadStart + 6;
  const byteOrder = readAscii(bytes, tiffStart, 2);
  if (byteOrder !== "II" && byteOrder !== "MM") {
    return { tags, hasGps };
  }
  const le = byteOrder === "II";
  const ifd0Offset = tiffStart + readU32(bytes, tiffStart + 4, le);
  if (ifd0Offset + 2 > bytes.length) {
    return { tags, hasGps };
  }

  let exifIfdOffset = 0;
  let gpsIfdOffset = 0;

  const entryCount = readU16(bytes, ifd0Offset, le);
  for (let i = 0; i < entryCount; i++) {
    const entryOffset = ifd0Offset + 2 + i * 12;
    if (entryOffset + 12 > bytes.length) break;
    const tagId = readU16(bytes, entryOffset, le);
    const { type, count, valueOffset } = parseIfdAsciiOrShort(
      bytes,
      tiffStart,
      entryOffset,
      le
    );

    if (tagId === 0x010f && type === 2) {
      const val = readAscii(bytes, valueOffset, count);
      if (val) tags.push({ group: "Camera", label: "Camera Make", value: val });
    } else if (tagId === 0x0110 && type === 2) {
      const val = readAscii(bytes, valueOffset, count);
      if (val) tags.push({ group: "Camera", label: "Camera Model", value: val });
    } else if (tagId === 0x0131 && type === 2) {
      const val = readAscii(bytes, valueOffset, count);
      if (val) tags.push({ group: "Metadata", label: "Software", value: val });
    } else if (tagId === 0x0132 && type === 2) {
      const val = readAscii(bytes, valueOffset, count);
      if (val)
        tags.push({
          group: "Metadata",
          label: "Timestamp",
          value: val,
          sensitive: true,
        });
    } else if (tagId === 0x0112 && type === 3) {
      const orient = readU16(bytes, entryOffset + 8, le);
      tags.push({
        group: "Image",
        label: "Orientation",
        value: `EXIF #${orient}`,
      });
    } else if (tagId === 0x8769) {
      exifIfdOffset = tiffStart + readU32(bytes, entryOffset + 8, le);
    } else if (tagId === 0x8825) {
      gpsIfdOffset = tiffStart + readU32(bytes, entryOffset + 8, le);
      hasGps = true;
    }
  }

  if (exifIfdOffset > tiffStart && exifIfdOffset + 2 <= bytes.length) {
    const exifCount = readU16(bytes, exifIfdOffset, le);
    for (let i = 0; i < exifCount; i++) {
      const entryOffset = exifIfdOffset + 2 + i * 12;
      if (entryOffset + 12 > bytes.length) break;
      const tagId = readU16(bytes, entryOffset, le);
      const { type, count, valueOffset } = parseIfdAsciiOrShort(
        bytes,
        tiffStart,
        entryOffset,
        le
      );

      if (tagId === 0x9003 && type === 2) {
        const val = readAscii(bytes, valueOffset, count);
        if (val) {
          tags.push({
            group: "Metadata",
            label: "Date Taken",
            value: val,
            sensitive: true,
          });
        }
      } else if (tagId === 0xa434 && type === 2) {
        const val = readAscii(bytes, valueOffset, count);
        if (val) tags.push({ group: "Camera", label: "Lens Model", value: val });
      } else if (tagId === 0x8827 && type === 3) {
        const iso = readU16(bytes, entryOffset + 8, le);
        tags.push({ group: "Camera", label: "ISO", value: String(iso) });
      }
    }
  }

  if (gpsIfdOffset > tiffStart && gpsIfdOffset + 2 <= bytes.length) {
    const gpsCount = readU16(bytes, gpsIfdOffset, le);
    let latRef = "N";
    let lonRef = "E";
    let latDeg: number | null = null;
    let lonDeg: number | null = null;

    for (let i = 0; i < gpsCount; i++) {
      const entryOffset = gpsIfdOffset + 2 + i * 12;
      if (entryOffset + 12 > bytes.length) break;
      const tagId = readU16(bytes, entryOffset, le);
      const { type, count, valueOffset } = parseIfdAsciiOrShort(
        bytes,
        tiffStart,
        entryOffset,
        le
      );

      if (tagId === 0x0001 && type === 2) {
        latRef = readAscii(bytes, entryOffset + 8, count) || "N";
      } else if (tagId === 0x0003 && type === 2) {
        lonRef = readAscii(bytes, entryOffset + 8, count) || "E";
      } else if (tagId === 0x0002 && type === 5 && count >= 3) {
        const d = readRational(bytes, valueOffset, le);
        const m = readRational(bytes, valueOffset + 8, le);
        const s = readRational(bytes, valueOffset + 16, le);
        latDeg = d + m / 60 + s / 3600;
      } else if (tagId === 0x0004 && type === 5 && count >= 3) {
        const d = readRational(bytes, valueOffset, le);
        const m = readRational(bytes, valueOffset + 8, le);
        const s = readRational(bytes, valueOffset + 16, le);
        lonDeg = d + m / 60 + s / 3600;
      }
    }

    if (latDeg !== null && lonDeg !== null) {
      const signedLat = latRef.toUpperCase() === "S" ? -latDeg : latDeg;
      const signedLon = lonRef.toUpperCase() === "W" ? -lonDeg : lonDeg;
      tags.push({
        group: "Location",
        label: "GPS Coordinates",
        value: `${signedLat.toFixed(5)}, ${signedLon.toFixed(5)}`,
        sensitive: true,
      });
    } else {
      tags.push({
        group: "Location",
        label: "GPS Metadata Block",
        value: "Present (will be removed)",
        sensitive: true,
      });
    }
  }

  return { tags, hasGps };
}

export function inspectImageMetadata(
  bytes: Uint8Array
): MetadataInspectionResult {
  if (isJpeg(bytes)) {
    const tags: ExifTagEntry[] = [];
    let hasExif = false;
    let hasGps = false;
    let metadataSegmentsFound = 0;

    let offset = 2;
    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) break;
      const marker = bytes[offset + 1] ?? 0;
      if (marker === 0xda || marker === 0xd9) break;
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        offset += 2;
        continue;
      }

      const segLen = readU16(bytes, offset + 2, false);
      if (segLen < 2 || offset + 2 + segLen > bytes.length) break;

      if (marker === 0xe1) {
        // APP1 (EXIF or XMP)
        metadataSegmentsFound += 1;
        const header = readAscii(bytes, offset + 4, 4);
        if (header === "Exif") {
          hasExif = true;
          const parsed = parseExifPayload(bytes, offset + 4, segLen - 2);
          tags.push(...parsed.tags);
          if (parsed.hasGps) hasGps = true;
        } else {
          tags.push({
            group: "Metadata",
            label: "XMP / APP1 Block",
            value: `${segLen} bytes`,
            sensitive: true,
          });
        }
      } else if (marker === 0xed || marker === 0xfe) {
        // APP13 (IPTC/Photoshop) or COM (Comment)
        metadataSegmentsFound += 1;
        tags.push({
          group: "Metadata",
          label: marker === 0xed ? "IPTC / Photoshop Block" : "JPEG Comment",
          value: `${segLen} bytes`,
        });
      }

      offset += 2 + segLen;
    }

    return {
      format: "jpeg",
      originalBytes: bytes.byteLength,
      hasExif,
      hasGps,
      metadataSegmentsFound,
      tags,
    };
  }

  if (isPng(bytes)) {
    const tags: ExifTagEntry[] = [];
    let hasExif = false;
    let metadataSegmentsFound = 0;

    let offset = 8;
    while (offset + 12 <= bytes.length) {
      const length = readU32(bytes, offset, false);
      const chunkType = readAscii(bytes, offset + 4, 4);
      const totalChunkSize = 12 + length;
      if (offset + totalChunkSize > bytes.length) break;

      if (STRIPPABLE_PNG_CHUNKS.has(chunkType)) {
        metadataSegmentsFound += 1;
        if (chunkType === "eXIf") {
          hasExif = true;
          tags.push({
            group: "Metadata",
            label: "PNG eXIf Chunk",
            value: `${length} bytes`,
            sensitive: true,
          });
        } else {
          const textPreview = readAscii(
            bytes,
            offset + 8,
            Math.min(length, 64)
          );
          tags.push({
            group: "Metadata",
            label: `PNG ${chunkType} Chunk`,
            value: textPreview || `${length} bytes`,
          });
        }
      }

      offset += totalChunkSize;
      if (chunkType === "IEND") break;
    }

    return {
      format: "png",
      originalBytes: bytes.byteLength,
      hasExif,
      hasGps: false,
      metadataSegmentsFound,
      tags,
    };
  }

  return {
    format: "other",
    originalBytes: bytes.byteLength,
    hasExif: false,
    hasGps: false,
    metadataSegmentsFound: 0,
    tags: [],
  };
}

/**
 * Losslessly strips EXIF, GPS, XMP, IPTC, Comment, and PNG text/eXIf metadata
 * segments from JPEG and PNG buffers without re-encoding a single pixel.
 */
export function scrubImageMetadataLossless(
  bytes: Uint8Array
): ScrubMetadataResult {
  if (isJpeg(bytes)) {
    const keptChunks: Uint8Array[] = [bytes.subarray(0, 2)];
    let removedSegments = 0;
    let offset = 2;

    while (offset + 4 <= bytes.length) {
      if (bytes[offset] !== 0xff) {
        keptChunks.push(bytes.subarray(offset));
        break;
      }
      const marker = bytes[offset + 1] ?? 0;
      if (marker === 0xda) {
        // Start of Scan: copy remaining entropy-coded image data verbatim
        keptChunks.push(bytes.subarray(offset));
        break;
      }
      if (marker === 0xd9) {
        keptChunks.push(bytes.subarray(offset, offset + 2));
        break;
      }
      if (marker === 0x00 || (marker >= 0xd0 && marker <= 0xd8)) {
        keptChunks.push(bytes.subarray(offset, offset + 2));
        offset += 2;
        continue;
      }

      const segLen = readU16(bytes, offset + 2, false);
      const segEnd = offset + 2 + segLen;
      if (segLen < 2 || segEnd > bytes.length) {
        keptChunks.push(bytes.subarray(offset));
        break;
      }

      // Strip APP1 (EXIF/XMP), APP13 (IPTC/Photoshop), and COM (Comment)
      // Preserve APP0 (JFIF) and APP2 (ICC colour profile)
      if (marker === 0xe1 || marker === 0xed || marker === 0xfe) {
        removedSegments += 1;
      } else {
        keptChunks.push(bytes.subarray(offset, segEnd));
      }

      offset = segEnd;
    }

    const totalLen = keptChunks.reduce((acc, c) => acc + c.byteLength, 0);
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const chunk of keptChunks) {
      out.set(chunk, cursor);
      cursor += chunk.byteLength;
    }

    return {
      bytes: out,
      format: "jpeg",
      originalBytes: bytes.byteLength,
      scrubbedBytes: out.byteLength,
      removedSegments,
      lossless: true,
    };
  }

  if (isPng(bytes)) {
    const keptChunks: Uint8Array[] = [bytes.subarray(0, 8)];
    let removedSegments = 0;
    let offset = 8;

    while (offset + 12 <= bytes.length) {
      const length = readU32(bytes, offset, false);
      const chunkType = readAscii(bytes, offset + 4, 4);
      const totalChunkSize = 12 + length;
      if (offset + totalChunkSize > bytes.length) {
        keptChunks.push(bytes.subarray(offset));
        break;
      }

      if (STRIPPABLE_PNG_CHUNKS.has(chunkType)) {
        removedSegments += 1;
      } else {
        keptChunks.push(bytes.subarray(offset, offset + totalChunkSize));
      }

      offset += totalChunkSize;
      if (chunkType === "IEND") break;
    }

    const totalLen = keptChunks.reduce((acc, c) => acc + c.byteLength, 0);
    const out = new Uint8Array(totalLen);
    let cursor = 0;
    for (const chunk of keptChunks) {
      out.set(chunk, cursor);
      cursor += chunk.byteLength;
    }

    return {
      bytes: out,
      format: "png",
      originalBytes: bytes.byteLength,
      scrubbedBytes: out.byteLength,
      removedSegments,
      lossless: true,
    };
  }

  return {
    bytes: new Uint8Array(bytes),
    format: "other",
    originalBytes: bytes.byteLength,
    scrubbedBytes: bytes.byteLength,
    removedSegments: 0,
    lossless: false,
  };
}
