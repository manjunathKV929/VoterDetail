import { Affidavit, EducationRecord, ElectionResult, LegalDisclosure } from "../db/types";

export interface EnrichedElectionResult extends ElectionResult {
  electionYear?: number;
  electionType?: string;
  house?: string;
  constituencyName?: string;
  partyName?: string;
  partyAbbreviation?: string;
  sourceName?: string;
  sourceUrl?: string;
}

export interface EnrichedAffidavit extends Affidavit {
  electionYear?: number;
  electionType?: string;
  disclosures?: LegalDisclosure[];
  sourceName?: string;
  sourceUrl?: string;
  sourceRetrievedAt?: string;
}

export interface EnrichedEducationRecord extends EducationRecord {
  sourceName?: string;
  sourceUrl?: string;
}

export interface ElectionSummaryMetrics {
  totalContestsVerified: number;
  electionsWon: number;
  latestElectionYear: number | null;
  latestVotePercentage: number | null;
  highestVotePercentage: number | null;
  totalVotesPolledAcrossRecords: number;
}

export interface AffidavitFinancialSummary {
  affidavitCount: number;
  latestElectionYear: number | null;
  latestDeclaredAssets: number | null;
  latestDeclaredLiabilities: number | null;
  latestNetDeclaredPosition: number | null;
  latestPendingCasesDisclosed: number | null;
  latestConvictionsDisclosed: number | null;
  educationCount: number;
}

/**
 * Computes neutral, descriptive election metrics strictly from verified ElectionResult rows.
 */
export function computeElectionMetrics(results: EnrichedElectionResult[]): ElectionSummaryMetrics {
  if (!results || results.length === 0) {
    return {
      totalContestsVerified: 0,
      electionsWon: 0,
      latestElectionYear: null,
      latestVotePercentage: null,
      highestVotePercentage: null,
      totalVotesPolledAcrossRecords: 0,
    };
  }

  const sorted = [...results].sort((a, b) => (b.electionYear || 0) - (a.electionYear || 0));
  const latest = sorted[0];

  let electionsWon = 0;
  let totalVotes = 0;
  let highestPct: number | null = null;

  for (const r of sorted) {
    if (r.result?.toUpperCase() === "WON") {
      electionsWon++;
    }
    if (r.votes !== undefined && r.votes !== null) {
      const v = Number(r.votes);
      if (!Number.isNaN(v)) totalVotes += v;
    }
    if (r.votePercentage !== undefined && r.votePercentage !== null) {
      const p = Number(r.votePercentage);
      if (!Number.isNaN(p) && (highestPct === null || p > highestPct)) {
        highestPct = p;
      }
    }
  }

  const latestPctRaw =
    latest.votePercentage !== undefined && latest.votePercentage !== null
      ? Number(latest.votePercentage)
      : null;

  return {
    totalContestsVerified: sorted.length,
    electionsWon,
    latestElectionYear: latest.electionYear ?? null,
    latestVotePercentage: latestPctRaw !== null && !Number.isNaN(latestPctRaw) ? latestPctRaw : null,
    highestVotePercentage: highestPct,
    totalVotesPolledAcrossRecords: totalVotes,
  };
}

/**
 * Computes neutral affidavit summary metrics from sworn candidate disclosures.
 * Note: "Declared assets minus liabilities" represents self-declared figures, never audited net worth.
 */
export function computeAffidavitSummary(
  affidavits: EnrichedAffidavit[],
  educationRecords: EnrichedEducationRecord[] = []
): AffidavitFinancialSummary {
  if (!affidavits || affidavits.length === 0) {
    return {
      affidavitCount: 0,
      latestElectionYear: null,
      latestDeclaredAssets: null,
      latestDeclaredLiabilities: null,
      latestNetDeclaredPosition: null,
      latestPendingCasesDisclosed: null,
      latestConvictionsDisclosed: null,
      educationCount: educationRecords.length,
    };
  }

  const sorted = [...affidavits].sort((a, b) => (b.electionYear || 0) - (a.electionYear || 0));
  const latest = sorted[0];

  const assets =
    latest.declaredAssets !== undefined && latest.declaredAssets !== null
      ? Number(latest.declaredAssets)
      : null;
  const liabilities =
    latest.declaredLiabilities !== undefined && latest.declaredLiabilities !== null
      ? Number(latest.declaredLiabilities)
      : null;

  const validAssets = assets !== null && !Number.isNaN(assets) ? assets : null;
  const validLiabilities = liabilities !== null && !Number.isNaN(liabilities) ? liabilities : null;
  const netDeclared =
    validAssets !== null ? validAssets - (validLiabilities ?? 0) : null;

  const latestDisclosure = latest.disclosures?.[0];

  return {
    affidavitCount: sorted.length,
    latestElectionYear: latest.electionYear ?? null,
    latestDeclaredAssets: validAssets,
    latestDeclaredLiabilities: validLiabilities,
    latestNetDeclaredPosition: netDeclared,
    latestPendingCasesDisclosed:
      latestDisclosure?.pendingCases !== undefined ? latestDisclosure.pendingCases : null,
    latestConvictionsDisclosed:
      latestDisclosure?.convictions !== undefined ? latestDisclosure.convictions : null,
    educationCount: educationRecords.length > 0 ? educationRecords.length : latest.education ? 1 : 0,
  };
}
