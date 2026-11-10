# Priority Pose — Social Discovery & Creator Integrations Architecture

## 1. Overview & Production Vision

Priority Pose's **Social Discovery & Creator Integrations (Phase 8)** empowers photographers, models, and casual creators to discover real-world posing inspiration, video tutorials, and lighting references. 

Operating under a strict **₹0 budget** and an uncompromising commitment to **biometric ethics and legal platform compliance**, the discovery subsystem integrates official APIs, verified creator submissions, and curated fallbacks without ever resorting to fragile, unauthorized web scraping.

### Core Architecture Principles
- **100% Policy-Compliant**: Leverages official platform APIs (YouTube Data API v3, Meta Graph API & Instagram oEmbed, Pinterest API v5).
- **Strict Anti-Scraping Policy**: Strictly prohibits scraping Instagram, TikTok, Pinterest, Facebook, or X. No private endpoints or reverse-engineered scrapers are permitted.
- **Biometric & Dataset Safety Gate**: Social media and creator content can **never** be automatically promoted into the application's Phase 7 ground-truth reference landmark dataset.
- **Transparent Fallbacks & Zero-Budget Resiliency**: When API keys are unconfigured or daily platform quotas are exhausted, the platform seamlessly displays curated, high-quality, verified tutorials and creator showcases under standard platform embed terms.
- **Creator Rights & Moderation**: Photographers can submit original work with verifiable consent and model releases. Submissions undergo human moderation before becoming publicly visible.

---

## 2. Discovery Subsystem Architecture

The architecture is implemented under `src/lib/discovery/` and structured around modular providers adhering to a unified interface (`IDiscoveryProvider`):

```
                       ┌─────────────────────────┐
                       │   Client UI / Browser   │
                       │   /discovery & Search   │
                       └────────────┬────────────┘
                                    │ HTTP GET /api/discovery
                                    ▼
                       ┌─────────────────────────┐
                       │   Discovery Registry    │
                       │ (Aggregator & Manager)  │
                       └──────┬─────┬─────┬──────┘
                              │     │     │
            ┌─────────────────┘     │     └──────────────────┐
            ▼                       ▼                        ▼
 ┌────────────────────┐  ┌────────────────────┐   ┌────────────────────┐
 │  YouTube Provider  │  │ Instagram Provider │   │ Pinterest Provider │
 │  Data API v3 /     │  │  Meta Graph API /  │   │  Official API v5 / │
 │  Curated Tutorials │  │  oEmbed / Showcase │   │ Curated Moodboards │
 └──────────┬─────────┘  └──────────┬─────────┘   └──────────┬─────────┘
            │                       │                        │
            └─────────────────┬─────┴────────────────────────┘
                              ▼
                 ┌─────────────────────────┐
                 │ Creator Submissions     │
                 │ In-Memory & Moderation  │
                 └────────────┬────────────┘
                              │
                              ▼
                 ┌─────────────────────────┐
                 │    TTL Cache & Rate     │
                 │     Limiter Engine      │
                 └─────────────────────────┘
```

### 2.1 Provider Contract (`IDiscoveryProvider`)
Every discovery provider implements `src/lib/discovery/types.ts`:
- `id`: Unique identifier (`"youtube" | "instagram" | "pinterest" | "creator" | "curated"`).
- `name`: Human-readable name.
- `getStatus()`: Returns live health, configuration status (`"configured" | "unconfigured" | "rate_limited" | "error" | "mock_mode"`), and quota estimates.
- `search(query)`: Executes filtered search returning `DiscoveryItem[]`.

