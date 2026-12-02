import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { middleware } from "@/middleware";
import { formatStructuredLog, redactSensitiveFields } from "@/lib/observability/logger";
import { CivicDataRepository } from "@/lib/db/repository";
import { existsSync, readFileSync } from "fs";
import { resolve } from "path";

describe("Phase 10 Production: Security Headers, Log Redaction & Release Gates", () => {
  it("applies required security headers and X-Request-ID via middleware", () => {
    const req = new NextRequest("https://netalens.in/politicians", {
      headers: { "x-forwarded-proto": "https" },
    });
    const res = middleware(req);

    expect(res.headers.get("X-Content-Type-Options")).toBe("nosniff");
    expect(res.headers.get("X-Frame-Options")).toBe("DENY");
    expect(res.headers.get("Referrer-Policy")).toBe("strict-origin-when-cross-origin");
    expect(res.headers.get("Permissions-Policy")).toContain("camera=()");
    expect(res.headers.get("Strict-Transport-Security")).toContain("max-age=31536000");
    expect(res.headers.get("Content-Security-Policy")).toContain("frame-ancestors 'none'");
    expect(res.headers.get("X-Request-ID")).toBeDefined();
    // Public pages are not forced no-store
    expect(res.headers.get("Cache-Control")).toBeNull();
  });

  it("enforces private no-store caching on admin, identify, and ask routes", () => {
    const privateUrls = [
      "https://netalens.in/admin/review",
      "https://netalens.in/api/v1/admin/metrics",
      "https://netalens.in/api/v1/identify",
      "https://netalens.in/api/v1/ask",
    ];

    for (const url of privateUrls) {
      const res = middleware(new NextRequest(url));
      expect(res.headers.get("Cache-Control")).toContain("no-store");
    }
  });

  it("redacts tokens, secrets, passwords, and facial embeddings in structured logs", () => {
    const redacted = redactSensitiveFields({
      actor: "admin-1",
      authorization: "Bearer super-secret-jwt",
      ADMIN_API_KEY: "secret-key-123",
      embedding: [0.12, 0.88],
      nested: { token: "tok-xyz", safeField: "ok" },
    }) as Record<string, any>;

    expect(redacted.actor).toBe("admin-1");
    expect(redacted.authorization).toBe("[REDACTED]");
    expect(redacted.ADMIN_API_KEY).toBe("[REDACTED]");
    expect(redacted.embedding).toBe("[REDACTED]");
    expect(redacted.nested.token).toBe("[REDACTED]");
    expect(redacted.nested.safeField).toBe("ok");

    const logLine = formatStructuredLog("info", "TEST_EVENT", { secret: "dont-leak" });
    expect(logLine).not.toContain("dont-leak");
    expect(logLine).toContain("[REDACTED]");
  });

  it("passes all TEST_PLAN Data-Quality & Release Gate checks", () => {
    const repo = new CivicDataRepository();
    const integrity = repo.getProvenanceAndIntegrityStats();

    // 1. Every claim has a valid source in registry (100% provenance)
    expect(integrity.provenanceCoveragePercent).toBe(100);
    expect(integrity.claimsWithValidSource).toBe(integrity.claimsTotal);

    // 2. No duplicate canonical slugs/IDs
    expect(integrity.politiciansCount).toBe(integrity.uniqueSlugsCount);

    // 3. No negative declared asset values
    expect(integrity.hasNegativeDeclaredAssets).toBe(false);

    // 4. Every Source URL parses validly
    for (const src of repo.getAllSources()) {
      expect(() => new URL(src.url)).not.toThrow();
    }

    // 5. Verify tracked config templates (.env.example if present) and package.json contain no live secrets
    const envExamplePath = resolve(process.cwd(), ".env.example");
    if (existsSync(envExamplePath)) {
      const envExample = readFileSync(envExamplePath, "utf8");
      expect(envExample).not.toMatch(/sk-[a-zA-Z0-9]{20,}/);
      expect(envExample).not.toMatch(/AIza[0-9A-Za-z-_]{30,}/);
    }
    const pkgJson = readFileSync(resolve(process.cwd(), "package.json"), "utf8");
    expect(pkgJson).not.toMatch(/sk-[a-zA-Z0-9]{20,}/);
    expect(pkgJson).not.toMatch(/AIza[0-9A-Za-z-_]{30,}/);
  });
});
