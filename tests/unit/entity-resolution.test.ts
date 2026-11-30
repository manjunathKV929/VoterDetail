import { describe, it, expect } from "vitest";
import {
  EntityResolutionEngine,
  normalizePoliticianName,
  tokenSetSimilarity,
} from "@/lib/resolution/entity-resolution";
import { SEED_POLITICIANS } from "@/lib/db/seed-data";

describe("Entity Resolution Engine", () => {
  const engine = new EntityResolutionEngine();

  it("normalizes Indian political names by stripping honorifics and punctuation", () => {
    expect(normalizePoliticianName("Shri Narendra Modi")).toBe("narendra modi");
    expect(normalizePoliticianName("Dr. Arvind Kejriwal, Adv.")).toBe("arvind kejriwal adv");
    expect(normalizePoliticianName("Smt. Droupadi Murmu")).toBe("droupadi murmu");
    expect(normalizePoliticianName("  rahul  gandhi   ")).toBe("rahul gandhi");
  });

  it("calculates high token similarity despite differing name orders", () => {
    const score = tokenSetSimilarity("Narendra Damodardas Modi", "Modi Narendra");
    expect(score).toBeGreaterThan(0.6);
  });

  it("strictly PREVENTS merging when name matches but states or biological attributes conflict", () => {
    // Two people with similar names in completely different states must NOT merge
    const candidateDifferentState = {
      name: "Rahul Gandhi",
      stateId: "10000000-0000-0000-0000-000000000005", // Gujarat
      dateOfBirth: "1985-01-01", // Different DOB
    };

    const resolution = engine.resolve(candidateDifferentState, SEED_POLITICIANS);

    // Rule: Name similarity alone must not merge politicians!
    expect(resolution.status).not.toBe("EXACT_MATCH");
    expect(resolution.status).not.toBe("CONFIDENT_MATCH");
    expect(resolution.matchedPoliticianId).toBeUndefined();
  });

  it("confidently resolves an entity when name and state correlate", () => {
    const candidateMatching = {
      name: "Shri Narendra Modi",
      stateId: "10000000-0000-0000-0000-000000000001", // UP (Varanasi)
      dateOfBirth: "1950-09-17",
    };

    const resolution = engine.resolve(candidateMatching, SEED_POLITICIANS);
    expect(resolution.status).toBe("CONFIDENT_MATCH");
    expect(resolution.matchedPoliticianId).toBe("60000000-0000-0000-0000-000000000001");
  });

  it("matches definitively on official unique identifier", () => {
    const candidateWithOfficialId = {
      name: "N. Modi",
      officialIdentifier: "narendra-modi",
    };

    const resolution = engine.resolve(candidateWithOfficialId, SEED_POLITICIANS);
    expect(resolution.status).toBe("EXACT_MATCH");
    expect(resolution.confidence).toBe(1.0);
    expect(resolution.matchedPoliticianId).toBe("60000000-0000-0000-0000-000000000001");
  });
});
