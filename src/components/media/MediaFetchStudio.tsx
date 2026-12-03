"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useMemo, useState } from "react";
import { StudioShell } from "@/components/StudioShell";
import {
  validateSocialMediaUrl,
  validateWorkerEndpointUrl,
  type SupportedMediaPlatform,
} from "@/lib/media/media-fetch-validation";

type FetchMode = "mp4-1080" | "mp4-720" | "mp3";

interface PickerEntry {
  type: string;
  url: string;
  label: string;
}

interface FetchResult {
  platform: SupportedMediaPlatform;
  status: string;
  downloadUrl?: string;
  filename?: string;
  items?: PickerEntry[];
}

const DOCKER_SNIPPET = `docker run -d --name dittoh-media-worker -p 9000:9000 \\
  -e API_URL=https://your-worker.example.com \\
  ghcr.io/imputnet/cobalt:latest`;

const PLATFORM_LABELS: Record<SupportedMediaPlatform, string> = {
  youtube: "YouTube",
  x: "X / Twitter",
  instagram: "Instagram",
};

function MediaFetchInner() {
  const searchParams = useSearchParams();
  const initialParam = searchParams.get("url") ?? "";

  const [url, setUrl] = useState(initialParam);
  const [mode, setMode] = useState<FetchMode>("mp4-1080");
  const [attestation, setAttestation] = useState(false);
  const [showWorkerConfig, setShowWorkerConfig] = useState(false);
  const [customWorkerUrl, setCustomWorkerUrl] = useState("");
  const [isFetching, setIsFetching] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [result, setResult] = useState<FetchResult | null>(null);
  const [copiedDocker, setCopiedDocker] = useState(false);

  const urlCheck = useMemo(() => {
    if (!url.trim()) return null;
    return validateSocialMediaUrl(url);
  }, [url]);

  const customWorkerValid = useMemo(() => {
    if (!customWorkerUrl.trim()) return true;
    return validateWorkerEndpointUrl(customWorkerUrl) !== null;
  }, [customWorkerUrl]);

  const canSubmit =
    Boolean(urlCheck?.ok) && attestation && customWorkerValid && !isFetching;

  const handleFetch = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!canSubmit) return;

    setIsFetching(true);
    setErrorMsg(null);
    setErrorCode(null);
    setResult(null);

    try {
      const response = await fetch("/api/media-fetch", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: url.trim(),
          mode,
          attestation: true,
          ...(customWorkerUrl.trim()
            ? { customWorkerUrl: customWorkerUrl.trim() }
            : {}),
        }),
      });

      const payload = (await response.json().catch(() => null)) as {
        ok?: boolean;
        code?: string;
        error?: string;
        platform?: SupportedMediaPlatform;
        status?: string;
        downloadUrl?: string;
        filename?: string;
        items?: PickerEntry[];
      } | null;

      if (!response.ok || !payload?.ok) {
        setErrorCode(payload?.code ?? "REQUEST_FAILED");
        setErrorMsg(
          payload?.error ??
            `Fetch failed with HTTP ${response.status}. Check your URL and worker configuration.`
        );
        if (payload?.code === "WORKER_NOT_CONFIGURED") {
          setShowWorkerConfig(true);
        }
        return;
      }

      setResult({
        platform: payload.platform ?? "youtube",
        status: payload.status ?? "tunnel",
        downloadUrl: payload.downloadUrl,
        filename: payload.filename,
        items: payload.items,
      });
    } catch {
      setErrorCode("NETWORK_OFFLINE");
      setErrorMsg(
        "Network request failed. Social Media Fetch requires an active internet connection."
      );
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <StudioShell
      toolId="social-downloader"
      sectionLabel="Media"
      sectionHref="/tools"
      title="Social Media Fetch (MP4 / MP3)"
      description="Fetch public YouTube, X, or Instagram clips as MP4 or MP3 through a stateless, ephemeral worker with zero server file storage."
      executionMode="network-assist"
    >
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left: Request Form */}
        <div className="space-y-5 lg:col-span-7">
          <div className="rounded-[2px] border border-[#d71921] bg-[#f4f4f4] p-4">
            <div className="flex items-start gap-3">
              <span
                className="mt-1 inline-block h-2 w-2 shrink-0 bg-[#d71921]"
                aria-hidden="true"
              />
              <div className="space-y-1 text-xs leading-relaxed text-[#000000]">
                <p className="font-mono text-[11px] uppercase tracking-wider text-[#d71921]">
                  Explicit Network-Assist Tool
                </p>
                <p className="text-[#525252]">
                  Unlike Dittoh&apos;s offline local studios, fetching a remote
                  social link requires an outbound network call to an isolated
                  media worker. Dittoh never logs URLs and never stores media on
                  disk.
                </p>
              </div>
            </div>
          </div>

          <form
            onSubmit={(event) => void handleFetch(event)}
            className="space-y-5 rounded-[2px] border border-[#000000] bg-[#ffffff] p-5"
          >
            {/* URL Input */}
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="media-fetch-url"
                  className="font-mono text-[11px] uppercase tracking-wider text-[#000000]"
                >
                  Public Video URL
                </label>
                {urlCheck && urlCheck.ok && (
                  <span className="border border-[#000000] bg-[#000000] px-2 py-0.5 font-mono text-[10px] uppercase text-[#ffffff]">
                    {PLATFORM_LABELS[urlCheck.platform]}
                  </span>
                )}
              </div>
              <input
                id="media-fetch-url"
                type="url"
                value={url}
                onChange={(event) => {
                  setUrl(event.target.value);
                  setErrorMsg(null);
                  setErrorCode(null);
                }}
                placeholder="https://www.youtube.com/watch?v=... or https://x.com/... or https://instagram.com/reel/..."
                className="w-full rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] px-3.5 py-2.5 font-mono text-xs text-[#000000] placeholder:text-[#737373] focus:border-[#000000] focus:bg-[#ffffff] focus:outline-none"
              />
              {urlCheck && !urlCheck.ok && (
                <p className="font-mono text-[11px] text-[#d71921]">
                  {urlCheck.error}
                </p>
              )}
              {!urlCheck && (
                <p className="font-mono text-[11px] text-[#525252]">
                  Allowlisted HTTPS domains only: youtube.com, youtu.be, x.com,
                  twitter.com, instagram.com.
                </p>
              )}
            </div>

            {/* Format Selector */}
            <div className="space-y-2">
              <span className="block font-mono text-[11px] uppercase tracking-wider text-[#000000]">
                Output Format
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(
                  [
                    { id: "mp4-1080", label: "MP4 1080p", sub: "Best HD video" },
                    { id: "mp4-720", label: "MP4 720p", sub: "Compact video" },
                    { id: "mp3", label: "MP3 Audio", sub: "Audio only" },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`rounded-[2px] border p-3 text-left transition-colors ${
                      mode === opt.id
                        ? "border-[#000000] bg-[#000000] text-[#ffffff]"
                        : "border-[#d4d4d4] bg-[#ffffff] text-[#000000] hover:border-[#000000]"
                    }`}
                  >
                    <span className="block font-mono text-xs font-medium">
                      {opt.label}
                    </span>
                    <span
                      className={`mt-0.5 block text-[11px] ${
                        mode === opt.id ? "text-[#d4d4d4]" : "text-[#525252]"
                      }`}
                    >
                      {opt.sub}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Rights Attestation */}
            <label className="flex cursor-pointer items-start gap-3 rounded-[2px] border border-[#e5e5e5] bg-[#f4f4f4] p-3.5">
              <input
                type="checkbox"
                checked={attestation}
                onChange={(event) => setAttestation(event.target.checked)}
                className="mt-0.5 h-4 w-4 accent-[#000000]"
              />
              <span className="text-xs leading-relaxed text-[#000000]">
                I confirm I own the rights to this content, have permission from
                the creator, or am saving a permitted personal archive copy.
              </span>
            </label>

            {/* Advanced: Self-hosted Worker Endpoint */}
            <div className="border-t border-[#e5e5e5] pt-4">
              <button
                type="button"
                onClick={() => setShowWorkerConfig((prev) => !prev)}
                className="font-mono text-[11px] uppercase tracking-wider text-[#525252] underline hover:text-[#000000]"
              >
                {showWorkerConfig
                  ? "Hide Self-Hosted Worker Settings"
                  : "Advanced: Bring Your Own Worker URL (Cobalt-Compatible)"}
              </button>

              {showWorkerConfig && (
                <div className="mt-3 space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-4">
                  <div className="space-y-1.5">
                    <label
                      htmlFor="custom-worker-url"
                      className="block font-mono text-[11px] uppercase tracking-wider text-[#000000]"
                    >
                      Custom HTTPS Worker URL (Optional)
                    </label>
                    <input
                      id="custom-worker-url"
                      type="url"
                      value={customWorkerUrl}
                      onChange={(event) => setCustomWorkerUrl(event.target.value)}
                      placeholder="https://media-worker.yourdomain.com"
                      className="w-full rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000] placeholder:text-[#737373] focus:border-[#000000] focus:outline-none"
                    />
                    {!customWorkerValid && (
                      <p className="font-mono text-[11px] text-[#d71921]">
                        Enter a valid public https:// URL (private IPs and
                        localhost are blocked).
                      </p>
                    )}
                  </div>

                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#525252]">
                        Self-Host With Docker (1 Command)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          void navigator.clipboard?.writeText(DOCKER_SNIPPET);
                          setCopiedDocker(true);
                          window.setTimeout(() => setCopiedDocker(false), 1500);
                        }}
                        className="border border-[#000000] bg-[#ffffff] px-2 py-0.5 font-mono text-[10px] text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                      >
                        {copiedDocker ? "Copied" : "Copy Docker Cmd"}
                      </button>
                    </div>
                    <pre className="overflow-x-auto rounded-[2px] border border-[#d4d4d4] bg-[#000000] p-3 font-mono text-[11px] text-[#ffffff]">
                      {DOCKER_SNIPPET}
                    </pre>
                    <p className="text-[11px] text-[#525252]">
                      For team deployments, set{" "}
                      <code className="bg-[#ffffff] px-1 py-0.5 text-[#000000]">
                        DITTOH_MEDIA_WORKER_URL
                      </code>{" "}
                      (and optional{" "}
                      <code className="bg-[#ffffff] px-1 py-0.5 text-[#000000]">
                        DITTOH_MEDIA_WORKER_TOKEN
                      </code>
                      ) in Vercel Environment Variables.
                    </p>
                  </div>
                </div>
              )}
            </div>

            <button
              type="submit"
              disabled={!canSubmit}
              className={`dittoh-btn w-full border px-4 py-3 font-mono text-xs uppercase tracking-wider ${
                canSubmit
                  ? "border-[#000000] bg-[#000000] text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                  : "cursor-not-allowed border-[#d4d4d4] bg-[#f4f4f4] text-[#737373]"
              }`}
            >
              {isFetching ? "Requesting Stream..." : `Fetch ${mode.toUpperCase()}`}
            </button>
          </form>

          {/* Error Banner */}
          {errorMsg && (
            <div
              role="alert"
              className="space-y-2 rounded-[2px] border border-[#d71921] bg-[#ffffff] p-4"
            >
              <div className="flex items-center justify-between gap-2 font-mono text-[11px] uppercase tracking-wider text-[#d71921]">
                <span>Fetch Notice</span>
                {errorCode && <span>{errorCode}</span>}
              </div>
              <p className="text-xs leading-relaxed text-[#000000]">{errorMsg}</p>
            </div>
          )}

          {/* Download Result */}
          {result && (
            <div className="space-y-4 rounded-[2px] border border-[#000000] bg-[#f4f4f4] p-5">
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-[11px] uppercase tracking-wider text-[#000000]">
                  Stream Ready ({PLATFORM_LABELS[result.platform]})
                </span>
                <span className="border border-[#000000] bg-[#ffffff] px-2 py-0.5 font-mono text-[10px] uppercase">
                  {result.status}
                </span>
              </div>

              {result.downloadUrl && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-3.5">
                  <span className="truncate font-mono text-xs text-[#000000]">
                    {result.filename ?? "media-download"}
                  </span>
                  <a
                    href={result.downloadUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    download={result.filename}
                    className="dittoh-btn border border-[#000000] bg-[#000000] px-4 py-2 font-mono text-xs text-[#ffffff] hover:border-[#d71921] hover:bg-[#d71921]"
                  >
                    Download File -&gt;
                  </a>
                </div>
              )}

              {result.items && result.items.length > 0 && (
                <div className="space-y-2">
                  <p className="font-mono text-[11px] text-[#525252]">
                    Multiple media items detected ({result.items.length}):
                  </p>
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {result.items.map((item, idx) => (
                      <a
                        key={`${item.url}-${idx}`}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="flex items-center justify-between rounded-[2px] border border-[#000000] bg-[#ffffff] px-3 py-2 font-mono text-xs text-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                      >
                        <span>{item.label}</span>
                        <span aria-hidden="true">-&gt;</span>
                      </a>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Security Model & Local Post-Processing Handoff */}
        <aside className="space-y-5 lg:col-span-5">
          <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-5">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#000000]">
              Security &amp; Privacy Boundaries
            </h2>
            <ul className="space-y-2.5 text-xs leading-relaxed text-[#525252]">
              <li className="flex items-start gap-2">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-[#000000]" />
                <span>
                  <strong className="text-[#000000]">Strict SSRF Allowlist:</strong>{" "}
                  Only public HTTPS URLs on YouTube, X/Twitter, and Instagram are
                  accepted. Localhost, private IPs, and embedded credentials are
                  blocked.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-[#000000]" />
                <span>
                  <strong className="text-[#000000]">Zero Persistence:</strong>{" "}
                  The API proxy streams back a temporary download URL from your
                  worker and stores zero video files, history, or request logs.
                </span>
              </li>
              <li className="flex items-start gap-2">
                <span className="mt-1.5 inline-block h-1.5 w-1.5 shrink-0 bg-[#000000]" />
                <span>
                  <strong className="text-[#000000]">Rate-Limited Proxy:</strong>{" "}
                  Protected against automated scraping abuse (20 requests/min per
                  hashed IP) with a 15-second upstream timeout.
                </span>
              </li>
            </ul>
          </div>

          <div className="space-y-3 rounded-[2px] border border-[#d4d4d4] bg-[#ffffff] p-5">
            <h2 className="font-mono text-xs uppercase tracking-wider text-[#000000]">
              Edit Locally After Saving
            </h2>
            <p className="text-xs leading-relaxed text-[#525252]">
              Once saved to your device, drop your MP4 or MP3 straight into
              Dittoh&apos;s 100% offline local studios:
            </p>
            <div className="grid grid-cols-1 gap-2">
              {[
                {
                  href: "/studio/video/captions",
                  title: "Video Captions & Burn-In",
                  sub: "Auto-time subtitles and burn kinetic captions offline",
                },
                {
                  href: "/studio/video/compress",
                  title: "Video Compressor (Target MB)",
                  sub: "Shrink clips to fit Discord 10 MB or WhatsApp 16 MB",
                },
                {
                  href: "/studio/video/trim",
                  title: "Video Trimmer, Reframer & GIF",
                  sub: "Cut clips, reframe 9:16 Reels, or export GIFs",
                },
                {
                  href: "/studio/audio/studio",
                  title: "Audio Extractor & LUFS Studio",
                  sub: "Inspect waveform, trim with fades, normalize to -14 LUFS",
                },
              ].map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="group flex items-center justify-between gap-2 rounded-[2px] border border-[#d4d4d4] bg-[#f4f4f4] p-3 transition-colors hover:border-[#000000] hover:bg-[#000000] hover:text-[#ffffff]"
                >
                  <div>
                    <span className="block font-sans text-xs font-medium">
                      {item.title}
                    </span>
                    <span className="block text-[11px] opacity-75">
                      {item.sub}
                    </span>
                  </div>
                  <span className="font-mono text-xs">-&gt;</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>
    </StudioShell>
  );
}

export function MediaFetchStudio() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-6xl px-4 py-12 font-mono text-xs text-[#525252]">
          Loading Social Media Fetch studio...
        </div>
      }
    >
      <MediaFetchInner />
    </Suspense>
  );
}
