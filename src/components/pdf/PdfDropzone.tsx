"use client";

import { useRef, useState } from "react";
import { IconUploadGrid } from "@/components/BrandMark";

interface PdfDropzoneProps {
  accept: string;
  multiple?: boolean;
  label: string;
  hint: string;
  buttonLabel?: string;
  onFiles: (files: File[]) => void;
}

export function PdfDropzone({
  accept,
  multiple = false,
  label,
  hint,
  buttonLabel = "Choose File",
  onFiles,
}: PdfDropzoneProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);

  const emitFiles = (list: FileList | null) => {
    if (!list || list.length === 0) return;
    const all = Array.from(list);
    const first = all[0];
    if (!first) return;
    onFiles(multiple ? all : [first]);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={(event) => {
        event.preventDefault();
        setDragging(false);
        emitFiles(event.dataTransfer.files);
      }}
      className={`rounded-[4px] border border-dashed p-6 text-center transition-colors sm:p-8 ${
        dragging
          ? "border-[var(--highlight)] bg-[var(--highlight-soft)]"
          : "border-[var(--rule-strong)] bg-[var(--paper)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
      }`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        multiple={multiple}
        className="sr-only"
        onChange={(event) => {
          emitFiles(event.target.files);
          event.target.value = "";
        }}
      />

      <div className="mx-auto flex max-w-md flex-col items-center gap-3">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] text-[var(--ink)]">
          <IconUploadGrid className="h-5 w-5" />
        </span>
        <div className="space-y-1">
          <p className="font-sans text-sm font-medium text-[var(--ink)]">{label}</p>
          <p className="font-mono text-[11px] font-medium text-[var(--muted-ink)]">{hint}</p>
        </div>
        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="dittoh-btn border border-[var(--ink)] bg-[var(--ink)] px-4 py-2 font-mono text-xs text-[var(--paper)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[var(--pure-white)]"
        >
          {buttonLabel}
        </button>
      </div>
    </div>
  );
}
