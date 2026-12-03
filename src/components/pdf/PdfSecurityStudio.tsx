"use client";

import { useEffect, useState } from "react";
import { HandoffBar, StudioShell } from "@/components/StudioShell";
import { PdfDropzone } from "@/components/pdf/PdfDropzone";
import { triggerPdfBytesDownload } from "@/lib/pdf/browser-utils";
import {
  formatBytes,
  protectPdfBuffer,
  sanitizePdfStem,
  unlockPdfBuffer,
} from "@/lib/pdf/pdf-operations";
import { consumeHandoffFiles } from "@/lib/tools/artifact-handoff";
import { getToolById } from "@/lib/tools/registry";

export function PdfSecurityStudio() {
  const [tab, setTab] = useState<"protect" | "unlock">("protect");
  const [pdfFile, setPdfFile] = useState<File | null>(null);
  const [pdfBytes, setPdfBytes] = useState<Uint8Array | null>(null);

  const [userPassword, setUserPassword] = useState("");
  const [ownerPassword, setOwnerPassword] = useState("");
  const [unlockPassword, setUnlockPassword] = useState("");
  const [showPasswords, setShowPasswords] = useState(false);

  const [allowPrinting, setAllowPrinting] = useState(true);
  const [allowCopying, setAllowCopying] = useState(false);
  const [allowModifying, setAllowModifying] = useState(false);

  const [isWorking, setIsWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [unlockedFile, setUnlockedFile] = useState<File | null>(null);

  const loadFile = async (files: File[]) => {
    const first = files.find(
      (f) => f.type === "application/pdf" || f.name.toLowerCase().endsWith(".pdf")
    );
    if (!first) {
      setError("Please select a .pdf file.");
      return;
    }
    setError(null);
    setNotice(null);
    setUnlockedFile(null);
    const bytes = new Uint8Array(await first.arrayBuffer());
    setPdfFile(first);
    setPdfBytes(bytes);
  };

  useEffect(() => {
    let active = true;
    const check = async () => {
      const staged = consumeHandoffFiles("pdf-security");
      if (active && staged.length > 0) {
        await loadFile(staged);
      }
    };
    void check();
    return () => {
      active = false;
    };
  }, []);

  const handleProtect = async () => {
    if (!pdfBytes || !pdfFile) return;
    if (!userPassword.trim()) {
      setError("Enter a password to encrypt this PDF.");
      return;
    }
    setIsWorking(true);
    setError(null);
    setNotice(null);
    try {
      const encrypted = await protectPdfBuffer(pdfBytes, {
        userPassword,
        ownerPassword: ownerPassword.trim() || undefined,
        allowPrinting,
        allowCopying,
        allowModifying,
      });
      const outName = `${sanitizePdfStem(pdfFile.name, "dittoh")}-protected.pdf`;
      triggerPdfBytesDownload(encrypted, outName);
      setNotice(
        `Encrypted with AES-256 and saved ${outName} (${formatBytes(encrypted.byteLength)}).`
      );
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not encrypt this PDF."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handleUnlock = async () => {
    if (!pdfBytes || !pdfFile) return;
    if (!unlockPassword) {
      setError("Enter the current PDF password to unlock it.");
      return;
    }
    setIsWorking(true);
    setError(null);
    setNotice(null);
    try {
      const decrypted = await unlockPdfBuffer(pdfBytes, unlockPassword);
      const outName = `${sanitizePdfStem(pdfFile.name, "dittoh")}-unlocked.pdf`;
      const saved = triggerPdfBytesDownload(decrypted, outName);
      setUnlockedFile(saved);
      setNotice(
        `Unlocked locally and saved ${outName} (${formatBytes(decrypted.byteLength)}).`
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Incorrect password or unsupported encryption handler."
      );
    } finally {
      setIsWorking(false);
    }
  };

  const handoffTargets = ["pdf-organize", "pdf-compress", "pdf-to-image"]
    .map((id) => getToolById(id))
    .filter((t): t is NonNullable<typeof t> => Boolean(t));

  return (
    <StudioShell
      toolId="pdf-security"
      sectionLabel="PDF Studio"
      sectionHref="/studio/pdf"
      title="PDF Protect & Unlock"
      description="Encrypt PDFs locally with AES-256 password security, or remove encryption from a PDF using your password."
      showPdfNav
    >
      <div className="mx-auto max-w-2xl space-y-6">
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            onClick={() => {
              setTab("protect");
              setError(null);
              setNotice(null);
            }}
            className={`dittoh-btn border px-4 py-3 font-mono text-xs ${
              tab === "protect"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
            }`}
          >
            Lock &amp; Encrypt (AES-256)
          </button>
          <button
            type="button"
            onClick={() => {
              setTab("unlock");
              setError(null);
              setNotice(null);
            }}
            className={`dittoh-btn border px-4 py-3 font-mono text-xs ${
              tab === "unlock"
                ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
            }`}
          >
            Unlock PDF
          </button>
        </div>

        <PdfDropzone
          accept="application/pdf,.pdf"
          label={
            pdfFile
              ? `Loaded: ${pdfFile.name} (${formatBytes(pdfFile.size)})`
              : tab === "protect"
                ? "Drop a PDF file to password-protect locally"
                : "Drop a locked PDF file to unlock locally"
          }
          hint="Passwords and documents never leave your browser"
          buttonLabel={pdfFile ? "Replace PDF" : "Choose PDF"}
          onFiles={(files) => void loadFile(files)}
        />

        <div className="space-y-4 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
          {tab === "protect" ? (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="pdf-user-pass"
                  className="block font-mono text-xs text-[#000000]"
                >
                  Open password (required to view PDF)
                </label>
                <input
                  id="pdf-user-pass"
                  type={showPasswords ? "text" : "password"}
                  value={userPassword}
                  onChange={(e) => setUserPassword(e.target.value)}
                  placeholder="Enter strong password"
                  className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="pdf-owner-pass"
                  className="block font-mono text-xs text-[#525252]"
                >
                  Owner password (optional, defaults to open password)
                </label>
                <input
                  id="pdf-owner-pass"
                  type={showPasswords ? "text" : "password"}
                  value={ownerPassword}
                  onChange={(e) => setOwnerPassword(e.target.value)}
                  placeholder="Optional admin permissions password"
                  className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs focus:border-[#000000] focus:outline-none"
                />
              </div>

              <div className="space-y-2 border-t border-[#e5e5e5] pt-3">
                <span className="block font-mono text-[11px] uppercase text-[#525252]">
                  Reader Permissions
                </span>
                <label className="flex cursor-pointer items-center justify-between font-mono text-xs">
                  <span>Allow printing (high resolution)</span>
                  <input
                    type="checkbox"
                    checked={allowPrinting}
                    onChange={(e) => setAllowPrinting(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between font-mono text-xs">
                  <span>Allow copying text &amp; graphics</span>
                  <input
                    type="checkbox"
                    checked={allowCopying}
                    onChange={(e) => setAllowCopying(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>
                <label className="flex cursor-pointer items-center justify-between font-mono text-xs">
                  <span>Allow editing &amp; annotating</span>
                  <input
                    type="checkbox"
                    checked={allowModifying}
                    onChange={(e) => setAllowModifying(e.target.checked)}
                    className="h-4 w-4 accent-[#d71921]"
                  />
                </label>
              </div>

              <label className="flex cursor-pointer items-center gap-2 font-mono text-[11px] text-[#525252]">
                <input
                  type="checkbox"
                  checked={showPasswords}
                  onChange={(e) => setShowPasswords(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#000000]"
                />
                <span>Show passwords</span>
              </label>

              <button
                type="button"
                disabled={!pdfBytes || !userPassword.trim() || isWorking}
                onClick={() => void handleProtect()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                {isWorking ? "Encrypting locally..." : "Encrypt & Download PDF"}
              </button>
            </>
          ) : (
            <>
              <div className="space-y-1.5">
                <label
                  htmlFor="pdf-unlock-pass"
                  className="block font-mono text-xs text-[#000000]"
                >
                  Current PDF password
                </label>
                <input
                  id="pdf-unlock-pass"
                  type={showPasswords ? "text" : "password"}
                  value={unlockPassword}
                  onChange={(e) => setUnlockPassword(e.target.value)}
                  placeholder="Enter password to decrypt"
                  className="w-full border border-[#d4d4d4] px-3 py-2 font-mono text-xs focus:border-[#000000] focus:outline-none"
                />
              </div>

              <label className="flex cursor-pointer items-center gap-2 font-mono text-[11px] text-[#525252]">
                <input
                  type="checkbox"
                  checked={showPasswords}
                  onChange={(e) => setShowPasswords(e.target.checked)}
                  className="h-3.5 w-3.5 accent-[#000000]"
                />
                <span>Show password</span>
              </label>

              <button
                type="button"
                disabled={!pdfBytes || !unlockPassword || isWorking}
                onClick={() => void handleUnlock()}
                className="dittoh-btn w-full border border-[#000000] bg-[#000000] px-4 py-3 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921] disabled:opacity-45"
              >
                {isWorking ? "Unlocking locally..." : "Unlock & Download PDF"}
              </button>
            </>
          )}

          {error && (
            <p className="border border-[#d71921] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#d71921]">
              {error}
            </p>
          )}
          {notice && (
            <p className="border border-[#000000] bg-[#f4f4f4] p-2.5 font-mono text-xs text-[#000000]">
              {notice}
            </p>
          )}
        </div>

        {unlockedFile && (
          <HandoffBar
            files={[unlockedFile]}
            sourceToolId="pdf-security"
            targets={handoffTargets}
          />
        )}
      </div>
    </StudioShell>
  );
}
