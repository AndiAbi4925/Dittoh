import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { parseBoundedJsonBody } from "@/lib/admin-api";
import {
  validateSocialMediaUrl,
  validateWorkerEndpointUrl,
} from "@/lib/media/media-fetch-validation";
import { checkRateLimit, extractClientIp, hashClientIp } from "@/lib/rate-limit";

const MEDIA_FETCH_RATE_LIMIT_PER_MIN = 20;
const UPSTREAM_TIMEOUT_MS = 15_000;

const mediaFetchRequestSchema = z.object({
  url: z.string().min(8).max(2048),
  mode: z.enum(["mp4-1080", "mp4-720", "mp3"]),
  attestation: z.literal(true),
  customWorkerUrl: z.string().max(512).optional(),
});

interface CobaltPickerItem {
  type?: string;
  url?: string;
  thumb?: string;
}

interface CobaltResponse {
  status?: string;
  url?: string;
  filename?: string;
  picker?: CobaltPickerItem[];
  error?: {
    code?: string;
    context?: Record<string, unknown>;
  };
}

function noStoreJson(
  payload: unknown,
  status: number,
  extraHeaders?: Record<string, string>
): NextResponse {
  return NextResponse.json(payload, {
    status,
    headers: {
      "Cache-Control": "no-store",
      ...extraHeaders,
    },
  });
}

function isSafeDownloadUrl(raw: unknown): raw is string {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > 4096) {
    return false;
  }
  try {
    const parsed = new URL(raw);
    return parsed.protocol === "https:" || parsed.protocol === "http:";
  } catch {
    return false;
  }
}

