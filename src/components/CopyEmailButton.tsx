"use client";

import { useState } from "react";
import { IconCopy } from "@/components/BrandMark";

export function CopyEmailButton({ email }: { email: string }) {
  const [status, setStatus] = useState<"idle" | "copied" | "error">("idle");

  const handleCopy = async () => {
    if (typeof navigator === "undefined" || !navigator.clipboard) {
      setStatus("error");
      return;
    }
    try {
      await navigator.clipboard.writeText(email);
      setStatus("copied");
      window.setTimeout(() => setStatus("idle"), 1800);
    } catch {
      setStatus("error");
    }
  };

  return (
    <span className="inline-flex items-center gap-2">
      <button
        type="button"
        onClick={() => {
          void handleCopy();
        }}
        className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--card)] px-2.5 py-1 text-[11px] text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--panel)]"
      >
        <IconCopy className="h-3 w-3" />
        <span>
          {status === "copied"
            ? "Copied"
            : status === "error"
              ? "Copy failed"
              : "Copy email"}
        </span>
      </button>
    </span>
  );
}
