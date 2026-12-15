"use client";

import { AnimatePresence, motion } from "motion/react";
import { useEffect, useId, useRef } from "react";
import { IconCloseCross } from "@/components/BrandMark";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: string;
  confirmLabel?: string;
  cancelLabel?: string;
  destructive?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = "Confirm",
  cancelLabel = "Cancel",
  destructive = true,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const titleId = useId();
  const descriptionId = useId();
  const cancelBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    if (!open) {
      return;
    }

    cancelBtnRef.current?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [onCancel, open]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          onClick={onCancel}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#18191b]/55 p-4 backdrop-blur-[2px]"
        >
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            aria-describedby={descriptionId}
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 8, scale: 0.98 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            onClick={(e) => e.stopPropagation()}
            className="dittoh-shadow-lg w-full max-w-md rounded-[4px] border border-[var(--rule-strong)] bg-[var(--card)] p-5 text-[var(--ink)] sm:p-6"
          >
            <div className="flex items-start justify-between gap-3 border-b border-[var(--rule)] pb-3.5">
              <div>
                <p className="font-mono text-[11px] font-semibold uppercase tracking-[0.16em] text-[var(--highlight)]">
                  Confirm action
                </p>
                <h2
                  id={titleId}
                  className="mt-1 font-display text-xl font-bold tracking-tight text-[var(--ink)]"
                >
                  {title}
                </h2>
              </div>
              <button
                type="button"
                onClick={onCancel}
                aria-label="Close confirmation dialog"
                className="dittoh-btn border border-[var(--rule-strong)] bg-[var(--paper)] p-1.5 text-[var(--ink)] hover:border-[var(--ink)]"
              >
                <IconCloseCross className="h-3.5 w-3.5" />
              </button>
            </div>

            <p
              id={descriptionId}
              className="mt-4 text-sm leading-relaxed text-[var(--muted-ink)]"
            >
              {description}
            </p>

            <div className="mt-6 flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
              <button
                ref={cancelBtnRef}
                type="button"
                onClick={onCancel}
                className="dittoh-btn min-h-[42px] border border-[var(--rule-strong)] bg-[var(--paper)] px-4 py-2.5 text-xs text-[var(--ink)] hover:border-[var(--ink)] hover:bg-[var(--subtle)]"
              >
                {cancelLabel}
              </button>
              <button
                type="button"
                onClick={onConfirm}
                className={`dittoh-btn min-h-[42px] border px-5 py-2.5 text-xs ${
                  destructive
                    ? "dittoh-shadow-accent border-[var(--highlight)] bg-[var(--highlight)] text-[var(--pure-white)] hover:opacity-90"
                    : "border-[var(--ink)] bg-[var(--ink)] text-[var(--paper)] hover:border-[var(--highlight)] hover:bg-[var(--highlight)] hover:text-[var(--pure-white)]"
                }`}
              >
                {confirmLabel}
              </button>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
