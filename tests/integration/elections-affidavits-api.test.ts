import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getPoliticianElections } from "@/app/api/v1/politicians/[id]/elections/route";
import { GET as getPoliticianAffidavits } from "@/app/api/v1/politicians/[id]/affidavits/route";

describe("Phase 5 Integration: Elections & Affidavits API Routes", () => {
  it("GET /api/v1/politicians/[id]/elections returns enriched results, metrics, and ECI provenance", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians/narendra-modi/elections");
    const res = await getPoliticianElections(req, { params: Promise.resolve({ id: "narendra-modi" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.politicianName).toBe("Narendra Modi");
    expect(json.data.summary.totalContestsVerified).toBe(1);
    expect(json.data.summary.electionsWon).toBe(1);
    expect(json.data.results[0].constituencyName).toBe("Varanasi");
    expect(json.data.results[0].sourceUrl).toContain("eci.gov.in");
    expect(json.meta.count).toBe(1);
  });

  it("GET /api/v1/politicians/[id]/affidavits returns Form 26 financial, education, and Item 5 legal disclosures", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians/rahul-gandhi/affidavits");
    const res = await getPoliticianAffidavits(req, { params: Promise.resolve({ id: "rahul-gandhi" }) });
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.politicianName).toBe("Rahul Gandhi");
    expect(json.data.summary.latestDeclaredAssets).toBe(204900000);
    expect(json.data.summary.latestDeclaredLiabilities).toBe(4970000);
    expect(json.data.summary.latestPendingCasesDisclosed).toBe(8);
    expect(json.data.summary.latestConvictionsDisclosed).toBe(0);
    expect(json.data.educationRecords.length).toBeGreaterThan(0);
    expect(json.data.educationRecords[0].institution).toContain("Cambridge");
    expect(json.meta.affidavitCount).toBe(1);
    expect(json.meta.educationCount).toBe(1);
  });

  it("gracefully handles profiles without direct election/affidavit records without fabricating data", async () => {
    const eReq = new NextRequest("http://localhost:3000/api/v1/politicians/droupadi-murmu/elections");
    const eRes = await getPoliticianElections(eReq, { params: Promise.resolve({ id: "droupadi-murmu" }) });
    const eJson = await eRes.json();

    expect(eRes.status).toBe(200);
    expect(eJson.data.results).toEqual([]);
    expect(eJson.data.summary.totalContestsVerified).toBe(0);

    const aReq = new NextRequest("http://localhost:3000/api/v1/politicians/droupadi-murmu/affidavits");
    const aRes = await getPoliticianAffidavits(aReq, { params: Promise.resolve({ id: "droupadi-murmu" }) });
    const aJson = await aRes.json();

    expect(aRes.status).toBe(200);
    expect(aJson.data.affidavits).toEqual([]);
    expect(aJson.data.summary.latestDeclaredAssets).toBeNull();
  });

  it("returns 404 for unknown politician on elections and affidavits routes", async () => {
    const eRes = await getPoliticianElections(
      new NextRequest("http://localhost:3000/api/v1/politicians/unknown-id/elections"),
      { params: Promise.resolve({ id: "unknown-id" }) }
    );
    expect(eRes.status).toBe(404);

    const aRes = await getPoliticianAffidavits(
      new NextRequest("http://localhost:3000/api/v1/politicians/unknown-id/affidavits"),
      { params: Promise.resolve({ id: "unknown-id" }) }
    );
    expect(aRes.status).toBe(404);
  });
});
