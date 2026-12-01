import { describe, it, expect } from "vitest";
import { CivicDataRepository } from "@/lib/db/repository";
import { buildPoliticianComparison } from "@/lib/modules/compare";
import { UNAVAILABLE_LABEL } from "@/lib/formatting/indian-currency";

function collectAllKeys(obj: unknown, keys: string[] = []): string[] {
  if (Array.isArray(obj)) {
    obj.forEach((item) => collectAllKeys(item, keys));
  } else if (obj && typeof obj === "object") {
    for (const [k, v] of Object.entries(obj)) {
      keys.push(k.toLowerCase());
      collectAllKeys(v, keys);
    }
  }
  return keys;
}

describe("Phase 6 Unit: Neutral Comparison Engine", () => {
  const repo = new CivicDataRepository();

  it("normalizes all five civic comparison categories with provenance links", () => {
    const left = repo.getProfile("narendra-modi")!;
    const right = repo.getProfile("rahul-gandhi")!;
    const result = buildPoliticianComparison(left, right);

    expect(result.left.displayName).toBe("Narendra Modi");
    expect(result.right.displayName).toBe("Rahul Gandhi");
    expect(result.categories.map((c) => c.id)).toEqual([
      "identity_office",
      "elections",
      "disclosures",
      "parliamentary_record",
      "political_timeline",
    ]);

    expect(result.differenceCount).toBeGreaterThan(0);

    const disclosures = result.categories.find((c) => c.id === "disclosures")!;
    const assetsRow = disclosures.rows.find((r) => r.key === "declared_assets")!;
    expect(assetsRow.leftValue).toBe("₹3.02 Crore");
    expect(assetsRow.rightValue).toBe("₹20.49 Crore");
    expect(assetsRow.leftSourceUrl).toContain("eci.gov.in");
    expect(assetsRow.rightSourceUrl).toContain("eci.gov.in");
    expect(assetsRow.different).toBe(true);
  });

  it("uses 'Not available in verified sources.' for missing records instead of guessing", () => {
    const modi = repo.getProfile("narendra-modi")!;
    const murmu = repo.getProfile("droupadi-murmu")!;
    const result = buildPoliticianComparison(modi, murmu);

    const disclosures = result.categories.find((c) => c.id === "disclosures")!;
    const assetsRow = disclosures.rows.find((r) => r.key === "declared_assets")!;
    expect(assetsRow.rightValue).toBe(UNAVAILABLE_LABEL);
  });

  it("never produces winner, score, rating, or recommendation fields anywhere in output", () => {
    const left = repo.getProfile("narendra-modi")!;
    const right = repo.getProfile("rahul-gandhi")!;
    const result = buildPoliticianComparison(left, right);

    const allKeys = collectAllKeys(result);
    const forbidden = ["winner", "best", "score", "rating", "recommendation", "ranking"];
    for (const badKey of forbidden) {
      expect(allKeys).not.toContain(badKey);
    }
  });
});
