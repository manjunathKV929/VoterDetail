# NetaLens --- Security, Privacy & Accessibility Audit Review

## 1. Threat Model Mitigations (`THREAT_MODEL.md`)
| Threat | Control Implemented | Verification |
|---|---|---|
| **T1 Data Poisoning** | Tier 1/2 source allow-list, mandatory `sourceId`, `PENDING_REVIEW` workflow, immutable `auditEvents` | `ssrf-and-pipeline-validator.test.ts`, `pipeline-admin-api.test.ts` |
| **T2 False Face Match** | Threshold calibration (`0.78`), approved-only corpus, metadata cross-check, `"Possible match"` & abstention | `upload-security-and-evaluation.test.ts`, `identify-api.test.ts` |
| **T3 Malicious Upload** | Magic-byte inspection (JPEG/PNG/WebP), MIME match, SVG/PE/ELF rejection, path-traversal block, 5 MB limit | `upload-security-and-evaluation.test.ts` |
| **T4 Account Takeover** | Server-side `authorizeAdminRequest` (`403 FORBIDDEN` / `401 UNAUTHORIZED`), audit event logging | `pipeline-admin-api.test.ts`, `production-api.test.ts` |
| **T5 Prompt Injection** | `classifyQuestionSafety`, `sanitizeRetrievedSnippet`, passive source treatment, no tool/SQL execution | `grounded-ai.test.ts`, `ask-api.test.ts` |
| **T6 SSRF** | `validateSourceUrl` HTTPS-only allow-list blocking `localhost`, `127.0.0.1`, RFC1918, `169.254.*`, raw IPs | `ssrf-and-pipeline-validator.test.ts` |
| **T7 Scraper/DoS** | Sliding-window rate limiters (`identifyRateLimiter`, `askRateLimiter`) returning `429 RATE_LIMITED` | `upload-security-and-evaluation.test.ts`, `ask-api.test.ts` |
| **T8 Data Leakage** | Ephemeral bytes purged after embedding (`imageDeleted: true`), raw embeddings stripped, log redaction, `no-store` CDN headers | `identify-api.test.ts`, `production-hardening.test.ts` |
| **T9 / T10 Outage & Stale Data** | Immutable raw snapshots, `lastVerifiedAt` timestamps, `office_change_detected` queue alerts | `source-adapters-and-pipeline.test.ts` |

## 2. Privacy & Non-Partisanship Verification
- Ephemeral user-upload retention policy published at `/privacy` (`app/privacy/page.tsx`) with 5-minute TTL and automatic post-processing purge.
- Non-inference policy enforced: zero sensitive attribute inference (religion, caste, ideology, criminality, health) in visual identification or Q&A.
- Comparison (`/compare`) and Grounded AI (`/ask`) contain zero `"winner"`, ranking scores, or voting recommendations.

## 3. Accessibility Checklist (`DESIGN.md` §11)
- Semantic HTML landmarks (`<header>`, `<nav aria-label="Main Navigation">`, `<main id="main-content">`, `<footer>`).
- Keyboard-accessible **Skip to main content** link (`sr-only focus:not-sr-only`) in `app/layout.tsx`.
- Responsive table + mobile card views across `/compare` and politician election outcomes.
- Explicit loading, empty, error, and uncertainty states on interactive routes (`/search`, `/compare`, `/identify`, `/ask`, `/admin/review`).
