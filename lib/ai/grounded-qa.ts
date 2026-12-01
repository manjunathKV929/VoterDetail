import { civicRepo, CivicDataRepository, PoliticianProfile } from "../db/repository";
import { Source } from "../db/types";
import {
  formatIndianVotes,
  formatINRCompact,
  formatINRExact,
  formatVotePercentage,
} from "../formatting/indian-currency";
import { getSourceAuthorityRank, resolvePoliticianForQuestion } from "./retriever";
import { classifyQuestionSafety, sanitizeRetrievedSnippet } from "./security";
import { AiCitation, AiConflictDisclosure, AskAnswerPayload, AskQuestionInput } from "./types";

export const INSUFFICIENT_EVIDENCE_MESSAGE =
  "I couldn't verify this from the available sources.";

type QuestionTopic =
  | "assets_liabilities"
  | "legal_cases"
  | "education"
  | "elections"
  | "parliament"
  | "office_party_timeline"
  | "overview"
  | "unsupported";

function detectQuestionTopic(question: string): QuestionTopic {
  const q = question.toLowerCase();

  if (/\b(educat\w*|degree\w*|college\w*|universit\w*|school\w*|qualif\w*|study|studied)\b/.test(q)) {
    return "education";
  }
  if (/\b(parliament\w*|sansad|attendance|questions?|debates?|bills?|session\w*)\b/.test(q)) {
    return "parliament";
  }
  if (/\b(asset\w*|liabilit\w*|wealth|money|propert\w*|affidavit\w*|crore\w*|lakh\w*|rich|net worth|occupation)\b/.test(q)) {
    return "assets_liabilities";
  }
  if (/\b(cases?|criminal\w*|court\w*|conviction\w*|legal|fir|lawsuit\w*|trial\w*|charge\w*)\b/.test(q)) {
    return "legal_cases";
  }
  if (/\b(election\w*|electoral|votes?|voting|constituenc\w*|won|lost|margin|percentage|poll\w*|result\w*|lok sabha|assembly)\b/.test(q)) {
    return "elections";
  }
  if (/\b(office\w*|role\w*|position\w*|party|parties|state|timeline|terms?|current|who is|bio\w*|about)\b/.test(q)) {
    return "office_party_timeline";
  }

  return "unsupported";
}

function buildCitation(source: Source, label: string): AiCitation {
  return {
    sourceId: source.id,
    label,
    url: source.url,
    sourceType: source.sourceType,
    retrievedAt: source.retrievedAt,
    verificationStatus: "VERIFIED",
  };
}

function deduplicateCitations(citations: AiCitation[]): AiCitation[] {
  const seen = new Map<string, AiCitation>();
  for (const c of citations) {
    if (!seen.has(c.sourceId)) {
      seen.set(c.sourceId, c);
    }
  }
  return Array.from(seen.values()).sort((a, b) => {
    return getSourceAuthorityRank(a.sourceType) - getSourceAuthorityRank(b.sourceType);
  });
}

function collectConflictsForTopic(
  profile: PoliticianProfile,
  topic: QuestionTopic,
  repo: CivicDataRepository
): AiConflictDisclosure[] {
  const conflicts: AiConflictDisclosure[] = [];

  const relevantClaims = profile.claims.filter((c) => {
    if (c.verificationStatus !== "DISPUTED" && c.fieldName !== "office_change_detected") {
      return false;
    }
    if (topic === "office_party_timeline") {
      return c.fieldName.includes("office") || c.fieldName.includes("party");
    }
    return true;
  });

  if (relevantClaims.length > 0) {
    const grouped = new Map<string, typeof relevantClaims>();
    for (const c of relevantClaims) {
      const existing = grouped.get(c.fieldName) || [];
      existing.push(c);
      grouped.set(c.fieldName, existing);
    }

    for (const [fieldName, claims] of grouped.entries()) {
      conflicts.push({
        fieldName,
        entries: claims.map((c) => {
          const src = repo.getSourceById(c.sourceId);
          return {
            value: sanitizeRetrievedSnippet(c.valueJson),
            verificationStatus: c.verificationStatus,
            sourceName: src?.name || c.sourceName || "Unknown Source",
            sourceType: src?.sourceType || "OFFICIAL_GOVERNMENT",
            retrievedAt: src?.retrievedAt || "",
          };
        }),
      });
    }
  }

  return conflicts;
}

