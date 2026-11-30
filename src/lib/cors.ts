export interface CorsDecision {
  allowed: boolean;
  allowOrigin: string | null;
  isPreflight: boolean;
}

function normalizeOrigin(raw: string | null | undefined): string | null {
  if (!raw) {
    return null;
  }
  try {
    return new URL(raw).origin;
  } catch {
    return null;
  }
}

function normalizeHostOrigin(
  host: string | null | undefined,
  preferredProtocol?: string | null
): string | null {
  if (!host) {
    return null;
  }
  const trimmed = host.split(",")[0]?.trim() ?? "";
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    return normalizeOrigin(trimmed);
  }
  const proto =
    preferredProtocol === "http" || preferredProtocol === "http:"
      ? "http"
      : preferredProtocol === "https" || preferredProtocol === "https:"
        ? "https"
        : /^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/i.test(trimmed)
          ? "http"
          : "https";
  return normalizeOrigin(`${proto}://${trimmed}`);
}

export function getAllowedOrigins(
  requestUrl: string,
  configuredAppUrl?: string,
  vercelHosts: {
    vercelUrl?: string;
    vercelProductionUrl?: string;
    hostHeader?: string | null;
    forwardedProto?: string | null;
  } = {
    vercelUrl: process.env.VERCEL_URL,
    vercelProductionUrl: process.env.VERCEL_PROJECT_PRODUCTION_URL,
  }
): Set<string> {
  const origins = new Set<string>();
  const requestOrigin = normalizeOrigin(requestUrl);
  let requestProtocol: string | null = null;
  if (requestOrigin) {
    origins.add(requestOrigin);
    try {
      const parsed = new URL(requestOrigin);
      requestProtocol = parsed.protocol;
      // Next.js local server binds request.url as localhost even when accessed via 127.0.0.1 / [::1].
      if (parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1") {
        const portPart = parsed.port ? `:${parsed.port}` : "";
        origins.add(`${parsed.protocol}//localhost${portPart}`);
        origins.add(`${parsed.protocol}//127.0.0.1${portPart}`);
      }
    } catch {
      // Ignore invalid URL
    }
  }

  const servedHostOrigin = normalizeHostOrigin(
    vercelHosts.hostHeader,
    vercelHosts.forwardedProto ?? requestProtocol
  );
  if (servedHostOrigin) {
    origins.add(servedHostOrigin);
  }

  const appOrigin = normalizeOrigin(
    configuredAppUrl ?? process.env.NEXT_PUBLIC_APP_URL
  );
  if (appOrigin) {
    origins.add(appOrigin);
  }

  const previewOrigin = normalizeHostOrigin(vercelHosts.vercelUrl);
  if (previewOrigin) {
    origins.add(previewOrigin);
  }

  const prodOrigin = normalizeHostOrigin(vercelHosts.vercelProductionUrl);
  if (prodOrigin) {
    origins.add(prodOrigin);
  }

  return origins;
}

/**
 * Evaluates strict same-origin CORS policy for API endpoints.
 * Wildcard origins are never permitted.
 */
const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function evaluateApiCors(
  params: {
    method: string;
    originHeader: string | null;
    requestUrl: string;
    secFetchSite?: string | null;
    hostHeader?: string | null;
    forwardedProto?: string | null;
    configuredAppUrl?: string;
    vercelUrl?: string;
    vercelProductionUrl?: string;
  }
): CorsDecision {
  const method = params.method.toUpperCase();
  const isPreflight = method === "OPTIONS";

  if (
    MUTATING_METHODS.has(method) &&
    params.secFetchSite?.trim().toLowerCase() === "cross-site"
  ) {
    return {
      allowed: false,
      allowOrigin: null,
      isPreflight,
    };
  }

  const requestOrigin = normalizeOrigin(params.originHeader);

  if (!params.originHeader) {
    return {
      allowed: !isPreflight,
      allowOrigin: null,
      isPreflight,
    };
  }

  if (!requestOrigin) {
    return {
      allowed: false,
      allowOrigin: null,
      isPreflight,
    };
  }

  const allowedOrigins = getAllowedOrigins(
    params.requestUrl,
    params.configuredAppUrl,
    {
      vercelUrl: params.vercelUrl ?? process.env.VERCEL_URL,
      vercelProductionUrl:
        params.vercelProductionUrl ?? process.env.VERCEL_PROJECT_PRODUCTION_URL,
      hostHeader: params.hostHeader,
      forwardedProto: params.forwardedProto,
    }
  );

  if (!allowedOrigins.has(requestOrigin)) {
    return {
      allowed: false,
      allowOrigin: null,
      isPreflight,
    };
  }

  return {
    allowed: true,
    allowOrigin: requestOrigin,
    isPreflight,
  };
}

export function applyCorsHeaders(
  headers: Headers,
  allowOrigin: string | null
): void {
  if (!allowOrigin) {
    return;
  }
  headers.set("Access-Control-Allow-Origin", allowOrigin);
  headers.set("Access-Control-Allow-Methods", "GET, POST, PATCH, DELETE, OPTIONS");
  headers.set("Access-Control-Allow-Headers", "Content-Type, Authorization");
  headers.set("Access-Control-Max-Age", "300");
  headers.set("Vary", "Origin");
}
