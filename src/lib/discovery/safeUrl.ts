/**
 * safeUrl.ts — Safe External URL Validation & SSRF Defense
 *
 * Validates external URLs for creator submissions, video embeds, and provider
 * links to prevent Server-Side Request Forgery (SSRF), internal network probing,
 * and malicious protocol schemes.
 */

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\.\d+\.\d+\.\d+$/,
  /^0\.0\.0\.0$/,
  /^10\.\d+\.\d+\.\d+$/,
  /^172\.(1[6-9]|2\d|3[0-1])\.\d+\.\d+$/,
  /^192\.168\.\d+\.\d+$/,
  /^169\.254\.\d+\.\d+$/, // AWS / cloud link-local metadata
  /^\[?::1\]?$/,
  /^\[?fe80:/i,
  /^\[?fc00:/i,
  /^\[?fd00:/i,
];

const ALLOWED_PROTOCOLS = new Set(["http:", "https:"]);

export interface UrlValidationResult {
  isValid: boolean;
  sanitizedUrl?: string;
  error?: string;
}

export function validateSafeExternalUrl(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { isValid: false, error: "URL is empty or invalid" };
  }

  const trimmed = rawUrl.trim();
  if (trimmed.length > 2048) {
    return { isValid: false, error: "URL exceeds maximum length of 2048 characters" };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { isValid: false, error: "Malformed URL syntax" };
  }

  // 1. Protocol check
  if (!ALLOWED_PROTOCOLS.has(parsed.protocol)) {
    return {
      isValid: false,
      error: `Protocol '${parsed.protocol}' is not allowed. Only HTTP and HTTPS are permitted.`,
    };
  }

  // 2. Credentials check
  if (parsed.username || parsed.password) {
    return {
      isValid: false,
      error: "URLs containing user credentials (user:pass@) are not allowed",
    };
  }

  // 3. Hostname checks (check restricted/private hosts before port)
  const hostname = parsed.hostname.toLowerCase();
  for (const pattern of BLOCKED_HOST_PATTERNS) {
    if (pattern.test(hostname)) {
      return {
        isValid: false,
        error: `Hostname '${hostname}' resolves to a private or restricted local address`,
      };
    }
  }

  // 4. Port check (standard web ports only)
  if (parsed.port && parsed.port !== "80" && parsed.port !== "443") {
    return {
      isValid: false,
      error: `Custom port '${parsed.port}' is not permitted for external assets`,
    };
  }

  // 5. Must have at least one dot in domain name (reject bare names like 'internal-service')
  if (!hostname.includes(".")) {
    return {
      isValid: false,
      error: `Invalid hostname '${hostname}'. Must be a fully-qualified domain.`,
    };
  }

  return {
    isValid: true,
    sanitizedUrl: parsed.toString(),
  };
}
