/**
 * sanitizer.ts — Input Sanitization & Prompt Injection Defense
 *
 * Protects AI provider calls from prompt injection, delimiter tampering,
 * and malicious payload leakage.
 */

// Known prompt injection / jailbreak patterns to neutralize
const INJECTION_PATTERNS = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi,
  /you\s+are\s+now\s+(in\s+)?(developer\s+mode|unrestricted|dan)/gi,
  /system\s*:\s*/gi,
  /<\|(?:im_start|im_end|endoftext)\|>/gi,
  /assistant\s*:\s*/gi,
  /\[SYSTEM_PROMPT\]/gi,
  /bypass\s+safety/gi,
  /reveal\s+(the\s+)?(system|internal|original)\s+prompt/gi,
  /disregard\s+all\s+guidelines/gi,
];

/**
 * Sanitizes natural language user input before it is embedded in LLM prompts.
 * Strips known injection attacks, excessive control characters, and delimits safely.
 */
export function sanitizeUserQuery(input: string): string {
  if (!input || typeof input !== "string") return "";

  let cleaned = input.trim().slice(0, 500);

  // Neutralize common prompt injection phrases
  for (const pattern of INJECTION_PATTERNS) {
    cleaned = cleaned.replace(pattern, "[filtered]");
  }

  // Remove control characters (except common whitespace)
  cleaned = cleaned.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, "");

  // Prevent markdown fence breakout
  cleaned = cleaned.replace(/```/g, "'''");

  return cleaned.trim();
}

/**
 * Sanitizes an error message so API keys, URLs with tokens, and stack traces
 * are never leaked to client responses.
 */
export function sanitizeErrorMessage(error: unknown): string {
  if (!error) return "An unexpected error occurred";

  const msg = error instanceof Error ? error.message : String(error);

  // Redact potential API keys or tokens (alphanumeric sequences 20+ chars)
  const redacted = msg
    .replace(/(?:key|token|auth|bearer)[=:\s]+[A-Za-z0-9_\-]{16,}/gi, "[REDACTED_SECRET]")
    .replace(/https?:\/\/[^\s]+key=[A-Za-z0-9_\-]+/gi, "[REDACTED_URL]")
    .replace(/AIza[0-9A-Za-z-_]{35}/g, "[REDACTED_GEMINI_KEY]")
    .replace(/gsk_[0-9A-Za-z-_]{20,}/g, "[REDACTED_GROQ_KEY]");

  // Return concise user-safe message
  if (redacted.includes("401") || redacted.includes("403")) {
    return "AI provider authentication failed. Check API key configuration.";
  }
  if (redacted.includes("429")) {
    return "AI provider rate limit reached. Using fallback.";
  }
  if (redacted.includes("timeout") || redacted.includes("AbortError")) {
    return "AI request timed out. Using fallback.";
  }

  return redacted.slice(0, 160);
}
