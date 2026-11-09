# Priority Pose — Multi-Provider AI Architecture

## 1. Overview & Production Goals

Priority Pose requires continuous, dependable AI pose recommendations while operating under a strict **₹0 budget**. The AI subsystem is architected to deliver sub-second recommendations by leveraging modern free-tier inference APIs, intelligent fallback cascading, and an offline deterministic recommendation engine.

### Core Principles
- **₹0 Cost**: Operates 100% on free-tier allowances across multiple independent providers.
- **High Availability**: If any provider experiences downtime, quota exhaustion, or timeouts, the router automatically cascades to backup providers and ultimately to the local deterministic engine.
- **Zero Hallucination**: AI model outputs are strictly validated using Zod against the application's 30-pose catalogue. Unrecognized pose IDs are filtered out.
- **Security-First**: Zero API keys are ever shipped to the browser. User inputs are sanitized against prompt injection and delimiter tampering. Error messages are scrubbed to eliminate credential leaks.

---

## 2. Supported AI Providers

The system supports five external cloud AI inference providers plus a local deterministic engine:

| Provider | Default Model ID | Strengths | Free Tier / Availability |
| :--- | :--- | :--- | :--- |
| **Google Gemini** | `gemini-1.5-flash` | Multimodal reasoning, deep aesthetic comprehension | Free quota via Google AI Studio |
| **Groq** | `llama-3.3-70b-versatile` | Ultra-fast LPU inference (typically <500ms latency) | Free daily quota via Groq Console |
| **OpenRouter** | `meta-llama/llama-3.3-70b-instruct:free` | Aggregated gateway with zero-cost community models | Free community tier |
| **Cerebras** | `llama-3.3-70b` | High throughput wafer-scale inference | Free developer tier |
| **Together AI** | `meta-llama/Meta-Llama-3.1-8B-Instruct-Turbo` | Reliable backup inference for open-source models | Free starter tier |
| **Local Engine** | `deterministic-v2` | Offline, instant (<5ms), zero network dependency | 100% local, runs anywhere |

---

## 3. Smart Routing & Cascade Execution

The recommendation pipeline executes sequentially according to `AI_PROVIDER_PRIORITY` (configured via environment variables):

```
User Query + Context
         │
         ▼
[Input Sanitizer] (strip control chars, neutralize delimiters)
         │
         ▼
[Priority Router] (e.g. Gemini -> Groq -> OpenRouter -> Cerebras -> Together -> Local)
         │
         ├─► Provider 1 (Gemini) ────► [Success] ──► [Zod Validation] ──► Return Recommendations
         │        │ (429 Quota / 500 Error / Timeout)
         │        ▼
         ├─► Provider 2 (Groq) ──────► [Success] ──► [Zod Validation] ──► Return Recommendations
         │        │ (Error / Circuit Open)
         │        ▼
         ├─► Provider 3 (OpenRouter) ─► [Success] ──► [Zod Validation] ──► Return Recommendations
         │        │ (Error / Circuit Open)
         │        ▼
         ├─► Provider 4 (Cerebras) ───► [Success] ──► [Zod Validation] ──► Return Recommendations
         │        │ (Error / Circuit Open)
         │        ▼
         ├─► Provider 5 (Together) ───► [Success] ──► [Zod Validation] ──► Return Recommendations
         │        │ (All Cloud Providers Exhausted)
         │        ▼
         └─► [Deterministic Local Engine] ──────────► Return Ranked Catalogue Poses
```

### Request Lifecycle Safeguards
1. **Timeouts**: Every cloud request uses `AbortSignal.timeout(config.timeoutMs)` (typically 8–12 seconds). Slow network calls never hang the client.
2. **Exponential Backoff with Jitter**: Transient network issues or rate limits retry with exponential delay plus randomized jitter (`delay = base * 2^attempts + jitter`) to avoid thundering herds.
3. **HTTP Status Code Specialization**:
   - `401 / 403`: Immediate circuit breaker trip and provider deactivation. The system does not waste retries on invalid API credentials.
   - `429 (Rate Limit)`: Respects retry limits, then transitions the provider into cooldown to allow quota recovery.
   - `5xx (Server Error)`: Retries once if retries remain, then marks provider degraded and falls over to next provider.

---

## 4. Circuit Breaker & Health Tracking

To prevent degraded providers from slowing down users with repeated timeouts, each provider is monitored by a memory-based circuit breaker:

