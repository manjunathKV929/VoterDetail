import { PoliticianProfile } from "../db/repository";
import {
  formatIndianVotes,
  formatINRCompact,
  formatINRExact,
  formatVotePercentage,
  UNAVAILABLE_LABEL,
} from "../formatting/indian-currency";

export type ComparisonCategoryId =
  | "identity_office"
  | "elections"
  | "disclosures"
  | "parliamentary_record"
  | "political_timeline";

export interface ComparisonMetricRow {
  key: string;
  category: ComparisonCategoryId;
  categoryLabel: string;
  label: string;
  leftValue: string;
  rightValue: string;
  leftSubtext?: string;
  rightSubtext?: string;
  leftSourceName?: string;
  leftSourceUrl?: string;
  rightSourceName?: string;
  rightSourceUrl?: string;
  different: boolean;
}

export interface ComparisonCategoryGroup {
  id: ComparisonCategoryId;
  title: string;
  rows: ComparisonMetricRow[];
}

export interface ComparisonSubjectSummary {
  id: string;
  slug: string;
  displayName: string;
  canonicalName: string;
  currentOffice: string;
  party: string;
  partyAbbreviation?: string;
  state: string;
  constituency: string;
  house: string;
  verificationStatus: string;
  lastVerifiedAt: string;
  sourcesCount: number;
}

export interface NormalizedComparisonResult {
  left: ComparisonSubjectSummary;
  right: ComparisonSubjectSummary;
  categories: ComparisonCategoryGroup[];
  differenceCount: number;
  neutralityNotice: string;
}

function summarizeSubject(profile: PoliticianProfile): ComparisonSubjectSummary {
  return {
    id: profile.id,
    slug: profile.slug,
    displayName: profile.displayName,
    canonicalName: profile.name,
    currentOffice: profile.currentOffice,
    party: profile.party,
    partyAbbreviation: profile.partyAbbreviation,
    state: profile.state,
    constituency: profile.constituency,
    house: profile.house,
    verificationStatus: profile.verification.status,
    lastVerifiedAt: profile.verification.lastVerifiedAt,
    sourcesCount: profile.sources.length,
  };
}

function areDifferent(a: string, b: string): boolean {
  const normA = a.trim().toLowerCase();
  const normB = b.trim().toLowerCase();
  if (normA === UNAVAILABLE_LABEL.toLowerCase() && normB === UNAVAILABLE_LABEL.toLowerCase()) {
    return false;
  }
  return normA !== normB;
}

function formatEducationValue(profile: PoliticianProfile): {
  value: string;
  sourceName?: string;
  sourceUrl?: string;
} {
  if (profile.educationRecords.length > 0) {
    const ed = profile.educationRecords[0];
    const parts = [ed.qualification, ed.institution, ed.year ? `(${ed.year})` : null].filter(Boolean);
    return {
      value: parts.join(", ") || UNAVAILABLE_LABEL,
      sourceName: ed.sourceName,
      sourceUrl: ed.sourceUrl,
    };
  }
  const latestAffidavit = profile.affidavits[0];
  if (latestAffidavit?.education) {
    return {
      value: latestAffidavit.education,
      sourceName: latestAffidavit.sourceName,
      sourceUrl: latestAffidavit.sourceUrl,
    };
  }
  return { value: UNAVAILABLE_LABEL };
}

function formatTimelineValue(profile: PoliticianProfile): {
  value: string;
  sourceName?: string;
  sourceUrl?: string;
} {
  if (!profile.terms || profile.terms.length === 0) {
    return { value: UNAVAILABLE_LABEL };
  }
  const summary = profile.terms
    .map((t) => `${t.officeName || "Public Office"} (${t.startDate || "?"} – ${t.endDate || "Present"})`)
    .join("; ");
  return {
    value: summary,
    sourceName: profile.terms[0].sourceName,
    sourceUrl: profile.terms[0].sourceUrl,
  };
}

