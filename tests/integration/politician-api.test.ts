import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getPoliticians } from "@/app/api/v1/politicians/route";
import { GET as getPoliticianById } from "@/app/api/v1/politicians/[id]/route";
import { GET as getPoliticianSources } from "@/app/api/v1/politicians/[id]/sources/route";
import { GET as getReviewQueue } from "@/app/api/v1/admin/review-queue/route";
import { POST as verifyClaim } from "@/app/api/v1/admin/claims/[id]/verify/route";

describe("Politician Directory API Routes", () => {
  it("GET /api/v1/politicians returns list with standard envelope", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians?q=modi");
    const res = await getPoliticians(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toBeInstanceOf(Array);
    expect(json.data.length).toBe(1);
    expect(json.data[0].slug).toBe("narendra-modi");
    expect(json.meta.requestId).toBeDefined();
    expect(json.meta.total).toBe(1);
  });

  it("GET /api/v1/politicians/[id] returns full profile", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians/rahul-gandhi");
    const res = await getPoliticianById(req, { params: Promise.resolve({ id: "rahul-gandhi" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.displayName).toBe("Rahul Gandhi");
    expect(json.data.party).toContain("Congress");
    expect(json.data.affidavits.length).toBeGreaterThan(0);
    expect(json.data.sources.length).toBeGreaterThan(0);
  });

  it("GET /api/v1/politicians/[id] returns 404 for non-existent politician", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians/non-existent-person");
    const res = await getPoliticianById(req, { params: Promise.resolve({ id: "non-existent-person" }) });
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.error.code).toBe("NOT_FOUND");
    expect(json.meta.requestId).toBeDefined();
  });

  it("GET /api/v1/politicians/[id]/sources returns source provenance list", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians/narendra-modi/sources");
    const res = await getPoliticianSources(req, { params: Promise.resolve({ id: "narendra-modi" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.length).toBeGreaterThan(0);
    expect(json.data[0].sourceType).toBeDefined();
  });

  it("Admin workflow: GET review queue and POST claim verification", async () => {
    // 1. Fetch queue
    const queueReq = new NextRequest("http://localhost:3000/api/v1/admin/review-queue");
    const queueRes = await getReviewQueue(queueReq);
    const queueJson = await queueRes.json();

    expect(queueRes.status).toBe(200);
    expect(queueJson.data.length).toBeGreaterThan(0);

    const targetClaimId = queueJson.data[0].id;

    // 2. Verify claim
    const verifyReq = new NextRequest(`http://localhost:3000/api/v1/admin/claims/${targetClaimId}/verify`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        status: "VERIFIED",
        notes: "Approved in automated API test",
      }),
    });

    const verifyRes = await verifyClaim(verifyReq, { params: Promise.resolve({ id: targetClaimId }) });
    const verifyJson = await verifyRes.json();

    expect(verifyRes.status).toBe(200);
    expect(verifyJson.data.claim.verificationStatus).toBe("VERIFIED");
    expect(verifyJson.data.auditLogged).toBe(true);
  });
});
