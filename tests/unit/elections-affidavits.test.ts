import { describe, it, expect } from "vitest";
import {
  formatINRCompact,
  formatINRExact,
  formatIndianVotes,
  formatVotePercentage,
  UNAVAILABLE_LABEL,
} from "@/lib/formatting/indian-currency";
import {
  computeElectionMetrics,
  computeAffidavitSummary,
  EnrichedElectionResult,
  EnrichedAffidavit,
  EnrichedEducationRecord,
} from "@/lib/modules/elections-affidavits";
import { CivicDataRepository } from "@/lib/db/repository";

describe("Phase 5: Indian Numbering Formatting", () => {
  it("formats Crores, Lakhs, and exact INR safely", () => {
    expect(formatINRCompact(30206000)).toBe("₹3.02 Crore");
    expect(formatINRCompact(4970000)).toBe("₹49.70 Lakh");
    expect(formatINRCompact(50000)).toBe("₹50,000");
    expect(formatINRCompact(0)).toBe("₹0");
    expect(formatINRCompact(null)).toBe(UNAVAILABLE_LABEL);
    expect(formatINRCompact(undefined)).toBe(UNAVAILABLE_LABEL);

    expect(formatINRExact(204900000)).toBe("₹20,49,00,000");
    expect(formatINRExact(null)).toBeNull();
  });

  it("formats votes and percentages safely", () => {
    expect(formatIndianVotes(612970)).toBe("6,12,970");
    expect(formatIndianVotes(null)).toBe(UNAVAILABLE_LABEL);
    expect(formatVotePercentage("54.24")).toBe("54.24%");
    expect(formatVotePercentage(undefined)).toBe(UNAVAILABLE_LABEL);
  });
});

describe("Phase 5: Election and Affidavit Computation Modules", () => {
  it("computes neutral election metrics from verified results", () => {
    const sampleResults: EnrichedElectionResult[] = [
      {
        id: "r1",
        electionId: "e1",
        politicianId: "p1",
        electionYear: 2019,
        votes: 500000,
        votePercentage: "50.50",
        rank: 1,
        result: "WON",
        sourceId: "s1",
      },
      {
        id: "r2",
        electionId: "e2",
        politicianId: "p1",
        electionYear: 2024,
        votes: 612970,
        votePercentage: "54.24",
        rank: 1,
        result: "WON",
        sourceId: "s1",
      },
    ];

    const metrics = computeElectionMetrics(sampleResults);
    expect(metrics.totalContestsVerified).toBe(2);
    expect(metrics.electionsWon).toBe(2);
    expect(metrics.latestElectionYear).toBe(2024);
    expect(metrics.latestVotePercentage).toBe(54.24);
    expect(metrics.highestVotePercentage).toBe(54.24);
    expect(metrics.totalVotesPolledAcrossRecords).toBe(1112970);
  });

  it("handles zero election records gracefully without fabricating statistics", () => {
    const metrics = computeElectionMetrics([]);
    expect(metrics.totalContestsVerified).toBe(0);
    expect(metrics.electionsWon).toBe(0);
    expect(metrics.latestElectionYear).toBeNull();
    expect(metrics.latestVotePercentage).toBeNull();
  });

  it("computes affidavit financial summary and legal disclosure counts accurately", () => {
    const affidavits: EnrichedAffidavit[] = [
      {
        id: "a1",
        politicianId: "p2",
        electionId: "e1",
        electionYear: 2024,
        declaredAssets: 204900000,
        declaredLiabilities: 4970000,
        disclosures: [
          {
            id: "ld1",
            affidavitId: "a1",
            pendingCases: 8,
            convictions: 0,
            notes: "Pending matters disclosed.",
            sourceId: "s1",
          },
        ],
        sourceId: "s1",
      },
    ];

    const education: EnrichedEducationRecord[] = [
      {
        id: "ed1",
        politicianId: "p2",
        qualification: "M.Phil",
        institution: "University of Cambridge",
        year: "1995",
        sourceId: "s1",
      },
    ];

    const summary = computeAffidavitSummary(affidavits, education);
    expect(summary.affidavitCount).toBe(1);
    expect(summary.latestElectionYear).toBe(2024);
    expect(summary.latestDeclaredAssets).toBe(204900000);
    expect(summary.latestDeclaredLiabilities).toBe(4970000);
    expect(summary.latestNetDeclaredPosition).toBe(199930000);
    expect(summary.latestPendingCasesDisclosed).toBe(8);
    expect(summary.latestConvictionsDisclosed).toBe(0);
    expect(summary.educationCount).toBe(1);
  });

  it("hydrates structured education records and enriched election/affidavit provenance in repository", () => {
    const repo = new CivicDataRepository();
    const modi = repo.getProfile("narendra-modi");
    expect(modi).not.toBeNull();
    expect(modi?.educationRecords.length).toBeGreaterThan(0);
    expect(modi?.educationRecords[0].institution).toBe("Gujarat University");
    expect(modi?.elections[0].constituencyName).toBe("Varanasi");
    expect(modi?.elections[0].partyAbbreviation).toBe("BJP");
    expect(modi?.electionSummary.electionsWon).toBe(1);
    expect(modi?.affidavitSummary.latestPendingCasesDisclosed).toBe(0);
  });
});