### 2.2 Discovery Item Schema (`DiscoveryItem`)
Each discovery item standardizes media across platforms:
- **Identification**: `id`, `title`, `description`, `platform`, `providerId`, `contentType`.
- **Media**: `mediaUrl` (thumbnail/preview), `embedUrl` (YouTube standard embed player or oEmbed iframe), `sourceUrl` (canonical original link).
- **Creator**: `name`, `handle`, `channelId`, `profileUrl`, `verified`.
- **Attribution**: `authorText`, `license` (`"standard-youtube"`, `"instagram-embed-terms"`, `"pinterest-developer-terms"`, `"cc0"`, `"cc-by"`, `"consented-user"`), `disclaimer`, `embedTermsCompliant`.
- **Taxonomy**: `poseCategory` (maps to catalogue categories: standing, sitting, walking, leaning, fashion, couple, cultural), `relatedPoseSlug`, `tags`.
- **Stats & Metrics**: `duration` (video runtime), `views`, `likes`, `saves`.

---

## 3. Official Platform Integrations

### 3.1 YouTube Data API v3 (`YouTubeProvider`)
- **API Endpoint**: `https://www.googleapis.com/youtube/v3/search`
- **Config Key**: `YOUTUBE_API_KEY`
- **Quota Management**:
  - YouTube search costs 100 quota units per call against a 10,000 unit/day default quota.
  - Responses are cached in memory for 15 minutes (`discoveryCache`).
  - If HTTP 403 / 429 quota exhaustion is detected, the provider marks its status as `rate_limited` and automatically serves curated tutorials from verified photography educators (Mango Street, Jessica Kobeissi, Sean Tucker, Katelyn James, Pierre T. Lambert).
- **Embed Compliance**:
  - Uses YouTube's official player with parameters `?rel=0&modestbranding=1`.
  - Links to the original channel and video on YouTube.

### 3.2 Instagram Integration (`InstagramProvider`)
- **API Scope & Permissions**:
  - Configurable via `INSTAGRAM_ACCESS_TOKEN`, `META_APP_ID`, and `META_APP_SECRET`.
  - Uses Meta Graph API / official Instagram oEmbed endpoint.
  - **Transparent Scope Limitations**: Official Meta APIs do not allow unrestricted public hashtag or user scraping without approved Business Graph permissions. The provider transparently surfaces this status in the UI.
- **Showcase & Embeds**:
  - Displays verified editorial, fashion, and street photography showcases compliant with Meta Platform Terms.
  - Links directly to original Instagram posts with creator handles.

### 3.3 Pinterest Integration (`PinterestProvider`)
- **API Scope & Permissions**:
  - Configurable via `PINTEREST_ACCESS_TOKEN`.
  - Official Pinterest API v5 requires OAuth2 scopes (`boards:read`, `pins:read`).
  - **Transparent Scope Limitations**: Public sitewide keyword search is restricted by Pinterest to enterprise tier partners. The provider transparently surfaces this requirement.
- **Moodboards**:
  - Displays curated reference moodboards across couture editorial, traditional Indian festive attire, and urban streetwear.

---

## 4. Creator Submission & Community Moderation Pipeline

Located in `src/lib/discovery/creatorSubmissions.ts`, this pipeline allows photographers and community members to submit original pose references.

### 4.1 Strict Submission Validation (Zod)
Every submission must satisfy `creatorSubmissionSchema`:
- `creatorName`: 2–100 characters.
- `creatorHandle`: Optional social handle.
- `creatorEmail`: Valid contact email for rights verification.
- `title` & `description`: Minimum length requirements describing pose mechanics.
- `contentUrl` & `mediaUrl`: Validated via `validateSafeExternalUrl()` (SSRF-protected).
- `poseCategory`: Valid catalogue category.
- **Mandatory Consent Declaration**: `consentConfirmed: true` (user swears copyright ownership).
- **Mandatory Model Release Declaration**: `modelReleaseConfirmed: true` (user confirms recognizable individuals have granted signed consent).
- **License**: Explicit choice of `cc0`, `cc-by`, `consented-user`, or `commercial-rights-granted`.

### 4.2 Moderation Lifecycle
- Initial state: `pending_review`.
- Moderation action: `creatorStore.reviewSubmission(id, action, reviewerId, reason)`.
- **Public Visibility Gate**: Only submissions with `moderationStatus === "approved"` appear in the public discovery feed or API responses.

---

## 5. Dataset Safety Gate (Phase 7 Protection)