/**
 * Retrieval-Grounded Civic Q&A Engine (AI_RULES.md §1-§14)
 * Strictly grounded in verified database records and primary sources; never invents missing facts.
 */
export function answerGroundedQuestion(
  input: AskQuestionInput,
  repo: CivicDataRepository = civicRepo
): AskAnswerPayload {
  const question = (input.question || "").trim();

  // 1. Prompt injection & political neutrality guardrails
  const safety = classifyQuestionSafety(question);
  if (!safety.safe) {
    return {
      answer: safety.refusalMessage || INSUFFICIENT_EVIDENCE_MESSAGE,
      citations: [],
      confidence: "refused_policy",
      uncertaintyNote: "Policy guardrail triggered before factual retrieval.",
    };
  }

  // 2. Politician identification
  const resolved = resolvePoliticianForQuestion(repo, question, input.politicianId);
  if (resolved.status === "ambiguous" && resolved.candidates) {
    const names = resolved.candidates.map((c) => c.displayName).join(", ");
    return {
      answer: `Your question could apply to multiple public representatives in our verified directory (${names}). Please specify which representative you are asking about.`,
      citations: [],
      confidence: "ambiguous",
      uncertaintyNote: "Multiple matching politicians found.",
    };
  }

  if (resolved.status !== "found" || !resolved.profile) {
    return {
      answer: INSUFFICIENT_EVIDENCE_MESSAGE,
      citations: [],
      confidence: "insufficient_evidence",
      uncertaintyNote: "No matching politician with verified source records was found for this query.",
    };
  }

  const profile = resolved.profile;
  const polRef = { id: profile.id, slug: profile.slug, displayName: profile.displayName };
  const freshnessNote = `Last verified in NetaLens registry: ${new Date(profile.verification.lastVerifiedAt).toLocaleDateString()}.`;
  const topic = detectQuestionTopic(question);

  // Check for conflicting or disputed records on this politician
  const conflicts = collectConflictsForTopic(profile, topic, repo);

  const makeNotAvailable = (reason: string): AskAnswerPayload => ({
    answer: INSUFFICIENT_EVIDENCE_MESSAGE,
    citations: [],
    confidence: "insufficient_evidence",
    politician: polRef,
    freshnessNote,
    uncertaintyNote: reason,
  });

  // 3. Topic-specific factual retrieval & synthesis
  if (topic === "assets_liabilities") {
    const aff = profile.affidavits[0];
    if (!aff || (aff.declaredAssets === null && aff.declaredAssets === undefined)) {
      return makeNotAvailable(`No verified Form 26 affidavit disclosures were found for ${profile.displayName}.`);
    }

    const src = repo.getSourceById(aff.sourceId);
    const assetsCompact = formatINRCompact(aff.declaredAssets);
    const assetsExact = formatINRExact(aff.declaredAssets);
    const liabCompact = formatINRCompact(aff.declaredLiabilities);

    const parts = [
      `According to ${profile.displayName}'s ${aff.electionYear || 2024} sworn election affidavit, declared assets total ${assetsCompact}${assetsExact ? ` (${assetsExact})` : ""} and declared liabilities total ${liabCompact}.`,
    ];
    if (aff.occupation) {
      parts.push(`Disclosed occupation: ${sanitizeRetrievedSnippet(aff.occupation)}.`);
    }
    parts.push("Note: Declared assets represent self-disclosed candidate figures, not independently audited net worth.");

    return {
      answer: parts.join(" "),
      citations: src ? [buildCitation(src, `${aff.electionYear || 2024} Election Affidavit`)] : [],
      confidence: conflicts.length > 0 ? "conflicting_sources" : "supported",
      politician: polRef,
      freshnessNote,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  }

  if (topic === "legal_cases") {
    const aff = profile.affidavits[0];
    const disc = aff?.disclosures?.[0];
    if (!aff || !disc) {
      return makeNotAvailable(`No verified affidavit Item 5 legal disclosure records were found for ${profile.displayName}.`);
    }

    const src = repo.getSourceById(disc.sourceId);
    const pending = disc.pendingCases ?? 0;
    const convictions = disc.convictions ?? 0;
    const notes = disc.notes ? ` Affidavit notes: ${sanitizeRetrievedSnippet(disc.notes)}` : "";

    return {
      answer: `In ${profile.displayName}'s ${aff.electionYear || 2024} sworn Form 26 affidavit, ${pending} pending case(s) and ${convictions} conviction(s) were disclosed.${notes} Pending cases are matters awaiting trial or inquiry and are not convictions.`,
      citations: src ? [buildCitation(src, `${aff.electionYear || 2024} ECI Legal Disclosure`)] : [],
      confidence: conflicts.length > 0 ? "conflicting_sources" : "supported",
      politician: polRef,
      freshnessNote,
      conflicts: conflicts.length > 0 ? conflicts : undefined,
    };
  }

  if (topic === "education") {
    const ed = profile.educationRecords[0];
    const aff = profile.affidavits[0];
    if (!ed && !aff?.education) {
      return makeNotAvailable(`No verified educational qualification disclosures were found for ${profile.displayName}.`);
    }

    const text = ed
      ? [ed.qualification, ed.institution, ed.year ? `(${ed.year})` : null].filter(Boolean).join(", ")
      : sanitizeRetrievedSnippet(aff?.education);
    const srcId = ed?.sourceId || aff?.sourceId;
    const src = srcId ? repo.getSourceById(srcId) : null;

    return {
      answer: `${profile.displayName}'s disclosed educational qualification in official candidate records is: ${text}.`,
      citations: src ? [buildCitation(src, "Educational Qualification Disclosure")] : [],
      confidence: "supported",
      politician: polRef,
      freshnessNote,
    };
  }

  if (topic === "elections") {
    if (!profile.elections || profile.elections.length === 0) {
      return makeNotAvailable(`No verified election result records were found for ${profile.displayName}.`);
    }

    const latest = profile.elections[0];
    const src = repo.getSourceById(latest.sourceId);
    const votes = formatIndianVotes(latest.votes);
    const pct = formatVotePercentage(latest.votePercentage);

    return {
      answer: `In the ${latest.electionYear} ${latest.electionType || "election"} from ${latest.constituencyName || profile.constituency} (${latest.partyName || profile.party}), ${profile.displayName} polled ${votes} votes (${pct} vote share) with outcome: ${latest.result || "RECORDED"}.`,
      citations: src ? [buildCitation(src, `${latest.electionYear} ECI Election Result`)] : [],
      confidence: "supported",
      politician: polRef,
      freshnessNote,
    };
  }

  if (topic === "parliament") {
    const pa = profile.parliamentaryActivity[0];
    if (!pa) {
      return makeNotAvailable(`No verified parliamentary or legislative activity records were found for ${profile.displayName}.`);
    }

    const src = repo.getSourceById(pa.sourceId);

    return {
      answer: `In ${pa.house} (term year ${pa.termYear}), Digital Sansad records list ${profile.displayName} with ${pa.attendancePercentage}% session attendance, ${pa.questionsAsked} questions asked, ${pa.debatesParticipated} debates participated in, and ${pa.billsIntroduced} bills introduced.`,
      citations: src ? [buildCitation(src, "Digital Sansad Parliamentary Record")] : [],
      confidence: "supported",
      politician: polRef,
      freshnessNote,
    };
  }

  if (topic === "office_party_timeline") {
    const citations = deduplicateCitations(
      profile.sources.map((s) => buildCitation(s, s.name))
    );

    const hasConflict = conflicts.length > 0;
    const baseAnswer = `${profile.displayName} (${profile.name}) is recorded as ${profile.currentOffice} (${profile.currentStatus}), representing ${profile.constituency}, ${profile.state} under ${profile.party} (${profile.house}).`;
    const conflictNote = hasConflict
      ? ` Conflicting or pending verification updates exist in the review queue (see conflict details, source dates, and Tier 1 authority below).`
      : "";

    return {
      answer: `${baseAnswer}${conflictNote}`,
      citations,
      confidence: hasConflict ? "conflicting_sources" : "supported",
      politician: polRef,
      freshnessNote,
      uncertaintyNote: hasConflict
        ? "A conflicting or unverified update exists in the review queue; Tier 1 currently verified records remain displayed alongside the pending delta."
        : undefined,
      conflicts: hasConflict ? conflicts : undefined,
    };
  }

  // Unsupported or out-of-scope question not backed by indexed structured records
  return makeNotAvailable(
    `The question could not be verified from ${profile.displayName}'s indexed official records.`
  );
}
