import { describe, it, expect } from "vitest";
import { GET } from "@/app/api/v1/health/route";
import { NextRequest } from "next/server";

describe("Health Check API (/api/v1/health)", () => {
  it("returns 200 with service health metadata", async () => {
    const req = new NextRequest("http://localhost:3000/api/v1/health", {
      headers: { "x-request-id": "health-check-req" },
    });

    const res = await GET(req);
    const json = await res.json();

    expect(res.status).toBe(200);
    expect(json.data.status).toBe("healthy");
    expect(json.data.service).toBe("netalens-api");
    expect(json.data.version).toBe("0.1.0");
    expect(json.data.database).toBeDefined();
    expect(json.meta.requestId).toBe("health-check-req");
  });
});
