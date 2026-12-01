import { describe, it, expect } from "vitest";
import { NextRequest } from "next/server";
import { GET as compareRoute } from "@/app/api/v1/compare/route";

describe("Phase 6 Integration: Compare REST API", () => {
  it("GET /api/v1/compare?left=...&right=... returns normalized categories with zero winner field", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/compare?left=narendra-modi&right=rahul-gandhi");
    const res = await compareRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.left.slug).toBe("narendra-modi");
    expect(json.data.right.slug).toBe("rahul-gandhi");
    expect(json.data.categories.length).toBe(5);
    expect(json.data.winner).toBeUndefined();
    expect(JSON.stringify(json.data)).not.toContain('"winner"');
    expect(json.meta.categoryCount).toBe(5);
    expect(json.meta.requestId).toBeDefined();
  });

  it("supports UUIDs in addition to slugs", async () => {
    const req = new NextRequest(
      "http://localhost:3000/api/v1/compare?left=60000000-0000-0000-0000-000000000001&right=60000000-0000-0000-0000-000000000004"
    );
    const res = await compareRoute(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.left.displayName).toBe("Narendra Modi");
    expect(json.data.right.displayName).toBe("Arvind Kejriwal");
  });

  it("returns 400 when left/right missing or identical", async () => {
    const missingRes = await compareRoute(new NextRequest("http://localhost:3000/api/v1/compare?left=narendra-modi"));
    expect(missingRes.status).toBe(400);

    const sameRes = await compareRoute(
      new NextRequest("http://localhost:3000/api/v1/compare?left=narendra-modi&right=narendra-modi")
    );
    expect(sameRes.status).toBe(400);
  });

  it("returns 404 when either politician does not exist", async () => {
    const res = await compareRoute(
      new NextRequest("http://localhost:3000/api/v1/compare?left=narendra-modi&right=non-existent-slug")
    );
    const json = await res.json();

    expect(res.status).toBe(404);
    expect(json.error.code).toBe("NOT_FOUND");
  });
});
