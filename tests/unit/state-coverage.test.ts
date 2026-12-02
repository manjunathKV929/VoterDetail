import { describe, it, expect } from "vitest";
import { CivicDataRepository } from "@/lib/db/repository";
import {
  classifyOfficeRole,
  INDIA_STATES_AND_UTS,
  isHistoricalTerm,
} from "@/lib/modules/state-coverage";
import { runIngestionPipeline } from "@/lib/pipeline/runner";

describe("Phase 9 Unit: State Assemblies, CMs, Ministers & Historical Records", () => {
  it("contains authoritative registry of all 28 States and 8 Union Territories", () => {
    const states = INDIA_STATES_AND_UTS.filter((s) => s.type === "State");
    const uts = INDIA_STATES_AND_UTS.filter((s) => s.type === "Union Territory");
    const bicameral = INDIA_STATES_AND_UTS.filter((s) => s.bicameral);

    expect(states.length).toBe(28);
    expect(uts.length).toBe(8);
    expect(INDIA_STATES_AND_UTS.length).toBe(36);
    expect(bicameral.length).toBe(6);
  });

  it("classifies CM, Minister, State Assembly, Parliament, and Historical terms accurately", () => {
    expect(classifyOfficeRole("Chief Minister of Gujarat")).toBe("CHIEF_MINISTER");
    expect(classifyOfficeRole("Cabinet Minister for Finance (Karnataka)")).toBe("MINISTER");
    expect(classifyOfficeRole("Member of Legislative Assembly (Delhi)")).toBe("STATE_ASSEMBLY");
    expect(classifyOfficeRole("Member of Parliament (Lok Sabha)")).toBe("UNION_PARLIAMENT");
    expect(isHistoricalTerm({ endDate: "2014-05-22" })).toBe(true);
    expect(isHistoricalTerm({ endDate: null })).toBe(false);
  });

  it("preserves current office while surfacing historical CM terms in profiles and state detail", () => {
    const repo = new CivicDataRepository();

    const modi = repo.getProfile("narendra-modi")!;
    expect(modi.currentOffice).toBe("Prime Minister of India");
    expect(modi.terms.some((t) => t.officeName === "Chief Minister of Gujarat" && t.isHistorical)).toBe(true);

    const gjDetail = repo.getStateDetail("GJ")!;
    expect(gjDetail.metadata.assemblyName).toBe("Gujarat Legislative Assembly");
    expect(gjDetail.chiefMinisters.length).toBe(1);
    expect(gjDetail.chiefMinisters[0].politicianSlug).toBe("narendra-modi");
    expect(gjDetail.chiefMinisters[0].isHistorical).toBe(true);

    const dlDetail = repo.getStateDetail("DL")!;
    expect(dlDetail.chiefMinisters.some((c) => c.politicianSlug === "arvind-kejriwal")).toBe(true);
    expect(dlDetail.constituencies.some((c) => c.name === "New Delhi")).toBe(true);
  });

  it("filters politicians by CHIEF_MINISTER and HISTORICAL role categories", () => {
    const repo = new CivicDataRepository();

    const cms = repo.searchPoliticians({ roleCategory: "CHIEF_MINISTER" });
    const slugs = cms.items.map((i) => i.slug);
    expect(slugs).toContain("narendra-modi");
    expect(slugs).toContain("arvind-kejriwal");

    const historical = repo.searchPoliticians({ roleCategory: "HISTORICAL" });
    expect(historical.items.length).toBe(3); // Modi (CM GJ), Murmu (Gov JH), Kejriwal (CM DL)
  });

  it("supports ingesting new State Assembly CMs and Cabinet Ministers via pipeline", () => {
    const repo = new CivicDataRepository();
    runIngestionPipeline({
      adapterId: "state-legislature",
      sourceUrl: "https://legislativebodiesinindia.nic.in/karnataka-cabinet",
      repository: repo,
      rawPayload: [
        {
          representative_name: "Shri Siddaramaiah",
          state_code: "KA",
          state_name: "Karnataka",
          constituency: "Varuna",
          office: "Chief Minister of Karnataka",
          party: "Indian National Congress",
          party_abbr: "INC",
          start_date: "2023-05-20",
        },
        {
          representative_name: "Shri D. K. Shivakumar",
          state_code: "KA",
          state_name: "Karnataka",
          constituency: "Kanakapura",
          office: "Deputy Chief Minister & Cabinet Minister (Karnataka)",
          party: "Indian National Congress",
          party_abbr: "INC",
          start_date: "2023-05-20",
        },
      ],
    });

    const kaDetail = repo.getStateDetail("KA")!;
    expect(kaDetail.chiefMinisters.length).toBe(2);
    expect(kaDetail.constituencies.map((c) => c.name)).toContain("Varuna");
  });
});
