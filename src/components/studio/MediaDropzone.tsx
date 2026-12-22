"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { IconCloseCross, IconUploadGrid } from "@/components/BrandMark";
import type { AspectCropPreset, ImageFramingState } from "@/lib/ascii/types";
import {
  extractMediaFileFromClipboardData,
  normalizeClipboardMediaFile,
  readImageFromAsyncClipboard,
} from "@/lib/media/clipboard";
import type { ProceduralSampleVariant } from "@/lib/media/sample-assets";
import {
  DEFAULT_IMAGE_FRAMING,
  isDefaultFraming,
} from "@/lib/media/transform";
import type { DecodedImagePayload } from "@/lib/media/types";
import { buildAcceptAttribute } from "@/lib/media/validation";

interface MediaDropzoneProps {
  maxImageSizeMb: number;
  enabledRawFormats: readonly string[];
  disabled?: boolean;
  fileName: string | null;
  fileSizeBytes: number | null;
  decoded: DecodedImagePayload | null;
  framing?: ImageFramingState;
  onFileSelected: (file: File) => void;
  onSampleSelected: (variant: ProceduralSampleVariant) => void;
  onRotateCw?: () => void;
  onToggleFlipH?: () => void;
  onAspectCropChange?: (crop: AspectCropPreset) => void;
  onResetFraming?: () => void;
  onClear: () => void;
}

const CROP_PRESETS: ReadonlyArray<{ id: AspectCropPreset; label: string }> = [
  { id: "original", label: "Original" },
  { id: "1:1", label: "1:1" },
  { id: "4:5", label: "4:5" },
  { id: "16:9", label: "16:9" },
  { id: "9:16", label: "9:16" },
];