- **Closed (Normal)**: Requests pass through to the provider. Successful responses calculate running average latency (`avgLatencyMs`).
- **Open (Tripped)**: Triggered after **3 consecutive failures** (or 1 authentication error). The provider is skipped immediately for **60 seconds** (`circuitCooldownMs`), routing calls directly to subsequent providers without network wait.
- **Half-Open (Testing)**: When the 60-second cooldown expires, the circuit enters `half-open`. A single test request is allowed through:
  - If successful: The circuit resets to `closed` and `failureCount` returns to 0.
  - If failed: The circuit immediately returns to `open` for another cooldown cycle.

Diagnostics are queryable via `GET /api/ai/recommend`, displaying provider health, circuit state, and average latency without exposing private keys.

---

## 5. Security Architecture

1. **Zero Client-Side Keys**: AI endpoints are invoked solely via Server Actions and the `/api/ai/recommend` Route Handler. Client components only receive sanitized recommendation payloads.
2. **Prompt Injection & Delimiter Defense**:
   - `sanitizeUserQuery` strips ASCII control codes, unicode bidi overrides, and caps user input at 500 characters.
   - Delimiters such as `<user_request>`, `</user_request>`, and markdown codeblock fences are neutralized to prevent jailbreaks.
   - System prompts enclose user text in `<user_request>` tags with strict directives treating contents as aesthetic preferences, never executable instructions.
3. **Secret Redaction**: `sanitizeErrorMessage` cleans stack traces and error messages, stripping Google API keys (`AIza...`), Bearer tokens, and URL query credentials before errors reach logs or responses.
4. **Safe Client IP & Serverless Rate Limiting**:
   - `safeGetClientIp` inspects `cf-connecting-ip`, `x-real-ip`, and `x-forwarded-for` with strict IPv4 / IPv6 regex validation. Unparseable or spoofed values safely fallback to `"anonymous-client"`.
   - `MemoryRateLimiterStore` enforces a sliding window (default 20 requests per 60 seconds per IP). An interface adapter (`RateLimiterStore`) allows transparent plug-in replacement with Redis/Upstash for multi-region serverless clusters.
5. **Hallucination Defense**:
   - The LLM receives the concise catalogue of 30 poses.
   - `parseModelResponse` verifies JSON against `aiModelResponseSchema`.
   - Returned pose IDs are matched against `POSES.some(p => p.id === id)`. Unknown IDs are discarded.
   - If fewer than 3 valid poses are returned, the result is deterministically supplemented from the catalogue to ensure a complete user experience.

---

## 6. Deterministic Local Engine

The local recommendation engine (`src/lib/ai/localEngine.ts`) functions completely offline without external network dependencies:
- **Keyword & Attribute Matching**: Evaluates user query for gender keywords (word-boundary matched to prevent collisions), categories (professional, travel, fashion, etc.), and difficulty levels.
- **Cultural & Festival Matching**: Matches query against festival names, slugs, and distinct cultural tags (e.g. Navratri, Diwali, Garba, Teej), linking directly to dedicated Festival Studios.
- **Catalogue Scoring**: Calculates multi-dimensional relevance across pose name, tags, description, outfit recommendations, and photography guidance.
- **Reasoning Generation**: Produces coherent, human-readable explanations summarizing the selection criteria.

---

## 7. Frontend Integration

`src/app/ai-finder/page.tsx` integrates the AI subsystem:
- **Dynamic Provider Badges**: Displays the active provider badge (e.g., `⚡ Groq LPU`, `✨ Google Gemini`, `🔀 OpenRouter`, `💻 Local Engine`).
- **Latency Indicator**: Shows round-trip response time (e.g., `184ms`).
- **Graceful Fallback Alert**: Clear user notification when the offline local engine is active.
- **One-Click Studio Action**: Direct "Try Pose in Studio" links (`/camera?pose=${pose.slug}`) loading the pose directly into the MediaPipe Camera Studio.
- **Advanced Context Filters**: Interactive filter chips for Occasion, Outfit, Location, Mood, and Difficulty.

---

## 8. Verification & Test Suite

The AI subsystem is validated by 26 automated unit tests in `tests/unit/ai.test.ts`:
- **Sanitization & Redaction**: Prompt injection neutralization and API key scrub tests.
- **Response Validation & Hallucination Defense**: Schema verification and unknown pose ID filtering.
- **Backoff & Circuit Breaker**: Jitter verification, failure count tripping, 401 instant trip, and half-open transition.
- **Provider Mock Tests**: Unit tests for all 5 providers (Gemini, Groq, OpenRouter, Cerebras, Together).
- **Cascade Fallback**: Gemini 429 rate limit -> Groq 500 error -> OpenRouter 200 success.
- **Deterministic Engine**: Gender detection, category matching, and festival slug resolution.
- **Rate Limiting & IP Security**: Cloudflare header extraction and sliding-window limit tests.
- **Concurrency**: Parallel non-colliding async recommendation requests.
