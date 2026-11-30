import { describe, it, expect } from "vitest";
import { successResponse, errorResponse } from "@/lib/api/response";

describe("API Response Envelopes", () => {
  it("generates a standardized success envelope with requestId and timestamp", async () => {
    const data = { id: "test-id", name: "Civic Representative" };
    const response = successResponse(data, { requestId: "custom-req-123" });
    const json = await response.json();

    expect(response.status).toBe(200);
    expect(json.data).toEqual(data);
    expect(json.meta.requestId).toBe("custom-req-123");
    expect(json.meta.timestamp).toBeDefined();
    expect(response.headers.get("X-Request-ID")).toBe("custom-req-123");
  });

  it("generates a standardized error envelope without leaking internal details", async () => {
    const response = errorResponse("VALIDATION_ERROR", "Field 'state' is required.", 400, [
      { field: "state", message: "Required" },
    ]);
    const json = await response.json();

    expect(response.status).toBe(400);
    expect(json.error.code).toBe("VALIDATION_ERROR");
    expect(json.error.message).toBe("Field 'state' is required.");
    expect(json.error.details).toHaveLength(1);
    expect(json.meta.requestId).toBeDefined();
    // Verify no internal stack trace or SQL leakage
    expect(json.error).not.toHaveProperty("stack");
    expect(json.error).not.toHaveProperty("sql");
  });
});
