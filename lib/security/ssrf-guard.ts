/**
 * SSRF Guard & Authoritative Domain Allow-list (THREAT_MODEL.md T6)
 * Prevents server-side requests to internal/private networks and rejects untrusted non-official sources.
 */

export type ApprovedSourceTier = "TIER_1_OFFICIAL" | "TIER_2_VERIFIED";

export interface UrlValidationResult {
  valid: boolean;
  reason?: string;
  hostname?: string;
  tier?: ApprovedSourceTier;
}

const EXACT_TIER1_DOMAINS = new Set<string>([
  "affidavit.eci.gov.in",
  "eci.gov.in",
  "results.eci.gov.in",
  "sansad.in",
  "loksabha.nic.in",
  "rajyasabha.nic.in",
  "pmindia.gov.in",
  "presidentofindia.gov.in",
  "data.gov.in",
  "delhiassembly.nic.in",
  "egazette.gov.in",
]);

const EXACT_TIER2_DOMAINS = new Set<string>([
  "prsindia.org",
  "adrindia.org",
  "myneta.info",
]);

const PRIVATE_OR_LOOPBACK_HOST_PATTERNS: RegExp[] = [
  /^localhost$/i,
  /^localhost\./i,
  /\.local$/i,
  /\.internal$/i,
  /^127\./,
  /^10\./,
  /^0\.0\.0\.0$/,
  /^169\.254\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[0-1])\./,
  /^::1$/,
  /^\[::1\]$/,
  /^fc00:/i,
  /^fd[0-9a-f]{2}:/i,
  /^fe80:/i,
];

/**
 * Checks whether a hostname matches an official Indian government suffix (.gov.in or .nic.in)
 * or an explicitly approved Tier 1 / Tier 2 Civic Data domain.
 */
function classifyDomain(hostname: string): ApprovedSourceTier | null {
  const host = hostname.toLowerCase();

  if (
    EXACT_TIER1_DOMAINS.has(host) ||
    host.endsWith(".gov.in") ||
    host.endsWith(".nic.in") ||
    host.endsWith(".sansad.in")
  ) {
    return "TIER_1_OFFICIAL";
  }

  if (EXACT_TIER2_DOMAINS.has(host) || host.endsWith(".prsindia.org")) {
    return "TIER_2_VERIFIED";
  }

  return null;
}

/**
 * Validates that a source URL:
 * 1. Parses cleanly and uses HTTPS (never HTTP, file://, ftp://, javascript:, etc.)
 * 2. Contains no embedded credentials (user:pass@host)
 * 3. Does not target loopback, link-local, metadata, or RFC1918 private IPs (SSRF T6)
 * 4. Belongs to the approved Tier 1 / Tier 2 source domain allow-list
 */
export function validateSourceUrl(rawUrl: string): UrlValidationResult {
  if (!rawUrl || typeof rawUrl !== "string") {
    return { valid: false, reason: "Source URL is required." };
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, reason: "Malformed source URL syntax." };
  }

  if (parsed.protocol !== "https:") {
    return {
      valid: false,
      reason: `Disallowed protocol '${parsed.protocol}'. Only HTTPS official sources are permitted.`,
    };
  }

  if (parsed.username || parsed.password) {
    return {
      valid: false,
      reason: "Embedded URL credentials are not permitted.",
    };
  }

  const hostname = parsed.hostname.toLowerCase();

  // Reject private/loopback/link-local hosts
  for (const pattern of PRIVATE_OR_LOOPBACK_HOST_PATTERNS) {
    if (pattern.test(hostname)) {
      return {
        valid: false,
        hostname,
        reason: `Blocked potential SSRF target host: ${hostname}`,
      };
    }
  }

  // Reject raw IPv4 or IPv6 literals outright
  if (/^\d{1,3}(\.\d{1,3}){3}$/.test(hostname) || hostname.startsWith("[")) {
    return {
      valid: false,
      hostname,
      reason: "Direct IP address URLs are not permitted for source ingestion.",
    };
  }

  const tier = classifyDomain(hostname);
  if (!tier) {
    return {
      valid: false,
      hostname,
      reason: `Domain '${hostname}' is not on the approved official or verified source allow-list.`,
    };
  }

  return {
    valid: true,
    hostname,
    tier,
  };
}
