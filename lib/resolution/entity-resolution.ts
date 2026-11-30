import { Politician } from "../db/types";

export interface CandidateAttributes {
  name: string;
  officialIdentifier?: string | null;
  stateId?: string | null;
  stateCode?: string | null;
  constituency?: string | null;
  house?: string | null;
  partyAbbreviation?: string | null;
  dateOfBirth?: string | null;
  electionYear?: number | null;
}

export type ResolutionStatus =
  | "EXACT_MATCH"
  | "CONFIDENT_MATCH"
  | "POSSIBLE_MATCH_NEEDS_REVIEW"
  | "DISTINCT_ENTITY"
  | "NO_MATCH";

export interface ResolutionResult {
  status: ResolutionStatus;
  confidence: number; // 0.0 to 1.0
  matchedPoliticianId?: string;
  reasons: string[];
}

/**
 * Normalizes an Indian political name by:
 * - Converting to lower case
 * - Stripping standard honorifics (Shri, Smt, Sh., Dr., Prof., Adv., etc.)
 * - Removing special characters and excess whitespace
 */
export function normalizePoliticianName(name: string): string {
  if (!name) return "";

  let cleaned = name.toLowerCase().trim();

  // Strip common prefixes/honorifics
  const honorifics = [
    /^(shri|shrimati|smt\.?|sh\.?|dr\.?|prof\.?|adv\.?|hon'?ble)\s+/i,
    /^(thiru|kumari|km\.?)\s+/i,
  ];

  for (const h of honorifics) {
    cleaned = cleaned.replace(h, "");
  }

  // Remove punctuation except letters and spaces
  cleaned = cleaned.replace(/[^\p{L}\s]/gu, "").replace(/\s+/g, " ").trim();

  return cleaned;
}

/**
 * Calculates Token Set Similarity between two strings (0.0 to 1.0)
 * Handles Indian name order differences (e.g. "Modi Narendra" vs "Narendra Damodardas Modi")
 */
export function tokenSetSimilarity(strA: string, strB: string): number {
  const normA = normalizePoliticianName(strA);
  const normB = normalizePoliticianName(strB);

  if (!normA || !normB) return 0;
  if (normA === normB) return 1.0;

  const tokensA = new Set(normA.split(" ").filter(Boolean));
  const tokensB = new Set(normB.split(" ").filter(Boolean));

  let intersectionCount = 0;
  for (const t of tokensA) {
    if (tokensB.has(t)) {
      intersectionCount++;
    }
  }

  const unionSize = new Set([...tokensA, ...tokensB]).size;
  return unionSize > 0 ? intersectionCount / unionSize : 0;
}

/**
 * Multi-attribute Entity Resolution Engine
 * Conforms strictly to SYSTEM_ARCHITECTURE.md & DATABASE_SCHEMA.md:
 * "Name similarity alone must not merge politicians."
 */
export class EntityResolutionEngine {
  /**
   * Resolves a candidate against an existing corpus of politicians.
   */
  public resolve(
    candidate: CandidateAttributes,
    existingPoliticians: Array<Politician & { stateCode?: string; terms?: any[] }>
  ): ResolutionResult {
    const reasons: string[] = [];

    // 1. Check Official Identifier (Definitive match if present)
    if (candidate.officialIdentifier) {
      for (const existing of existingPoliticians) {
        // If official identifier matches any recorded claim or slug
        if (existing.slug === candidate.officialIdentifier.toLowerCase()) {
          reasons.push("Official identifier exact match");
          return {
            status: "EXACT_MATCH",
            confidence: 1.0,
            matchedPoliticianId: existing.id,
            reasons,
          };
        }
      }
    }

    const candidateNormName = normalizePoliticianName(candidate.name);
    let bestCandidate: { politician: (typeof existingPoliticians)[0]; score: number; reasons: string[] } | null = null;

    for (const existing of existingPoliticians) {
      const matchReasons: string[] = [];
      const simCanonical = tokenSetSimilarity(candidate.name, existing.canonicalName);
      const simDisplay = tokenSetSimilarity(candidate.name, existing.displayName);
      const nameScore = Math.max(simCanonical, simDisplay);

      // Rule: Name similarity must be at least 0.5 to even consider a candidate
      if (nameScore < 0.5) {
        continue;
      }

      matchReasons.push(`Name similarity: ${nameScore.toFixed(2)}`);

      // Evaluate auxiliary attributes
      let stateMatches = false;
      let stateConflicts = false;

      if (candidate.stateId && existing.stateId) {
        if (candidate.stateId === existing.stateId) {
          stateMatches = true;
          matchReasons.push("State ID matches");
        } else {
          stateConflicts = true;
          matchReasons.push("State ID conflicts");
        }
      }

      // Check birth date if available
      let dobMatches = false;
      let dobConflicts = false;
      if (candidate.dateOfBirth && existing.dateOfBirth) {
        if (candidate.dateOfBirth === existing.dateOfBirth) {
          dobMatches = true;
          matchReasons.push("Date of birth matches");
        } else {
          dobConflicts = true;
          matchReasons.push("Date of birth conflicts");
        }
      }

      // STRICT RULE: Name similarity alone WITHOUT contextual correlation MUST NOT merge
      if (stateConflicts || dobConflicts) {
        matchReasons.push("Entity conflict detected across geographic or biological attributes");
        continue; // Do not merge distinct individuals who happen to share a name
      }

      let totalScore = nameScore * 0.5; // Name is at most 50% of the weight
      if (stateMatches) totalScore += 0.3;
      if (dobMatches) totalScore += 0.2;

      if (!bestCandidate || totalScore > bestCandidate.score) {
        bestCandidate = { politician: existing, score: totalScore, reasons: matchReasons };
      }
    }

    if (!bestCandidate) {
      return {
        status: "NO_MATCH",
        confidence: 0,
        reasons: ["No candidate met the minimum threshold."],
      };
    }

    // High confidence requires multi-attribute confirmation
    if (bestCandidate.score >= 0.8) {
      return {
        status: "CONFIDENT_MATCH",
        confidence: bestCandidate.score,
        matchedPoliticianId: bestCandidate.politician.id,
        reasons: bestCandidate.reasons,
      };
    }

    // Moderate score: Needs human admin review
    if (bestCandidate.score >= 0.5) {
      return {
        status: "POSSIBLE_MATCH_NEEDS_REVIEW",
        confidence: bestCandidate.score,
        matchedPoliticianId: bestCandidate.politician.id,
        reasons: [
          ...bestCandidate.reasons,
          "Name similarity found but insufficient auxiliary attributes to automatically merge safely.",
        ],
      };
    }

    return {
      status: "DISTINCT_ENTITY",
      confidence: bestCandidate.score,
      reasons: [
        "Candidate attributes are distinct or insufficient for safe deduplication. Created as distinct entity.",
      ],
    };
  }
}

export const entityResolutionEngine = new EntityResolutionEngine();
