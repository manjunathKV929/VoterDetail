import { describe, it, expect, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { GET as healthRoute } from "@/app/api/v1/health/route";
import { GET as metricsRoute } from "@/app/api/v1/admin/metrics/route";

describe("Phase 10 Integration: Health Readiness & Protected Admin Metrics", () => {
  const originalAdminKey = process.env.ADMIN_API_KEY;

  afterEach(() => {
    if (originalAdminKey === undefined) {
      delete process.env.ADMIN_API_KEY;
    } else {
      process.env.ADMIN_API_KEY = originalAdminKey;
    }
  });

  it("GET /api/v1/health returns readiness, provenance coverage, and healthy status", async () => {
    const res = await healthRoute(new NextRequest("http://localhost:3000/api/v1/health"));
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("healthy");
    expect(json.data.readiness.politiciansIndexed).toBeGreaterThanOrEqual(4);
    expect(json.data.readiness.sourcesVerified).toBeGreaterThanOrEqual(5);
    expect(json.data.readiness.provenanceCoveragePercent).toBe(100);
  });

  it("GET /api/v1/admin/metrics enforces RBAC and exposes observability + integrity metrics", async () => {
    const userRes = await metricsRoute(
      new NextRequest("http://localhost:3000/api/v1/admin/metrics", {
        headers: { "x-netalens-role": "USER" },
      })
    );
    expect(userRes.status).toBe(403);

    process.env.ADMIN_API_KEY = "prod-metrics-key";
    const unauthRes = await metricsRoute(new NextRequest("http://localhost:3000/api/v1/admin/metrics"));
    expect(unauthRes.status).toBe(401);

    const okRes = await metricsRoute(
      new NextRequest("http://localhost:3000/api/v1/admin/metrics", {
        headers: { Authorization: "Bearer prod-metrics-key" },
      })
    );
    const okJson = await okRes.json();
    expect(okRes.status).toBe(200);
    expect(okJson.data.runtime.uptimeSeconds).toBeGreaterThanOrEqual(0);
    expect(okJson.data.dataIntegrity.provenanceCoveragePercent).toBe(100);
  });
});
