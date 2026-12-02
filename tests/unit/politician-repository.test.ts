import { describe, it, expect, beforeEach } from "vitest";
import { CivicDataRepository } from "@/lib/db/repository";

describe("CivicDataRepository", () => {
  let repo: CivicDataRepository;

  beforeEach(() => {
    repo = new CivicDataRepository();
  });

  it("initializes verified seed dataset without duplicate politicians", () => {
    const res = repo.searchPoliticians();
    expect(res.total).toBe(4);
    expect(res.items.length).toBe(4);

    const slugs = res.items.map((i) => i.slug);
    const uniqueSlugs = new Set(slugs);
    expect(uniqueSlugs.size).toBe(slugs.length);
  });

  it("filters politicians by name query case-insensitively", () => {
    const res = repo.searchPoliticians({ q: "modi" });
    expect(res.items.length).toBe(1);
    expect(res.items[0].slug).toBe("narendra-modi");
  });

  it("filters politicians by party", () => {
    const res = repo.searchPoliticians({ party: "INC" });
    expect(res.items.length).toBe(1);
    expect(res.items[0].slug).toBe("rahul-gandhi");
  });

  it("retrieves complete profile with enriched terms, affidavits, and provenance", () => {
    const profile = repo.getProfile("narendra-modi");
    expect(profile).not.toBeNull();
    expect(profile?.displayName).toBe("Narendra Modi");
    expect(profile?.terms.length).toBeGreaterThan(0);
    expect(profile?.affidavits.length).toBeGreaterThan(0);
    expect(profile?.claims.length).toBeGreaterThan(0);
    expect(profile?.sources.length).toBeGreaterThan(0);

    // Verify source provenance is attached to each claim
    for (const claim of profile!.claims) {
      expect(claim.sourceId).toBeDefined();
      expect(claim.sourceName).toBeDefined();
    }
  });

  it("returns verified sources for a politician", () => {
    const sources = repo.getPoliticianSources("60000000-0000-0000-0000-000000000001");
    expect(sources.length).toBeGreaterThan(0);
    expect(sources[0].url).toContain("http");
  });

  it("processes admin claim verification and logs an audit event", () => {
    const queueBefore = repo.getReviewQueue();
    expect(queueBefore.length).toBeGreaterThan(0);

    const claimToVerify = queueBefore[0];
    const verified = repo.verifyClaim(claimToVerify.id, "VERIFIED", "admin-user-uuid", "Confirmed via Gazette");

    expect(verified).not.toBeNull();
    expect(verified?.verificationStatus).toBe("VERIFIED");
    expect(verified?.reviewedBy).toBe("admin-user-uuid");

    // Verify audit log
    const auditLogs = repo.getAuditEvents(claimToVerify.id);
    expect(auditLogs.length).toBeGreaterThan(0);
    expect(auditLogs[0].action).toBe("VERIFY_CLAIM");
    expect((auditLogs[0].afterJson as { verificationStatus?: string }).verificationStatus).toBe("VERIFIED");
  });
});
