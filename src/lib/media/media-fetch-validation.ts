export type SupportedMediaPlatform = "youtube" | "x" | "instagram";

const ALLOWED_MEDIA_HOSTS: ReadonlyArray<{
  platform: SupportedMediaPlatform;
  pattern: RegExp;
}> = [
  { platform: "youtube", pattern: /^(?:www\.|m\.|music\.)?youtube\.com$/i },
  { platform: "youtube", pattern: /^youtu\.be$/i },
  { platform: "x", pattern: /^(?:www\.|mobile\.)?(?:x|twitter)\.com$/i },
  { platform: "instagram", pattern: /^(?:www\.)?instagram\.com$/i },
];

export interface ValidatedMediaUrl {
  ok: true;
  platform: SupportedMediaPlatform;
  normalizedUrl: string;
}

export interface InvalidMediaUrl {
  ok: false;
  error: string;
}

/**
 * Strict SSRF-safe allowlist validator for remote media URLs.
 * Only permits public HTTPS URLs on YouTube, X/Twitter, and Instagram.
 */
export function validateSocialMediaUrl(
  raw: string
): ValidatedMediaUrl | InvalidMediaUrl {
  const trimmed = raw.trim();
  if (!trimmed) {
    return { ok: false, error: "Paste a public video URL first." };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, error: "Enter a valid https:// video URL." };
  }

  if (parsed.protocol !== "https:") {
    return { ok: false, error: "Only HTTPS links are allowed." };
  }

  if (parsed.username || parsed.password) {
    return { ok: false, error: "URLs with embedded credentials are not allowed." };
  }

  const host = parsed.hostname.toLowerCase();
  if (
    host === "localhost" ||
    host.endsWith(".local") ||
    /^\d+\.\d+\.\d+\.\d+$/.test(host) ||
    host.includes(":")
  ) {
    return { ok: false, error: "Private network and IP addresses are blocked." };
  }

  for (const rule of ALLOWED_MEDIA_HOSTS) {
    if (rule.pattern.test(host)) {
      return {
        ok: true,
        platform: rule.platform,
        normalizedUrl: parsed.toString(),
      };
    }
  }

  return {
    ok: false,
    error: "Supported platforms: YouTube, X (Twitter), and Instagram.",
  };
}

function isPrivateOrBlockedHost(host: string): boolean {
  const lower = host.toLowerCase();
  if (
    lower === "localhost" ||
    lower.endsWith(".localhost") ||
    lower.endsWith(".local") ||
    lower.endsWith(".internal") ||
    lower.includes(":")
  ) {
    return true;
  }

  // Block raw IPv4 literals (including loopback 127.*, RFC1918, link-local 169.254.*, 0.0.0.0)
  if (/^\d+\.\d+\.\d+\.\d+$/.test(lower)) {
    return true;
  }

  return false;
}

export function validateWorkerEndpointUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return null;
    }
    if (parsed.username || parsed.password) {
      return null;
    }
    if (isPrivateOrBlockedHost(parsed.hostname)) {
      return null;
    }
    return parsed.toString().replace(/\/+$/, "");
  } catch {
    return null;
  }
}
