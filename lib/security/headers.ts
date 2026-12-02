/**
 * Production HTTP Security & Cache Headers (NETWORK_PROTOCOL.md & SECURITY_MODEL.md)
 */

export function buildSecurityHeaders(isHttps: boolean): Record<string, string> {
  const headers: Record<string, string> = {
    "X-Content-Type-Options": "nosniff",
    "X-Frame-Options": "DENY",
    "Referrer-Policy": "strict-origin-when-cross-origin",
    "Permissions-Policy": "camera=(), microphone=(), geolocation=()",
    "X-DNS-Prefetch-Control": "off",
    "Content-Security-Policy": [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline' 'unsafe-eval'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data: blob:",
      "font-src 'self' data:",
      "connect-src 'self'",
      "frame-ancestors 'none'",
      "object-src 'none'",
      "base-uri 'self'",
      "form-action 'self'",
    ].join("; "),
  };

  if (isHttps || process.env.NODE_ENV === "production") {
    headers["Strict-Transport-Security"] = "max-age=31536000; includeSubDomains; preload";
  }

  return headers;
}

/**
 * Determines whether a route handles sensitive/ephemeral/admin data that must never be cached
 * in shared CDN caches (NETWORK_PROTOCOL.md §11).
 */
export function isPrivateNoStorePath(pathname: string): boolean {
  return (
    pathname.startsWith("/admin") ||
    pathname.startsWith("/api/v1/admin") ||
    pathname.startsWith("/api/v1/identify") ||
    pathname.startsWith("/api/v1/ask")
  );
}