Located in `src/lib/discovery/datasetSafety.ts`.

Priority Pose maintains strict separation between **social discovery inspiration** and **Phase 7 biometric reference landmark datasets**.

### Invariants:
1. **Zero Scraped Data Ingestion**:
   `evaluateSocialContentForDatasetCandidate()` enforces regex patterns rejecting Instagram, TikTok, Pinterest, Facebook, X, Threads, Reddit, and YouTube.
2. **Explicit Legal Rights**:
   Must possess verifiable CC0, CC-BY, or signed model release agreement.
3. **Manual Anatomical Review Required**:
   `promoteToDatasetCandidate()` strictly refuses any promotion unless:
   - All legal checks pass without violation.
   - An authorized reviewer ID is recorded for the audit trail.
   - `anatomicalIntegrityConfirmed: true` is explicitly certified by the human reviewer.

---

## 6. Security, Rate Limiting & SSRF Protection

### 6.1 Safe External URL Validation (`validateSafeExternalUrl`)
Protects against Server-Side Request Forgery (SSRF):
- **Protocol**: Only `http:` and `https:`.
- **Hostname**: Blocks `localhost`, `127.0.0.1`, `0.0.0.0`, `10.x.x.x`, `172.16-31.x.x`, `192.168.x.x`, AWS metadata `169.254.169.254`, and IPv6 loopback `[::1]`.
- **Ports**: Blocks custom ports (only standard 80 and 443 allowed).
- **Credentials**: Blocks embedded credentials (`user:pass@host`).

### 6.2 Rate Limiting (`submissionRateLimiter`)
- Protects `POST /api/discovery/submit` from spam.
- Sliding window limiter enforces a maximum of 5 submissions per 10 minutes per IP address.
- Returns HTTP 429 with standard `Retry-After` header when exceeded.

---

## 7. Discovery UI Experience

Located in `src/app/discovery/page.tsx` and `src/components/discovery/`:
- **Editorial Hero**: Welcomes users to the inspiration gallery with Phase 8 badges.
- **Provider Status Banner** (`ProviderStatusBanner.tsx`): Displays real-time status, quota information, and platform compliance notices for YouTube, Instagram, Pinterest, and Creator Submissions.
- **Interactive Feed** (`DiscoveryFeed.tsx`):
  - Instant search across tutorials, tags, and creator handles.
  - Platform filter pills (All, YouTube, Instagram, Pinterest, Creator Community).
  - Category chips (Standing, Sitting, Walking, Leaning, Fashion, Couple, Cultural).
  - Clean empty states.
- **Video & Media Player Modal** (`TutorialModal.tsx`):
  - Embedded YouTube player with custom branding controls.
  - Complete author attribution, license badge, and canonical links.
  - One-click CTA: "Practice in Camera Studio" (`/camera?pose=...`).
- **Creator Submission Dialog** (`CreatorSubmissionModal.tsx`):
  - Form with real-time Zod validation.
  - Mandatory consent and model release checkboxes.
  - Pending moderation confirmation with unique submission ID.

---

## 8. Verification & Quality Gates

The entire suite of unit tests, linters, and typechecks verifies the implementation:

```bash
✓ tests/unit/utils.test.ts (14 tests)
✓ tests/unit/poseCatalogue.test.ts (5 tests)
✓ tests/unit/poses.test.ts (17 tests)
✓ tests/unit/festivals.test.ts (22 tests)
✓ tests/unit/camera.test.ts (46 tests)
✓ tests/unit/ai.test.ts (26 tests)
✓ tests/unit/intelligence.test.ts (31 tests)
✓ tests/unit/discovery.test.ts (26 tests)

Test Files  8 passed (8)
Tests       187 passed (187)
```

- **Typecheck**: `tsc --noEmit` passed with 0 errors.
- **ESLint**: `eslint src` passed with 0 errors.
- **Build**: `next build` static export generation verified.
- **Playwright E2E**: Noted as unexecuted due to absent browser binaries in the execution container.