function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} KB`;
}

export function MediaDropzone({
  maxImageSizeMb,
  enabledRawFormats,
  disabled = false,
  fileName,
  fileSizeBytes,
  decoded,
  framing = DEFAULT_IMAGE_FRAMING,
  onFileSelected,
  onSampleSelected,
  onRotateCw,
  onToggleFlipH,
  onAspectCropChange,
  onResetFraming,
  onClear,
}: MediaDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isDragging, setIsDragging] = useState(false);
  const [pasteNotice, setPasteNotice] = useState<string | null>(null);
  const [pasteError, setPasteError] = useState<string | null>(null);
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const lastPasteHandledAtRef = useRef<number>(0);

  const acceptValue = buildAcceptAttribute(enabledRawFormats);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraActive(false);
  }, []);

  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, [stopCamera]);

  const startCamera = async () => {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== "function"
    ) {
      setCameraError(
        "Camera access is unavailable in this browser. Choose or paste a photo instead."
      );
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "user", width: { ideal: 1280 }, height: { ideal: 960 } },
        audio: false,
      });
      streamRef.current = stream;
      setCameraActive(true);
      window.requestAnimationFrame(() => {
        if (videoRef.current && streamRef.current) {
          videoRef.current.srcObject = streamRef.current;
          void videoRef.current.play();
        }
      });
    } catch {
      setCameraError(
        "Camera permission was denied or no camera was detected on this device."
      );
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || video.videoWidth <= 0 || video.videoHeight <= 0) {
      setCameraError("Camera feed is still warming up. Try capturing again.");
      return;
    }
    const canvas = document.createElement("canvas");
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      setCameraError("Could not capture frame from camera.");
      return;
    }
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    stopCamera();
    canvas.toBlob((blob) => {
      canvas.width = 0;
      canvas.height = 0;
      if (!blob) {
        setCameraError("Could not encode camera snapshot.");
        return;
      }
      const file = new File([blob], "dittoh-camera-snapshot.png", {
        type: "image/png",
      });
      onFileSelected(file);
    }, "image/png");
  };

  const handleFiles = (files: FileList | null) => {
    const file = files?.[0];
    if (!file || disabled) {
      return;
    }
    stopCamera();
    onFileSelected(file);
  };

  const handlePasteFromButton = useCallback(async () => {
    if (disabled) {
      return;
    }
    setPasteError(null);
    setCameraError(null);
    const result = await readImageFromAsyncClipboard();
    if (!result.ok) {
      setPasteError(result.message);
      return;
    }
    stopCamera();
    setPasteNotice(`Pasted ${result.file.name} from clipboard.`);
    onFileSelected(result.file);
    window.setTimeout(() => setPasteNotice(null), 2600);
  }, [disabled, onFileSelected, stopCamera]);

  // Global Cmd+V / Ctrl+V clipboard paste on Step 1 (Safari, Chrome, Firefox, and Finder files)
  useEffect(() => {
    if (disabled) {
      return;
    }

    const isEditableTarget = (target: EventTarget | null): boolean => {
      const el = target as HTMLElement | null;
      return Boolean(
        el &&
          (el.tagName === "INPUT" ||
            el.tagName === "TEXTAREA" ||
            el.isContentEditable)
      );
    };

    const handlePaste = (event: ClipboardEvent) => {
      if (isEditableTarget(event.target)) {
        return;
      }

      const rawFile = extractMediaFileFromClipboardData(event.clipboardData);
      lastPasteHandledAtRef.current = Date.now();

      if (!rawFile) {
        setPasteError(
          "No image found in your clipboard. Copy a photo or screenshot first, or click Paste Image."
        );
        return;
      }

      event.preventDefault();
      setPasteError(null);
      void normalizeClipboardMediaFile(rawFile).then((normalized) => {
        stopCamera();
        setPasteNotice(`Pasted ${normalized.name} from clipboard.`);
        onFileSelected(normalized);
        window.setTimeout(() => setPasteNotice(null), 2600);
      });
    };

    // Safari on macOS often omits the `paste` event when focus is on non-editable page chrome.
    // Fallback to Async Clipboard API shortly after Cmd+V / Ctrl+V if `paste` did not fire.
    const handleKeyDown = (event: KeyboardEvent) => {
      if (
        isEditableTarget(event.target) ||
        event.altKey ||
        event.shiftKey ||
        !(event.metaKey || event.ctrlKey) ||
        event.key.toLowerCase() !== "v"
      ) {
        return;
      }

      const pressedAt = Date.now();
      window.setTimeout(() => {
        if (lastPasteHandledAtRef.current >= pressedAt) {
          return;
        }
        void handlePasteFromButton();
      }, 120);
    };

    document.addEventListener("paste", handlePaste, true);
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("paste", handlePaste, true);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [disabled, handlePasteFromButton, onFileSelected, stopCamera]);

  if (decoded && fileName) {
    const framingModified = !isDefaultFraming(framing);

    return (
      <div className="space-y-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2 font-mono text-xs text-[var(--muted-ink)]">
              <span className="inline-block h-2 w-2 bg-[var(--highlight)]" aria-hidden="true" />
              <span>{decoded.format.toUpperCase()}</span>
              {fileSizeBytes !== null && <span>{formatFileSize(fileSizeBytes)}</span>}
              <span>
                {decoded.width} x {decoded.height} px
              </span>
              {decoded.cameraModel && <span>{decoded.cameraModel}</span>}
            </div>
            <p className="mt-1.5 truncate font-sans text-base font-medium text-[var(--ink)]">
              {fileName}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-4 py-2.5 text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50"
            >
              Change Photo
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={onClear}
              aria-label="Remove selected photo"
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3.5 py-2.5 text-[var(--ink)] hover:border-[var(--highlight)] hover:text-[var(--highlight-ink)] disabled:opacity-50"
            >
              <IconCloseCross className="h-4 w-4" />
              <span>Remove</span>
            </button>
          </div>
        </div>

        {(onRotateCw || onToggleFlipH || onAspectCropChange) && (
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--rule)] pt-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] uppercase tracking-wider text-[var(--muted-ink)]">
                Frame
              </span>
              {onRotateCw && (
                <button
                  type="button"
                  disabled={disabled}
                  onClick={onRotateCw}
                  className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1.5 font-mono text-[11px] text-[var(--ink)] hover:border-[var(--ink)]"
                >
                  Rotate 90°{framing.rotationDeg > 0 ? ` (${framing.rotationDeg}°)` : ""}
                </button>
              )}
              {onToggleFlipH && (
                <button
                  type="button"
                  disabled={disabled}
                  aria-pressed={framing.flipHorizontal}
                  onClick={onToggleFlipH}
                  className={`dittoh-btn border px-2.5 py-1.5 font-mono text-[11px] ${
                    framing.flipHorizontal
                      ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                      : "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                  }`}
                >
                  Flip H
                </button>
              )}
            </div>

            {onAspectCropChange && (
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="mr-1 font-mono text-[11px] uppercase tracking-wider text-[var(--muted-ink)]">
                  Crop
                </span>
                {CROP_PRESETS.map((preset) => {
                  const active = framing.aspectCrop === preset.id;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      disabled={disabled}
                      aria-pressed={active}
                      onClick={() => onAspectCropChange(preset.id)}
                      className={`dittoh-btn border px-2.5 py-1 font-mono text-[11px] ${
                        active
                          ? "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)]"
                          : "border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)] hover:border-[var(--ink)]"
                      }`}
                    >
                      {preset.label}
                    </button>
                  );
                })}
                {framingModified && onResetFraming && (
                  <button
                    type="button"
                    disabled={disabled}
                    onClick={onResetFraming}
                    className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--panel)] px-2 py-1 font-mono text-[11px] text-[var(--highlight-ink)] hover:border-[var(--highlight)]"
                  >
                    Reset
                  </button>
                )}
              </div>
            )}
          </div>
        )}

        {pasteNotice && (
          <p role="status" className="font-mono text-xs text-[var(--muted-ink)]">
            {pasteNotice}
          </p>
        )}

        {pasteError && (
          <p
            role="alert"
            className="rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-3 py-2 text-xs text-[var(--highlight-ink)]"
          >
            {pasteError}
          </p>
        )}

        <input
          ref={inputRef}
          type="file"
          accept={acceptValue}
          disabled={disabled}
          onChange={(e) => {
            handleFiles(e.target.files);
            e.target.value = "";
          }}
          className="sr-only"
          aria-label="Choose a different photo"
        />
      </div>
    );
  }

  if (cameraActive) {
    return (
      <div className="space-y-4 rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-5 sm:p-6">
        <div className="flex items-center justify-between border-b border-[var(--rule)] pb-3">
          <div className="flex items-center gap-2 font-mono text-xs text-[var(--ink)]">
            <span className="inline-block h-2 w-2 bg-[var(--highlight)]" aria-hidden="true" />
            <span>LIVE CAMERA VIEWFINDER (ON-DEVICE)</span>
          </div>
          <button
            type="button"
            onClick={stopCamera}
            className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:border-[var(--ink)]"
          >
            Cancel
          </button>
        </div>

        <div className="overflow-hidden rounded-[2px] border border-[var(--rule)] bg-[#0a0a0a]">
          <video
            ref={videoRef}
            playsInline
            muted
            className="mx-auto max-h-[420px] w-full object-contain"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3">
          <p className="font-mono text-[11px] text-[var(--muted-ink)]">
            Camera closes immediately after capture. Nothing leaves your browser.
          </p>
          <button
            type="button"
            onClick={handleCapturePhoto}
            className="dittoh-btn dittoh-shadow-accent border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-6 py-3 text-xs text-[var(--pure-white)] hover:opacity-90"
          >
            Capture Photo
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      role="button"
      tabIndex={0}
      aria-disabled={disabled}
      aria-label="Choose, drop, or paste a photo"
      onClick={() => {
        if (!disabled) {
          inputRef.current?.click();
        }
      }}
      onKeyDown={(e) => {
        if (!disabled && (e.key === "Enter" || e.key === " ")) {
          e.preventDefault();
          inputRef.current?.click();
        }
      }}
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={(e) => {
        e.preventDefault();
        setIsDragging(false);
        handleFiles(e.dataTransfer.files);
      }}
      className={`rounded-[4px] border border-dashed px-6 py-12 text-center transition-colors sm:px-10 sm:py-16 ${
        isDragging
          ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
          : "border-[var(--rule-strong)] bg-[var(--card)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
      } ${disabled ? "cursor-wait opacity-70" : "cursor-pointer"}`}
    >
      <div className="mx-auto flex max-w-md flex-col items-center">
        <IconUploadGrid className="h-9 w-9 text-[var(--ink)]" />

        <h2 className="mt-5 font-display text-2xl text-[var(--ink)] sm:text-3xl">
          Drop or paste your photo
        </h2>
        <p className="mt-2.5 text-sm leading-relaxed text-[var(--muted-ink)]">
          Supports PNG, JPG, JPEG, WebP, HEIC, HEIF, and camera RAW files up to{" "}
          {maxImageSizeMb} MB. Your photo stays on your device.
        </p>

        <div
          className="mt-7 flex w-full flex-col items-center gap-4"
          onClick={(e) => e.stopPropagation()}
        >
          <div className="flex flex-wrap items-center justify-center gap-2.5">
            <button
              type="button"
              disabled={disabled}
              onClick={() => inputRef.current?.click()}
              className="dittoh-btn dittoh-shadow-accent min-h-[46px] border border-[var(--highlight-fill)] bg-[var(--highlight-fill)] px-7 py-3 text-xs text-[var(--pure-white)] hover:opacity-90 disabled:opacity-50"
            >
              Choose Photo
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void handlePasteFromButton()}
              className="dittoh-btn min-h-[46px] border border-[var(--rule-strong)] bg-[var(--panel)] px-5 py-3 text-xs text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--subtle)] disabled:opacity-50"
            >
              Paste Image
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => void startCamera()}
              className="dittoh-btn min-h-[46px] border border-[var(--rule-strong)] bg-[var(--card)] px-5 py-3 text-xs text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50"
            >
              Use Camera
            </button>
          </div>

          {(cameraError || pasteError) && (
            <p
              role="alert"
              className="rounded-[2px] border border-[var(--highlight)] bg-[var(--highlight-soft)] px-3 py-2 text-xs text-[var(--highlight-ink)]"
            >
              {cameraError ?? pasteError}
            </p>
          )}

          <p className="font-mono text-[11px] text-[var(--muted-ink)]">
            or press <kbd className="rounded-[2px] border border-[var(--rule-strong)] bg-[var(--panel)] px-1.5 py-0.5 text-[var(--ink)]">Cmd+V</kbd> /{" "}
            <kbd className="rounded-[2px] border border-[var(--rule-strong)] bg-[var(--panel)] px-1.5 py-0.5 text-[var(--ink)]">Ctrl+V</kbd> to paste from clipboard
          </p>

          <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
            <span className="font-mono text-[11px] text-[var(--muted-ink)]">
              No photo handy?
            </span>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSampleSelected("sphere")}
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50"
            >
              Try Sample Sphere
            </button>
            <button
              type="button"
              disabled={disabled}
              onClick={() => onSampleSelected("monolith")}
              className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-3 py-1.5 text-[11px] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)] disabled:opacity-50"
            >
              Try Sample Monolith
            </button>
          </div>
        </div>
      </div>

      <input
        ref={inputRef}
        type="file"
        accept={acceptValue}
        disabled={disabled}
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = "";
        }}
        className="sr-only"
        aria-label="Choose a photo file"
      />
    </div>
  );
}