/**
 * Normalizes two verified PoliticianProfiles into side-by-side factual comparison categories.
 * Strictly neutral: never computes a ranking, score, or "winner" field.
 */
export function buildPoliticianComparison(
  left: PoliticianProfile,
  right: PoliticianProfile
): NormalizedComparisonResult {
  const leftTermSrc = left.terms[0];
  const rightTermSrc = right.terms[0];
  const leftElec = left.elections[0];
  const rightElec = right.elections[0];
  const leftAff = left.affidavits[0];
  const rightAff = right.affidavits[0];
  const leftParl = left.parliamentaryActivity[0];
  const rightParl = right.parliamentaryActivity[0];

  const leftEd = formatEducationValue(left);
  const rightEd = formatEducationValue(right);
  const leftTimeline = formatTimelineValue(left);
  const rightTimeline = formatTimelineValue(right);

  const makeRow = (
    key: string,
    category: ComparisonCategoryId,
    categoryLabel: string,
    label: string,
    leftVal: string,
    rightVal: string,
    opts?: {
      leftSubtext?: string;
      rightSubtext?: string;
      leftSourceName?: string;
      leftSourceUrl?: string;
      rightSourceName?: string;
      rightSourceUrl?: string;
    }
  ): ComparisonMetricRow => ({
    key,
    category,
    categoryLabel,
    label,
    leftValue: leftVal,
    rightValue: rightVal,
    leftSubtext: opts?.leftSubtext,
    rightSubtext: opts?.rightSubtext,
    leftSourceName: opts?.leftSourceName,
    leftSourceUrl: opts?.leftSourceUrl,
    rightSourceName: opts?.rightSourceName,
    rightSourceUrl: opts?.rightSourceUrl,
    different: areDifferent(leftVal, rightVal),
  });

  const identityRows: ComparisonMetricRow[] = [
    makeRow("current_office", "identity_office", "Identity & Current Office", "Current Public Office", left.currentOffice, right.currentOffice, {
      leftSourceName: leftTermSrc?.sourceName,
      leftSourceUrl: leftTermSrc?.sourceUrl,
      rightSourceName: rightTermSrc?.sourceName,
      rightSourceUrl: rightTermSrc?.sourceUrl,
    }),
    makeRow("party", "identity_office", "Identity & Current Office", "Political Party", left.party, right.party, {
      leftSourceName: leftTermSrc?.sourceName,
      leftSourceUrl: leftTermSrc?.sourceUrl,
      rightSourceName: rightTermSrc?.sourceName,
      rightSourceUrl: rightTermSrc?.sourceUrl,
    }),
    makeRow("constituency", "identity_office", "Identity & Current Office", "Constituency & State", `${left.constituency}, ${left.state}`, `${right.constituency}, ${right.state}`, {
      leftSourceName: leftTermSrc?.sourceName,
      leftSourceUrl: leftTermSrc?.sourceUrl,
      rightSourceName: rightTermSrc?.sourceName,
      rightSourceUrl: rightTermSrc?.sourceUrl,
    }),
    makeRow("house", "identity_office", "Identity & Current Office", "House / Legislative Body", left.house, right.house, {
      leftSourceName: leftTermSrc?.sourceName,
      leftSourceUrl: leftTermSrc?.sourceUrl,
      rightSourceName: rightTermSrc?.sourceName,
      rightSourceUrl: rightTermSrc?.sourceUrl,
    }),
  ];

  const electionRows: ComparisonMetricRow[] = [
    makeRow(
      "elections_verified",
      "elections",
      "Election Records",
      "Verified Contests / Won",
      left.electionSummary.totalContestsVerified > 0
        ? `${left.electionSummary.totalContestsVerified} contested (${left.electionSummary.electionsWon} won)`
        : UNAVAILABLE_LABEL,
      right.electionSummary.totalContestsVerified > 0
        ? `${right.electionSummary.totalContestsVerified} contested (${right.electionSummary.electionsWon} won)`
        : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftElec?.sourceName,
        leftSourceUrl: leftElec?.sourceUrl,
        rightSourceName: rightElec?.sourceName,
        rightSourceUrl: rightElec?.sourceUrl,
      }
    ),
    makeRow(
      "latest_votes",
      "elections",
      "Election Records",
      "Latest Votes Polled",
      leftElec ? `${formatIndianVotes(leftElec.votes)} (${leftElec.electionYear})` : UNAVAILABLE_LABEL,
      rightElec ? `${formatIndianVotes(rightElec.votes)} (${rightElec.electionYear})` : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftElec?.sourceName,
        leftSourceUrl: leftElec?.sourceUrl,
        rightSourceName: rightElec?.sourceName,
        rightSourceUrl: rightElec?.sourceUrl,
      }
    ),
    makeRow(
      "latest_vote_share",
      "elections",
      "Election Records",
      "Latest Vote Share %",
      leftElec ? formatVotePercentage(leftElec.votePercentage) : UNAVAILABLE_LABEL,
      rightElec ? formatVotePercentage(rightElec.votePercentage) : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftElec?.sourceName,
        leftSourceUrl: leftElec?.sourceUrl,
        rightSourceName: rightElec?.sourceName,
        rightSourceUrl: rightElec?.sourceUrl,
      }
    ),
  ];

  const disclosureRows: ComparisonMetricRow[] = [
    makeRow("education", "disclosures", "Sworn Public Disclosures (Form 26)", "Disclosed Education", leftEd.value, rightEd.value, {
      leftSourceName: leftEd.sourceName,
      leftSourceUrl: leftEd.sourceUrl,
      rightSourceName: rightEd.sourceName,
      rightSourceUrl: rightEd.sourceUrl,
    }),
    makeRow(
      "declared_assets",
      "disclosures",
      "Sworn Public Disclosures (Form 26)",
      "Declared Assets",
      leftAff ? formatINRCompact(leftAff.declaredAssets) : UNAVAILABLE_LABEL,
      rightAff ? formatINRCompact(rightAff.declaredAssets) : UNAVAILABLE_LABEL,
      {
        leftSubtext: leftAff ? formatINRExact(leftAff.declaredAssets) ?? undefined : undefined,
        rightSubtext: rightAff ? formatINRExact(rightAff.declaredAssets) ?? undefined : undefined,
        leftSourceName: leftAff?.sourceName,
        leftSourceUrl: leftAff?.sourceUrl,
        rightSourceName: rightAff?.sourceName,
        rightSourceUrl: rightAff?.sourceUrl,
      }
    ),
    makeRow(
      "declared_liabilities",
      "disclosures",
      "Sworn Public Disclosures (Form 26)",
      "Declared Liabilities",
      leftAff ? formatINRCompact(leftAff.declaredLiabilities) : UNAVAILABLE_LABEL,
      rightAff ? formatINRCompact(rightAff.declaredLiabilities) : UNAVAILABLE_LABEL,
      {
        leftSubtext: leftAff ? formatINRExact(leftAff.declaredLiabilities) ?? undefined : undefined,
        rightSubtext: rightAff ? formatINRExact(rightAff.declaredLiabilities) ?? undefined : undefined,
        leftSourceName: leftAff?.sourceName,
        leftSourceUrl: leftAff?.sourceUrl,
        rightSourceName: rightAff?.sourceName,
        rightSourceUrl: rightAff?.sourceUrl,
      }
    ),
    makeRow(
      "pending_cases",
      "disclosures",
      "Sworn Public Disclosures (Form 26)",
      "Pending Cases Disclosed in Affidavit",
      leftAff?.disclosures?.[0]
        ? `${leftAff.disclosures[0].pendingCases ?? 0} pending (${leftAff.disclosures[0].convictions ?? 0} convictions)`
        : UNAVAILABLE_LABEL,
      rightAff?.disclosures?.[0]
        ? `${rightAff.disclosures[0].pendingCases ?? 0} pending (${rightAff.disclosures[0].convictions ?? 0} convictions)`
        : UNAVAILABLE_LABEL,
      {
        leftSubtext: leftAff?.disclosures?.[0]?.notes ?? undefined,
        rightSubtext: rightAff?.disclosures?.[0]?.notes ?? undefined,
        leftSourceName: leftAff?.sourceName,
        leftSourceUrl: leftAff?.sourceUrl,
        rightSourceName: rightAff?.sourceName,
        rightSourceUrl: rightAff?.sourceUrl,
      }
    ),
  ];

  const parliamentaryRows: ComparisonMetricRow[] = [
    makeRow(
      "attendance",
      "parliamentary_record",
      "Parliament / Legislative Record",
      "Session Attendance",
      leftParl ? `${leftParl.attendancePercentage}% (${leftParl.house})` : UNAVAILABLE_LABEL,
      rightParl ? `${rightParl.attendancePercentage}% (${rightParl.house})` : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftParl?.sourceName,
        leftSourceUrl: leftParl?.sourceUrl,
        rightSourceName: rightParl?.sourceName,
        rightSourceUrl: rightParl?.sourceUrl,
      }
    ),
    makeRow(
      "questions_asked",
      "parliamentary_record",
      "Parliament / Legislative Record",
      "Questions Asked",
      leftParl ? String(leftParl.questionsAsked) : UNAVAILABLE_LABEL,
      rightParl ? String(rightParl.questionsAsked) : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftParl?.sourceName,
        leftSourceUrl: leftParl?.sourceUrl,
        rightSourceName: rightParl?.sourceName,
        rightSourceUrl: rightParl?.sourceUrl,
      }
    ),
    makeRow(
      "debates",
      "parliamentary_record",
      "Parliament / Legislative Record",
      "Debates Participated",
      leftParl ? String(leftParl.debatesParticipated) : UNAVAILABLE_LABEL,
      rightParl ? String(rightParl.debatesParticipated) : UNAVAILABLE_LABEL,
      {
        leftSourceName: leftParl?.sourceName,
        leftSourceUrl: leftParl?.sourceUrl,
        rightSourceName: rightParl?.sourceName,
        rightSourceUrl: rightParl?.sourceUrl,
      }
    ),
  ];

  const timelineRows: ComparisonMetricRow[] = [
    makeRow(
      "terms_timeline",
      "political_timeline",
      "Political Timeline",
      "Verified Offices & Terms",
      leftTimeline.value,
      rightTimeline.value,
      {
        leftSourceName: leftTimeline.sourceName,
        leftSourceUrl: leftTimeline.sourceUrl,
        rightSourceName: rightTimeline.sourceName,
        rightSourceUrl: rightTimeline.sourceUrl,
      }
    ),
  ];

  const categories: ComparisonCategoryGroup[] = [
    { id: "identity_office", title: "Identity & Current Office", rows: identityRows },
    { id: "elections", title: "Election Records", rows: electionRows },
    { id: "disclosures", title: "Sworn Public Disclosures (Form 26)", rows: disclosureRows },
    { id: "parliamentary_record", title: "Parliament / Legislative Record", rows: parliamentaryRows },
    { id: "political_timeline", title: "Political Timeline", rows: timelineRows },
  ];

  const differenceCount = categories
    .flatMap((c) => c.rows)
    .filter((r) => r.different).length;

  return {
    left: summarizeSubject(left),
    right: summarizeSubject(right),
    categories,
    differenceCount,
    neutralityNotice:
      "NetaLens presents side-by-side verified public records without ratings, endorsements, or winner declarations. Declared assets reflect self-disclosed Form 26 affidavits, and pending legal cases are sub judice matters.",
  };
}
