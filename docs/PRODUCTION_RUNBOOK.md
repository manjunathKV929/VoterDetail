# NetaLens --- Production Operations, Backup, DR & WAF/CDN Runbook

## 1. WAF & CDN Edge Configuration
- **Transport**: Enforce TLS 1.2+ with HTTP -> HTTPS 301 redirect and HSTS (`max-age=31536000; includeSubDomains; preload`) at the edge load balancer / CDN.
- **WAF Rules**:
  - Limit multipart upload body size on `POST /api/v1/identify` to 5 MB at WAF layer before application ingress (`413 PAYLOAD_TOO_LARGE`).
  - Enforce edge rate limiting matching `NETWORK_PROTOCOL.md` defaults: `/api/v1/identify` (strict), `/api/v1/ask` (moderate), public read routes (`/api/v1/politicians`, `/api/v1/search`, `/api/v1/compare`, `/api/v1/states`).
  - Block common SQLi/XSS/path-traversal signatures at WAF while keeping application-level Zod validation, SSRF domain allow-listing, and binary magic-byte inspection active.
- **CDN Cache Rules**:
  - **Bypass / No-Store**: `/admin/*`, `/api/v1/admin/*`, `/api/v1/identify*`, `/api/v1/ask` (`Cache-Control: no-store, private` enforced by `middleware.ts`).
  - **Public Cacheable**: Static assets (`/_next/static/*`) and public read-only catalog pages with short revalidation.

## 2. Backups & Disaster Recovery (DR)
- **PostgreSQL Canonical Database**:
  - Enable automated daily encrypted full snapshots (`pg_dump` / managed snapshot) + continuous Write-Ahead Log (WAL) archiving encrypted with KMS-managed keys.
  - **RPO Target**: <= 15 minutes via WAL archiving; **RTO Target**: <= 1 hour for managed standby promotion or snapshot restore.
  - Retain raw immutable ingestion snapshots (`rawSnapshots` checksums) so pipeline state can be replayed deterministically if normalization logic changes.
- **Object Storage (Approved Official Reference Portraits)**:
  - Enable bucket versioning, server-side encryption (AES-256 / KMS), and block all public bucket ACLs; serve approved media via short-lived signed URLs.
  - User-uploaded temporary identification photos are strictly ephemeral (never replicated to long-term cold backups; 5-minute TTL + immediate post-embedding deletion).
- **Quarterly DR Verification**:
  1. Restore encrypted PostgreSQL snapshot into an isolated staging VPC.
  2. Replay migrations (`migrations/001_initial_schema.sql`) and verify zero schema drift.
  3. Query `GET /api/v1/health` and `GET /api/v1/admin/metrics` to confirm `provenanceCoveragePercent === 100` and zero orphan claims.

## 3. Observability & Incident Response
- **Health & Readiness Probe**: `GET /api/v1/health` (returns DB latency, verified sources count, and provenance coverage).
- **Protected Operational Metrics**: `GET /api/v1/admin/metrics` (RBAC-protected runtime counters and data-quality metrics).
- **Structured Logging**: `lib/observability/logger.ts` emits JSON logs with automatic redaction of `authorization`, `token`, `secret`, `password`, `ADMIN_API_KEY`, `embedding`, and `ephemeralBytes`.
- **Credential Rotation**: Rotate `ADMIN_API_KEY` and DB credentials immediately on suspected exposure or P0/P1 incidents, and audit `GET /api/v1/admin/review-queue` audit logs.
