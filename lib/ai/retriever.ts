import { CivicDataRepository, PoliticianProfile } from "../db/repository";
import { SourceType } from "../db/types";
import { normalizePoliticianName } from "../resolution/entity-resolution";

const SOURCE_AUTHORITY_RANK: Record<SourceType, number> = {
  OFFICIAL_ECI: 1,
  OFFICIAL_PARLIAMENT: 2,
  OFFICIAL_GOVERNMENT: 3,
  SECONDARY_VERIFIED: 4,
  NEWS_REPORT: 5,
};

export function getSourceAuthorityRank(sourceType: SourceType): number {
  return SOURCE_AUTHORITY_RANK[sourceType] ?? 99;
}

export interface RetrievalResolution {
  status: "found" | "ambiguous" | "not_found";
  profile?: PoliticianProfile;
  candidates?: Array<{ id: string; slug: string; displayName: string }>;
}

/**
 * Resolves the target politician either from explicit `politicianId` or from the question text.
 */
export function resolvePoliticianForQuestion(
  repo: CivicDataRepository,
  question: string,
  politicianId?: string
): RetrievalResolution {
  if (politicianId && politicianId.trim()) {
    const profile = repo.getProfile(politicianId.trim());
    if (!profile) {
      return { status: "not_found" };
    }
    return { status: "found", profile };
  }

  const normalizedQ = normalizePoliticianName(question);
  const all = repo.searchPoliticians({ limit: 100 }).items;
  const matched: Array<{ id: string; slug: string; displayName: string }> = [];

  for (const pol of all) {
    const normDisplay = normalizePoliticianName(pol.displayName);
    const normFull = normalizePoliticianName(pol.name);
    const parts = normDisplay.split(" ").filter((p) => p.length > 2);

    const exactFullMatch =
      normalizedQ.includes(normDisplay) || normalizedQ.includes(normFull);
    const surnameOrPartMatch = parts.some((part) => {
      const rx = new RegExp(`\\b${part}\\b`, "i");
      return rx.test(normalizedQ);
    });

    if (exactFullMatch || surnameOrPartMatch) {
      matched.push({ id: pol.id, slug: pol.slug, displayName: pol.displayName });
    }
  }

  // Handle common domain aliases ("namo", "rg") if no direct match yet
  if (matched.length === 0) {
    if (/\bnamo\b/i.test(question)) {
      const modi = repo.getProfile("narendra-modi");
      if (modi) matched.push({ id: modi.id, slug: modi.slug, displayName: modi.displayName });
    } else if (/\brg\b/i.test(question)) {
      const rg = repo.getProfile("rahul-gandhi");
      if (rg) matched.push({ id: rg.id, slug: rg.slug, displayName: rg.displayName });
    }
  }

  if (matched.length === 0) {
    return { status: "not_found" };
  }

  if (matched.length > 1) {
    return { status: "ambiguous", candidates: matched };
  }

  const profile = repo.getProfile(matched[0].id);
  if (!profile) return { status: "not_found" };

  return { status: "found", profile };
}
