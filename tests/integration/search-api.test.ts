import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as globalSearchRoute } from "@/app/api/v1/search/route";
import { GET as getPoliticians } from "@/app/api/v1/politicians/route";

describe("Phase 3: Search and Advanced Filter API Integration", () => {
  it("GET /api/v1/search returns categorized results with envelope", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/search?q=modi");
    const res = await globalSearchRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data).toBeDefined();
    expect(json.data.politicians).toBeInstanceOf(Array);
    expect(json.data.politicians.length).toBeGreaterThan(0);
    expect(json.data.politicians[0].slug).toBe("narendra-modi");
    expect(json.meta.requestId).toBeDefined();
    expect(json.meta.query).toBe("modi");
    expect(json.meta.totalMatches).toBeGreaterThan(0);
  });

  it("GET /api/v1/search returns constituency match for geographical query", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/search?q=Rae%20Bareli");
    const res = await globalSearchRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.constituencies.length).toBeGreaterThan(0);
    expect(json.data.constituencies[0].name).toBe("Rae Bareli");
    expect(json.data.constituencies[0].house).toBe("Lok Sabha");
  });

  it("GET /api/v1/search handles empty query without errors", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/search");
    const res = await globalSearchRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.politicians).toEqual([]);
    expect(json.meta.totalMatches).toBe(0);
  });

  it("GET /api/v1/politicians supports filtering by constituency", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians?constituency=Varanasi");
    const res = await getPoliticians(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.length).toBe(1);
    expect(json.data[0].slug).toBe("narendra-modi");
  });

  it("GET /api/v1/politicians supports filtering by office", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/politicians?office=President");
    const res = await getPoliticians(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.length).toBe(1);
    expect(json.data[0].slug).toBe("droupadi-murmu");
  });
});
