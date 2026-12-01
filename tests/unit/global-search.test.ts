import { describe, it, expect, beforeEach } from "vitest";
import { CivicDataRepository } from "@/lib/db/repository";

describe("Phase 3: Global Search and Advanced Directory Repository", () => {
  let repo: CivicDataRepository;

  beforeEach(() => {
    repo = new CivicDataRepository();
  });

  it("returns categorized entities for cross-cutting query", () => {
    // "Delhi" matches politician (Kejriwal), party/assembly, constituency, state
    const res = repo.globalSearch("Delhi");
    expect(res.query).toBe("delhi");
    expect(res.totalMatches).toBeGreaterThan(0);
    expect(res.categories.constituencies.length).toBeGreaterThan(0);
    expect(res.categories.constituencies[0].stateName).toBe("Delhi");
  });

  it("resolves Indian political aliases and acronyms", () => {
    // "NaMo" -> Narendra Modi
    const resNaMo = repo.globalSearch("namo");
    expect(resNaMo.categories.politicians.length).toBeGreaterThan(0);
    expect(resNaMo.categories.politicians[0].slug).toBe("narendra-modi");

    // "RG" -> Rahul Gandhi
    const resRG = repo.globalSearch("rg");
    expect(resRG.categories.politicians.length).toBeGreaterThan(0);
    expect(resRG.categories.politicians[0].slug).toBe("rahul-gandhi");

    // "BJP" -> Bharatiya Janata Party
    const resBJP = repo.globalSearch("bjp");
    expect(resBJP.categories.parties.length).toBeGreaterThan(0);
    expect(resBJP.categories.parties[0].abbreviation).toBe("BJP");

    // "PM" -> Prime Minister
    const resPM = repo.globalSearch("pm");
    expect(resPM.categories.offices.length).toBeGreaterThan(0);
  });

  it("handles empty and whitespace search gracefully", () => {
    const res = repo.globalSearch("   ");
    expect(res.totalMatches).toBe(0);
    expect(res.categories.politicians).toEqual([]);
    expect(res.categories.parties).toEqual([]);
    expect(res.categories.constituencies).toEqual([]);
    expect(res.categories.offices).toEqual([]);
    expect(res.categories.sources).toEqual([]);
  });

  it("handles queries with zero matches without throwing", () => {
    const res = repo.globalSearch("nonexistent_fictional_query_xyz");
    expect(res.totalMatches).toBe(0);
    expect(res.categories.politicians.length).toBe(0);
  });

  it("filters politicians by constituency and office", () => {
    // Filter by constituency
    const resCon = repo.searchPoliticians({ constituency: "Varanasi" });
    expect(resCon.items.length).toBe(1);
    expect(resCon.items[0].slug).toBe("narendra-modi");

    // Filter by office
    const resOff = repo.searchPoliticians({ office: "Prime Minister" });
    expect(resOff.items.length).toBe(1);
    expect(resOff.items[0].slug).toBe("narendra-modi");

    const resLoP = repo.searchPoliticians({ office: "Opposition" });
    expect(resLoP.items.length).toBe(1);
    expect(resLoP.items[0].slug).toBe("rahul-gandhi");
  });

  it("retrieves politician profile with hydrated parliamentary activity and sources", () => {
    const profile = repo.getProfile("rahul-gandhi");
    expect(profile).not.toBeNull();
    expect(profile?.parliamentaryActivity.length).toBeGreaterThan(0);

    const activity = profile!.parliamentaryActivity[0];
    expect(activity.house).toContain("Lok Sabha");
    expect(activity.attendancePercentage).toBe(88);
    expect(activity.questionsAsked).toBe(18);
    expect(activity.debatesParticipated).toBe(12);
    expect(activity.sourceName).toBeDefined();
    expect(activity.sourceUrl).toContain("sansad.in");
  });
});
