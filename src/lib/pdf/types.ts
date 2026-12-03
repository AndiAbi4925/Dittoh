export type PdfPageSizePreset = "a4" | "letter" | "fit";
export type PdfOrientation = "auto" | "portrait" | "landscape";
export type PdfImageFit = "contain" | "cover";

export interface ImageToPdfOptions {
  pageSize: PdfPageSizePreset;
  orientation: PdfOrientation;
  fit: PdfImageFit;
  marginMm: number;
  addBleed3mm: boolean;
}

export type PdfRenderFormat = "png" | "jpeg" | "webp";

export interface PdfToImagesOptions {
  format: PdfRenderFormat;
  dpi: 72 | 150 | 300;
  quality: number;
  pageNumbers?: number[];
}

export interface RenderedPdfPageImage {
  pageNumber: number;
  fileName: string;
  blob: Blob;
  width: number;
  height: number;
}

export interface PdfPageThumbnail {
  pageNumber: number;
  dataUrl: string;
  width: number;
  height: number;
}

export interface OrganizePageItem {
  id: string;
  sourceIndex: number;
  pageIndex: number;
  rotation: 0 | 90 | 180 | 270;
}

export type PdfSplitMode = "ranges" | "every" | "chunks";

export type PdfCompressPreset = "balanced" | "compact" | "extreme" | "lossless";

export interface PdfCompressOptions {
  preset: PdfCompressPreset;
  quality: number;
}

export type PageNumberFormat =
  | "arabic"
  | "roman-lower"
  | "roman-upper"
  | "alpha-lower"
  | "alpha-upper";

export type PageNumberPosition =
  | "bottom-center"
  | "bottom-right"
  | "bottom-left"
  | "top-center"
  | "top-right"
  | "top-left";

export interface PdfAnnotateOptions {
  enablePageNumbers: boolean;
  numberFormat: PageNumberFormat;
  numberTemplate: string;
  numberPosition: PageNumberPosition;
  startNumber: number;
  numberFontSize: number;
  marginPt: number;
  enableWatermark: boolean;
  watermarkText: string;
  watermarkOpacity: number;
  watermarkAngle: number;
  watermarkFontSize: number;
  watermarkColorHex: string;
}

export interface SignaturePlacement {
  pageIndex: number;
  pngBytes: Uint8Array;
  /** Normalized 0..1 from left edge */
  xRatio: number;
  /** Normalized 0..1 from top edge */
  yRatio: number;
  /** Normalized width ratio relative to page width */
  widthRatio: number;
  /** Aspect ratio (height / width) of the signature image */
  aspectRatio: number;
}

export interface PdfProtectOptions {
  userPassword: string;
  ownerPassword?: string;
  allowPrinting: boolean;
  allowCopying: boolean;
  allowModifying: boolean;
}
