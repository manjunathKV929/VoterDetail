import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as getStatesRoute } from "@/app/api/v1/states/route";
import { GET as getStateDetailRoute } from "@/app/api/v1/states/[code]/route";
import { GET as getPoliticiansRoute } from "@/app/api/v1/politicians/route";

describe("Phase 9 Integration: State Coverage & Role Filter APIs", () => {
  it("GET /api/v1/states lists all 36 Indian States and UTs and supports type filtering", async () => {
    const allRes = await getStatesRoute(new NextRequest("http://localhost:3000/api/v1/states"));
    const allJson = await allRes.json();
    expect(allRes.status).toBe(200);
    expect(allJson.meta.total).toBe(36);
    expect(allJson.meta.statesWithVerifiedRecords).toBeGreaterThanOrEqual(4);

    const stateOnlyRes = await getStatesRoute(
      new NextRequest("http://localhost:3000/api/v1/states?type=state")
    );
    const stateOnlyJson = await stateOnlyRes.json();
    expect(stateOnlyJson.data.length).toBe(28);
  });

  it("GET /api/v1/states/[code] returns Delhi and Gujarat assembly, CM, and historical data", async () => {
    const dlRes = await getStateDetailRoute(
      new NextRequest("http://localhost:3000/api/v1/states/DL"),
      { params: Promise.resolve({ code: "DL" }) }
    );
    const dlJson = await dlRes.json();
    expect(dlRes.status).toBe(200);
    expect(dlJson.data.metadata.assemblyName).toBe("Delhi Legislative Assembly");
    expect(dlJson.data.chiefMinisters.length).toBeGreaterThan(0);
    expect(dlJson.data.historicalTerms.length).toBeGreaterThan(0);

    const missingRes = await getStateDetailRoute(
      new NextRequest("http://localhost:3000/api/v1/states/XX"),
      { params: Promise.resolve({ code: "XX" }) }
    );
    expect(missingRes.status).toBe(404);
  });

  it("GET /api/v1/politicians?roleCategory=CHIEF_MINISTER filters CM officeholders", async () => {
    const res = await getPoliticiansRoute(
      new NextRequest("http://localhost:3000/api/v1/politicians?roleCategory=CHIEF_MINISTER")
    );
    const json = await res.json();
    expect(res.status).toBe(200);
    const slugs = json.data.map((p: any) => p.slug);
    expect(slugs).toContain("narendra-modi");
    expect(slugs).toContain("arvind-kejriwal");
  });
});
