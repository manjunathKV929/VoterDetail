import { describe, it, expect, afterEach } from "vitest";
import { NextRequest } from "next/server";
import { POST as importSourceRoute } from "@/app/api/v1/admin/sources/import/route";
import { GET as reviewQueueRoute } from "@/app/api/v1/admin/review-queue/route";
import { GET as getClaimRoute } from "@/app/api/v1/claims/[id]/route";
import { GET as getSourceRoute } from "@/app/api/v1/sources/[id]/route";

describe("Phase 4 Integration: Admin Ingestion, Security & Evidence APIs", () => {
  const originalAdminKey = process.env.ADMIN_API_KEY;

  afterEach(() => {
    if (originalAdminKey === undefined) {
      delete process.env.ADMIN_API_KEY;
    } else {
      process.env.ADMIN_API_KEY = originalAdminKey;
    }
  });

  it("POST /api/v1/admin/sources/import ingests ECI batch, populates Review Queue, and exposes Evidence APIs", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/admin/sources/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adapterId: "eci-affidavit",
        sourceUrl: "https://affidavit.eci.gov.in/general-2024-test",
        sourceName: "ECI 2024 Test Batch",
        payload: {
          records: [
            {
              candidate_name: "Smt. Supriya Sule",
              state_code: "MH",
              state_name: "Maharashtra",
              constituency: "Baramati",
              house: "Lok Sabha",
              party: "Nationalist Congress Party (Sharadchandra Pawar)",
              party_abbr: "NCP-SP",
              election_year: 2024,
              declared_assets: 1660000000,
              declared_liabilities: 0,
              pending_cases: 0,
              result: "WON",
            },
          ],
        },
      }),
    });

    const res = await importSourceRoute(req);
    const json = await res.json();

    expect(res.status).toBe(201);
    expect(json.data.status).toBe("COMPLETED");
    expect(json.data.reviewQueueClaimIds.length).toBeGreaterThan(0);
    expect(json.meta.auditLogged).toBe(true);

    const claimId = json.data.reviewQueueClaimIds[0];
    const sourceId = json.data.sourceId;

    // Inspect created claim via GET /api/v1/claims/[id]
    const claimRes = await getClaimRoute(
      new NextRequest(`http://localhost:3000/api/v1/claims/${claimId}`),
      { params: Promise.resolve({ id: claimId }) }
    );
    const claimJson = await claimRes.json();
    expect(claimRes.status).toBe(200);
    expect(claimJson.data.verificationStatus).toBe("PENDING_REVIEW");
    expect(claimJson.data.source.url).toBe("https://affidavit.eci.gov.in/general-2024-test");

    // Inspect created source via GET /api/v1/sources/[id]
    const sourceRes = await getSourceRoute(
      new NextRequest(`http://localhost:3000/api/v1/sources/${sourceId}`),
      { params: Promise.resolve({ id: sourceId }) }
    );
    const sourceJson = await sourceRes.json();
    expect(sourceRes.status).toBe(200);
    expect(sourceJson.data.sourceType).toBe("OFFICIAL_ECI");

    // Inspect Review Queue & Audit metadata
    const rqRes = await reviewQueueRoute(new NextRequest("http://localhost:3000/api/v1/admin/review-queue"));
    const rqJson = await rqRes.json();
    expect(rqRes.status).toBe(200);
    expect(rqJson.data.some((c: any) => c.id === claimId)).toBe(true);
    expect(rqJson.meta.auditEvents.length).toBeGreaterThan(0);
    expect(rqJson.meta.snapshots.length).toBeGreaterThan(0);
  });

  it("rejects SSRF / untrusted source URLs with 403", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/admin/sources/import", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        adapterId: "eci-affidavit",
        sourceUrl: "https://169.254.169.254/latest/meta-data",
        payload: [],
      }),
    });

    const res = await importSourceRoute(req);
    const json = await res.json();
    expect(res.status).toBe(403);
    expect(json.error.code).toBe("SSRF_OR_DISALLOWED_SOURCE");
  });

  it("enforces Admin RBAC (403 for USER role and 401 when ADMIN_API_KEY is missing/invalid)", async () => {
    // 1. Explicit USER role rejected with 403
    const forbiddenReq = new NextRequest("http://localhost:3000/api/v1/admin/sources/import", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-netalens-role": "USER",
      },
      body: JSON.stringify({
        adapterId: "eci-affidavit",
        sourceUrl: "https://affidavit.eci.gov.in/test",
        payload: [],
      }),
    });
    const forbiddenRes = await importSourceRoute(forbiddenReq);
    expect(forbiddenRes.status).toBe(403);

    // 2. Missing bearer token rejected with 401 when ADMIN_API_KEY is set
    process.env.ADMIN_API_KEY = "test-secret-admin-key";
    const unauthReq = new NextRequest("http://localhost:3000/api/v1/admin/review-queue");
    const unauthRes = await reviewQueueRoute(unauthReq);
    expect(unauthRes.status).toBe(401);

    // 3. Valid bearer token passes with 200
    const authReq = new NextRequest("http://localhost:3000/api/v1/admin/review-queue", {
      headers: { Authorization: "Bearer test-secret-admin-key" },
    });
    const authRes = await reviewQueueRoute(authReq);
    expect(authRes.status).toBe(200);
  });
});
