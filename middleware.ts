import { NextRequest, NextResponse } from "next/server";
import { buildSecurityHeaders, isPrivateNoStorePath } from "./lib/security/headers";

export function middleware(request: NextRequest) {
  const response = NextResponse.next();
  const isHttps =
    request.nextUrl.protocol === "https:" ||
    request.headers.get("x-forwarded-proto") === "https";

  const secHeaders = buildSecurityHeaders(isHttps);
  for (const [key, value] of Object.entries(secHeaders)) {
    response.headers.set(key, value);
  }

  // Ensure Request ID tracing header is present
  const requestId = request.headers.get("x-request-id") || crypto.randomUUID();
  response.headers.set("X-Request-ID", requestId);

  // Protect admin, identification uploads, and private responses from CDN caching
  if (isPrivateNoStorePath(request.nextUrl.pathname)) {
    response.headers.set("Cache-Control", "no-store, no-cache, must-revalidate, private");
    response.headers.set("Pragma", "no-cache");
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