export async function POST(request: NextRequest): Promise<NextResponse> {
  const ipHash = hashClientIp(extractClientIp(request.headers));
  const rate = await checkRateLimit(
    `media-fetch:${ipHash}`,
    MEDIA_FETCH_RATE_LIMIT_PER_MIN,
    60_000
  );

  if (!rate.allowed) {
    return noStoreJson(
      {
        ok: false,
        code: "RATE_LIMITED",
        error: "Too many media fetch requests. Wait a moment and try again.",
      },
      429,
      {
        "Retry-After": String(rate.retryAfterSec),
        "X-RateLimit-Limit": String(rate.limit),
        "X-RateLimit-Remaining": "0",
      }
    );
  }

  const parsedBody = await parseBoundedJsonBody(request, 4096);
  if (!parsedBody.ok) {
    return parsedBody.response;
  }

  const validated = mediaFetchRequestSchema.safeParse(parsedBody.data);
  if (!validated.success) {
    return noStoreJson(
      {
        ok: false,
        code: "INVALID_REQUEST",
        error:
          "Provide a valid URL, export mode, and confirm rights attestation.",
      },
      400
    );
  }

  const { url, mode, customWorkerUrl } = validated.data;
  const urlCheck = validateSocialMediaUrl(url);
  if (!urlCheck.ok) {
    return noStoreJson(
      {
        ok: false,
        code: "INVALID_URL",
        error: urlCheck.error,
      },
      400
    );
  }

  const trimmedCustom = customWorkerUrl?.trim() ?? "";
  let workerBaseUrl: string | null = null;
  let usingCustomWorker = false;

  if (trimmedCustom.length > 0) {
    const checkedCustom = validateWorkerEndpointUrl(trimmedCustom);
    if (!checkedCustom) {
      return noStoreJson(
        {
          ok: false,
          code: "INVALID_WORKER_URL",
          error:
            "Custom worker URL must be a public HTTPS endpoint (private IPs and localhost are blocked on the server proxy).",
        },
        400
      );
    }
    workerBaseUrl = checkedCustom;
    usingCustomWorker = true;
  } else {
    const envWorker = process.env.DITTOH_MEDIA_WORKER_URL?.trim() ?? "";
    workerBaseUrl = envWorker ? validateWorkerEndpointUrl(envWorker) : null;
  }

  if (!workerBaseUrl) {
    return noStoreJson(
      {
        ok: false,
        code: "WORKER_NOT_CONFIGURED",
        platform: urlCheck.platform,
        error:
          "No isolated media worker is configured on this deployment. Set DITTOH_MEDIA_WORKER_URL on your server or connect a self-hosted Cobalt-compatible HTTPS worker below.",
      },
      503,
      {
        "X-RateLimit-Limit": String(rate.limit),
        "X-RateLimit-Remaining": String(rate.remaining),
      }
    );
  }

  const headers: Record<string, string> = {
    Accept: "application/json",
    "Content-Type": "application/json",
  };

  // Never forward server credentials to a user-supplied custom worker URL.
  if (!usingCustomWorker) {
    const workerToken = process.env.DITTOH_MEDIA_WORKER_TOKEN?.trim();
    if (workerToken) {
      headers.Authorization = `Bearer ${workerToken}`;
    }
  }

  const cobaltPayload = {
    url: urlCheck.normalizedUrl,
    downloadMode: mode === "mp3" ? "audio" : "auto",
    videoQuality: mode === "mp4-720" ? "720" : "1080",
    audioFormat: "mp3",
    filenameStyle: "basic",
  };

  try {
    const upstreamRes = await fetch(workerBaseUrl, {
      method: "POST",
      headers,
      body: JSON.stringify(cobaltPayload),
      signal: AbortSignal.timeout(UPSTREAM_TIMEOUT_MS),
      cache: "no-store",
    });

    const data = (await upstreamRes.json().catch(() => null)) as CobaltResponse | null;
    if (!upstreamRes.ok || !data) {
      const upstreamCode = data?.error?.code ?? "UPSTREAM_ERROR";
      return noStoreJson(
        {
          ok: false,
          code: upstreamCode,
          platform: urlCheck.platform,
          error: `Media worker returned status ${upstreamRes.status} (${upstreamCode}). Check that the link is public and your worker is online.`,
        },
        502
      );
    }

    if (
      (data.status === "tunnel" || data.status === "redirect") &&
      isSafeDownloadUrl(data.url)
    ) {
      return noStoreJson(
        {
          ok: true,
          platform: urlCheck.platform,
          status: data.status,
          downloadUrl: data.url,
          filename:
            typeof data.filename === "string" && data.filename.trim()
              ? data.filename.trim()
              : `dittoh-${urlCheck.platform}.${mode === "mp3" ? "mp3" : "mp4"}`,
        },
        200,
        {
          "X-RateLimit-Limit": String(rate.limit),
          "X-RateLimit-Remaining": String(rate.remaining),
        }
      );
    }

    if (data.status === "picker" && Array.isArray(data.picker)) {
      const items = data.picker
        .filter((item) => isSafeDownloadUrl(item.url))
        .slice(0, 12)
        .map((item, idx) => ({
          type: item.type ?? "media",
          url: item.url as string,
          label: `Item ${idx + 1} (${item.type ?? "media"})`,
        }));

      if (items.length > 0) {
        return noStoreJson(
          {
            ok: true,
            platform: urlCheck.platform,
            status: "picker",
            items,
          },
          200,
          {
            "X-RateLimit-Limit": String(rate.limit),
            "X-RateLimit-Remaining": String(rate.remaining),
          }
        );
      }
    }

    return noStoreJson(
      {
        ok: false,
        code: data.error?.code ?? "UNSUPPORTED_RESPONSE",
        platform: urlCheck.platform,
        error:
          "The worker could not extract a direct download stream for this URL.",
      },
      502
    );
  } catch (err) {
    const isTimeout = err instanceof Error && err.name === "TimeoutError";
    return noStoreJson(
      {
        ok: false,
        code: isTimeout ? "WORKER_TIMEOUT" : "WORKER_UNREACHABLE",
        platform: urlCheck.platform,
        error: isTimeout
          ? "The media worker timed out after 15 seconds. Try a shorter clip or retry."
          : "Could not reach the configured media worker endpoint.",
      },
      504
    );
  }
}
