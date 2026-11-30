import { describe, it, expect } from "vitest";
import { z } from "zod";

// Provenance validation schema: NO SOURCE -> NO FACT
export const ClaimWithProvenanceSchema = z.object({
  id: z.string().uuid(),
  politicianId: z.string().uuid(),
  fieldName: z.string().min(1),
  valueJson: z.any(),
  sourceId: z.string().uuid({ message: "Provenance rule: Every factual claim requires a valid sourceId" }),
  verificationStatus: z.enum(["VERIFIED", "PENDING_REVIEW", "DISPUTED", "REJECTED"]),
  verifiedAt: z.string().datetime().nullable().optional(),
  reviewedBy: z.string().uuid().nullable().optional(),
});

describe("Source Provenance Core Rule", () => {
  it("rejects claims without source provenance", () => {
    const invalidClaim = {
      id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      politicianId: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6e",
      fieldName: "declared_assets",
      valueJson: { amount: 50000000 },
      sourceId: "", // Missing source ID
      verificationStatus: "VERIFIED",
    };

    const result = ClaimWithProvenanceSchema.safeParse(invalidClaim);
    expect(result.success).toBe(false);
  });

  it("accepts claims with valid source provenance and verified status", () => {
    const validClaim = {
      id: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d",
      politicianId: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6e",
      fieldName: "declared_assets",
      valueJson: { amount: 50000000, currency: "INR" },
      sourceId: "9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6f",
      verificationStatus: "VERIFIED",
      verifiedAt: new Date().toISOString(),
    };

    const result = ClaimWithProvenanceSchema.safeParse(validClaim);
    expect(result.success).toBe(true);
  });
});
