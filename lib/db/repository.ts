import { v4 as uuidv4 } from "uuid";
import {
  Politician,
  Source,
  Claim,
  PoliticalTerm,
  Election,
  ElectionResult,
  Affidavit,
  LegalDisclosure,
  State,
  PoliticalParty,
  Constituency,
  Office,
  ParliamentaryActivity,
  AuditEvent,
  VerificationStatus,
} from "./types";
import {
  SEED_STATES,
  SEED_PARTIES,
  SEED_CONSTITUENCIES,
  SEED_OFFICES,
  SEED_SOURCES,
  SEED_POLITICIANS,
  SEED_TERMS,
  SEED_ELECTIONS,
  SEED_ELECTION_RESULTS,
  SEED_AFFIDAVITS,
  SEED_LEGAL_DISCLOSURES,
  SEED_CLAIMS,
  SEED_PARLIAMENTARY_ACTIVITY,
} from "./seed-data";
import { normalizePoliticianName } from "../resolution/entity-resolution";

export interface PoliticianSummary {
  id: string;
  name: string;
  displayName: string;
  slug: string;
  party: string;
  partyAbbreviation?: string;
  state: string;
  constituency: string;
  currentOffice: string;
  house: string;
  currentStatus: string;
  verification: {
    status: VerificationStatus;
    lastVerifiedAt: string;
  };
}

export interface PoliticianProfile extends PoliticianSummary {
  gender?: string | null;
  dateOfBirth?: string | null;
  terms: Array<PoliticalTerm & { officeName?: string; partyName?: string; sourceName?: string; sourceUrl?: string }>;
  elections: Array<ElectionResult & { electionYear?: number; electionType?: string; sourceName?: string; sourceUrl?: string }>;
  affidavits: Array<Affidavit & { electionYear?: number; disclosures?: LegalDisclosure[]; sourceName?: string; sourceUrl?: string }>;
  claims: Array<Claim & { sourceName?: string; sourceUrl?: string }>;
  parliamentaryActivity: Array<ParliamentaryActivity & { sourceName?: string; sourceUrl?: string }>;
  sources: Source[];
}

export interface PoliticianSearchParams {
  q?: string;
  state?: string;
  party?: string;
  house?: string;
  constituency?: string;
  office?: string;
  limit?: number;
  cursor?: string;
}

export interface GlobalSearchResults {
  query: string;
  totalMatches: number;
  categories: {
    politicians: PoliticianSummary[];
    parties: PoliticalParty[];
    constituencies: Array<Constituency & { stateName?: string }>;
    offices: Office[];
    sources: Source[];
  };
}

// Common aliases and variations for Indian political domain search
const ALIAS_MAP: Record<string, string[]> = {
  namo: ["narendra modi"],
  modi: ["narendra modi"],
  "narendra modi": ["narendra damodardas modi"],
  rg: ["rahul gandhi"],
  rahul: ["rahul gandhi"],
  ak: ["arvind kejriwal"],
  kejriwal: ["arvind kejriwal"],
  murmu: ["droupadi murmu"],
  droupadi: ["droupadi murmu"],
  bjp: ["bharatiya janata party"],
  inc: ["indian national congress"],
  congress: ["indian national congress"],
  aap: ["aam aadmi party"],
  pm: ["prime minister of india"],
  pmo: ["prime minister of india"],
  president: ["president of india"],
  rashtrapati: ["president of india"],
  lop: ["leader of the opposition"],
};

export class CivicDataRepository {
  private states = new Map<string, State>();
  private parties = new Map<string, PoliticalParty>();
  private constituencies = new Map<string, Constituency>();
  private offices = new Map<string, Office>();
  private sources = new Map<string, Source>();
  private politicians = new Map<string, Politician>();
  private terms = new Map<string, PoliticalTerm>();
  private elections = new Map<string, Election>();
  private electionResults = new Map<string, ElectionResult>();
  private affidavits = new Map<string, Affidavit>();
  private legalDisclosures = new Map<string, LegalDisclosure>();
  private claims = new Map<string, Claim>();
  private parliamentaryActivity = new Map<string, ParliamentaryActivity>();
  private auditEvents: AuditEvent[] = [];

  constructor() {
    this.seed();
  }

  private seed() {
    for (const s of SEED_STATES) this.states.set(s.id, s);
    for (const p of SEED_PARTIES) this.parties.set(p.id, p);
    for (const c of SEED_CONSTITUENCIES) this.constituencies.set(c.id, c);
    for (const o of SEED_OFFICES) this.offices.set(o.id, o);
    for (const src of SEED_SOURCES) this.sources.set(src.id, src);
    for (const pol of SEED_POLITICIANS) this.politicians.set(pol.id, pol);
    for (const t of SEED_TERMS) this.terms.set(t.id, t);
    for (const e of SEED_ELECTIONS) this.elections.set(e.id, e);
    for (const r of SEED_ELECTION_RESULTS) this.electionResults.set(r.id, r);
    for (const a of SEED_AFFIDAVITS) this.affidavits.set(a.id, a);
    for (const l of SEED_LEGAL_DISCLOSURES) this.legalDisclosures.set(l.id, l);
    for (const cl of SEED_CLAIMS) this.claims.set(cl.id, cl);
    for (const pa of SEED_PARLIAMENTARY_ACTIVITY) this.parliamentaryActivity.set(pa.id, pa);

    // Initial seed audit event
    this.auditEvents.push({
      id: uuidv4(),
      actorId: "00000000-0000-0000-0000-000000000000",
      action: "SEED_DATABASE",
      entityType: "SYSTEM",
      entityId: null,
      beforeJson: null,
      afterJson: { seededPoliticians: SEED_POLITICIANS.length, seededSources: SEED_SOURCES.length },
      createdAt: new Date().toISOString(),
    });
  }

  public getAllStates(): State[] {
    return Array.from(this.states.values());
  }

  public getAllParties(): PoliticalParty[] {
    return Array.from(this.parties.values());
  }

  public getAllConstituencies(): Array<Constituency & { stateName?: string }> {
    return Array.from(this.constituencies.values()).map((c) => ({
      ...c,
      stateName: this.states.get(c.stateId)?.name,
    }));
  }

  public getAllOffices(): Office[] {
    return Array.from(this.offices.values());
  }

  /**
   * Helper to build a PoliticianSummary for any politician
   */
  private buildSummary(pol: Politician): PoliticianSummary {
    const state = pol.stateId ? this.states.get(pol.stateId) : null;
    const polTerms = Array.from(this.terms.values()).filter((t) => t.politicianId === pol.id);
    const currentTerm = polTerms.find((t) => !t.endDate) || polTerms[0];

    const office = currentTerm?.officeId ? this.offices.get(currentTerm.officeId) : null;
    const party = currentTerm?.partyId ? this.parties.get(currentTerm.partyId) : null;
    const constituency = currentTerm?.constituencyId
      ? this.constituencies.get(currentTerm.constituencyId)
      : null;

    // Find verification status
    const polClaims = Array.from(this.claims.values()).filter((c) => c.politicianId === pol.id);
    const hasVerifiedClaim = polClaims.some((c) => c.verificationStatus === "VERIFIED");
    const hasPendingClaim = polClaims.some((c) => c.verificationStatus === "PENDING_REVIEW");

    let status: VerificationStatus = "VERIFIED";
    if (hasPendingClaim) status = "PENDING_REVIEW";
    if (!hasVerifiedClaim && polClaims.length === 0) status = "PENDING_REVIEW";

    return {
      id: pol.id,
      name: pol.canonicalName,
      displayName: pol.displayName,
      slug: pol.slug,
      party: party?.name || "Independent / Unaffiliated",
      partyAbbreviation: party?.abbreviation || undefined,
      state: state?.name || "Not Specified",
      constituency: constituency?.name || "State / Central",
      currentOffice: office?.name || pol.currentStatus || "Public Representative",
      house: currentTerm?.house || constituency?.house || "Legislature",
      currentStatus: pol.currentStatus || "In Office",
      verification: {
        status,
        lastVerifiedAt: pol.updatedAt,
      },
    };
  }

  /**
   * Searches and filters politicians
   */
  public searchPoliticians(params: PoliticianSearchParams = {}): {
    items: PoliticianSummary[];
    nextCursor: string | null;
    total: number;
  } {
    const limit = Math.min(Math.max(params.limit || 20, 1), 100);
    const queryRaw = params.q?.trim().toLowerCase() || "";
    const queryNorm = queryRaw ? normalizePoliticianName(queryRaw) : "";
    const stateFilter = params.state?.toLowerCase().trim();
    const partyFilter = params.party?.toLowerCase().trim();
    const houseFilter = params.house?.toLowerCase().trim();
    const constituencyFilter = params.constituency?.toLowerCase().trim();
    const officeFilter = params.office?.toLowerCase().trim();

    // Check aliases
    const expandedTerms = [queryRaw, queryNorm];
    if (queryRaw && ALIAS_MAP[queryRaw]) {
      expandedTerms.push(...ALIAS_MAP[queryRaw]);
    }

    let list = Array.from(this.politicians.values());

    if (queryRaw) {
      list = list.filter((p) => {
        const canNorm = normalizePoliticianName(p.canonicalName);
        const disNorm = normalizePoliticianName(p.displayName);
        const slugNorm = p.slug.toLowerCase();

        return expandedTerms.some((term) => {
          if (!term) return false;
          const tNorm = normalizePoliticianName(term);
          return (
            canNorm.includes(tNorm) ||
            disNorm.includes(tNorm) ||
            slugNorm.includes(term) ||
            p.displayName.toLowerCase().includes(term)
          );
        });
      });
    }

    if (stateFilter) {
      list = list.filter((p) => {
        const state = p.stateId ? this.states.get(p.stateId) : null;
        if (!state) return false;
        return (
          state.name.toLowerCase().includes(stateFilter) || state.code.toLowerCase() === stateFilter
        );
      });
    }

    // Convert to summaries with current role and party
    let summaries: PoliticianSummary[] = list.map((pol) => this.buildSummary(pol));

    if (partyFilter) {
      summaries = summaries.filter(
        (s) =>
          s.party.toLowerCase().includes(partyFilter) ||
          s.partyAbbreviation?.toLowerCase() === partyFilter
      );
    }

    if (houseFilter) {
      summaries = summaries.filter((s) => s.house.toLowerCase().includes(houseFilter));
    }

    if (constituencyFilter) {
      summaries = summaries.filter((s) => s.constituency.toLowerCase().includes(constituencyFilter));
    }

    if (officeFilter) {
      summaries = summaries.filter((s) => s.currentOffice.toLowerCase().includes(officeFilter));
    }

    // Pagination
    let startIndex = 0;
    if (params.cursor) {
      const foundIdx = summaries.findIndex((s) => s.id === params.cursor);
      if (foundIdx >= 0) {
        startIndex = foundIdx + 1;
      }
    }

    const paginated = summaries.slice(startIndex, startIndex + limit);
    const nextCursor =
      startIndex + limit < summaries.length ? paginated[paginated.length - 1]?.id || null : null;

    return {
      items: paginated,
      nextCursor,
      total: summaries.length,
    };
  }

  /**
   * Unified cross-entity search spanning politicians, parties, constituencies, offices, and sources
   */
  public globalSearch(query: string): GlobalSearchResults {
    const raw = query?.trim().toLowerCase() || "";
    if (!raw) {
      return {
        query: "",
        totalMatches: 0,
        categories: {
          politicians: [],
          parties: [],
          constituencies: [],
          offices: [],
          sources: [],
        },
      };
    }

    const norm = normalizePoliticianName(raw);
    const terms = [raw, norm];
    if (ALIAS_MAP[raw]) {
      terms.push(...ALIAS_MAP[raw]);
    }

    // 1. Politicians
    const politicians = this.searchPoliticians({ q: raw, limit: 10 }).items;

    // 2. Political Parties
    const parties = Array.from(this.parties.values()).filter((p) => {
      const pName = p.name.toLowerCase();
      const pAbbr = p.abbreviation?.toLowerCase() || "";
      const pId = p.officialIdentifier?.toLowerCase() || "";
      return terms.some(
        (t) =>
          (t && pName.includes(t)) ||
          (pAbbr && t === pAbbr) ||
          (pId && pId.includes(t))
      );
    });

    // 3. Constituencies
    const constituencies = this.getAllConstituencies().filter((c) => {
      const cName = c.name.toLowerCase();
      const cHouse = c.house.toLowerCase();
      const cState = c.stateName?.toLowerCase() || "";
      return terms.some(
        (t) => (t && cName.includes(t)) || (t && cHouse.includes(t)) || (cState && cState.includes(t))
      );
    });

    // 4. Offices
    const offices = Array.from(this.offices.values()).filter((o) => {
      const oName = o.name.toLowerCase();
      const oLevel = o.level.toLowerCase();
      return terms.some((t) => (t && oName.includes(t)) || (t && oLevel.includes(t)));
    });

    // 5. Sources
    const sources = Array.from(this.sources.values()).filter((s) => {
      const sName = s.name.toLowerCase();
      const sPub = s.publisher?.toLowerCase() || "";
      const sType = s.sourceType.toLowerCase();
      return terms.some(
        (t) => (t && sName.includes(t)) || (sPub && sPub.includes(t)) || (t && sType.includes(t))
      );
    });

    const totalMatches =
      politicians.length + parties.length + constituencies.length + offices.length + sources.length;

    return {
      query: raw,
      totalMatches,
      categories: {
        politicians,
        parties,
        constituencies,
        offices,
        sources,
      },
    };
  }

  /**
   * Returns a complete politician profile
   */
  public getProfile(idOrSlug: string): PoliticianProfile | null {
    const pol =
      this.politicians.get(idOrSlug) ||
      Array.from(this.politicians.values()).find((p) => p.slug === idOrSlug.toLowerCase());

    if (!pol) return null;

    const summary = this.buildSummary(pol);
    const polTerms = Array.from(this.terms.values()).filter((t) => t.politicianId === pol.id);

    // Terms enriched with source metadata
    const termsEnriched = polTerms.map((t) => {
      const o = t.officeId ? this.offices.get(t.officeId) : null;
      const p = t.partyId ? this.parties.get(t.partyId) : null;
      const s = this.sources.get(t.sourceId);
      return {
        ...t,
        officeName: o?.name,
        partyName: p?.name,
        sourceName: s?.name,
        sourceUrl: s?.url,
      };
    });

    // Elections enriched with source metadata
    const electionsEnriched = Array.from(this.electionResults.values())
      .filter((r) => r.politicianId === pol.id)
      .map((r) => {
        const e = this.elections.get(r.electionId);
        const s = this.sources.get(r.sourceId);
        return {
          ...r,
          electionYear: e?.year,
          electionType: e?.electionType,
          sourceName: s?.name,
          sourceUrl: s?.url,
        };
      });

    // Affidavits enriched with legal disclosures and sources
    const affidavitsEnriched = Array.from(this.affidavits.values())
      .filter((a) => a.politicianId === pol.id)
      .map((a) => {
        const e = this.elections.get(a.electionId);
        const s = this.sources.get(a.sourceId);
        const disclosures = Array.from(this.legalDisclosures.values()).filter(
          (l) => l.affidavitId === a.id
        );
        return {
          ...a,
          electionYear: e?.year,
          disclosures,
          sourceName: s?.name,
          sourceUrl: s?.url,
        };
      });

    // Claims with sources
    const claimsEnriched = Array.from(this.claims.values())
      .filter((c) => c.politicianId === pol.id)
      .map((c) => {
        const s = this.sources.get(c.sourceId);
        return {
          ...c,
          sourceName: s?.name,
          sourceUrl: s?.url,
        };
      });

    // Parliamentary Activity enriched with source metadata
    const parliaEnriched = Array.from(this.parliamentaryActivity.values())
      .filter((p) => p.politicianId === pol.id)
      .map((p) => {
        const s = this.sources.get(p.sourceId);
        return {
          ...p,
          sourceName: s?.name,
          sourceUrl: s?.url,
        };
      });

    // Unique sources referenced across all data points
    const sourceIds = new Set<string>();
    polTerms.forEach((t) => sourceIds.add(t.sourceId));
    electionsEnriched.forEach((e) => sourceIds.add(e.sourceId));
    affidavitsEnriched.forEach((a) => sourceIds.add(a.sourceId));
    claimsEnriched.forEach((c) => sourceIds.add(c.sourceId));
    parliaEnriched.forEach((p) => sourceIds.add(p.sourceId));

    const uniqueSources: Source[] = [];
    for (const sid of sourceIds) {
      const src = this.sources.get(sid);
      if (src) uniqueSources.push(src);
    }

    return {
      ...summary,
      gender: pol.gender,
      dateOfBirth: pol.dateOfBirth,
      terms: termsEnriched,
      elections: electionsEnriched,
      affidavits: affidavitsEnriched,
      claims: claimsEnriched,
      parliamentaryActivity: parliaEnriched,
      sources: uniqueSources,
    };
  }

  /**
   * Returns all sources for a politician
   */
  public getPoliticianSources(politicianId: string): Source[] {
    const profile = this.getProfile(politicianId);
    return profile?.sources || [];
  }

  /**
   * Admin Review Queue: fetches pending or disputed claims
   */
  public getReviewQueue(): Array<Claim & { politicianName: string; sourceName: string; sourceUrl: string }> {
    const queue = Array.from(this.claims.values()).filter(
      (c) => c.verificationStatus === "PENDING_REVIEW" || c.verificationStatus === "DISPUTED"
    );

    return queue.map((c) => {
      const pol = this.politicians.get(c.politicianId);
      const src = this.sources.get(c.sourceId);
      return {
        ...c,
        politicianName: pol?.displayName || "Unknown Politician",
        sourceName: src?.name || "Unknown Source",
        sourceUrl: src?.url || "",
      };
    });
  }

  /**
   * Admin Action: Verify or reject a claim with audit logging
   */
  public verifyClaim(
    claimId: string,
    newStatus: VerificationStatus,
    actorId = "00000000-0000-0000-0000-000000000001",
    notes?: string
  ): Claim | null {
    const claim = this.claims.get(claimId);
    if (!claim) return null;

    const before = { ...claim };
    claim.verificationStatus = newStatus;
    claim.verifiedAt = new Date().toISOString();
    claim.reviewedBy = actorId;

    this.claims.set(claimId, claim);

    // Create Audit Event
    this.auditEvents.push({
      id: uuidv4(),
      actorId,
      action: "VERIFY_CLAIM",
      entityType: "CLAIM",
      entityId: claimId,
      beforeJson: before,
      afterJson: { ...claim, notes },
      createdAt: new Date().toISOString(),
    });

    return claim;
  }

  /**
   * Admin Action: Update a politician with audit logging
   */
  public updatePolitician(
    id: string,
    data: Partial<Politician>,
    actorId = "00000000-0000-0000-0000-000000000001"
  ): Politician | null {
    const pol = this.politicians.get(id);
    if (!pol) return null;

    const before = { ...pol };
    const updated: Politician = {
      ...pol,
      ...data,
      id: pol.id, // Immutable ID
      slug: pol.slug, // Immutable slug
      updatedAt: new Date().toISOString(),
    };

    this.politicians.set(id, updated);

    // Create Audit Event
    this.auditEvents.push({
      id: uuidv4(),
      actorId,
      action: "UPDATE_POLITICIAN",
      entityType: "POLITICIAN",
      entityId: id,
      beforeJson: before,
      afterJson: updated,
      createdAt: new Date().toISOString(),
    });

    return updated;
  }

  /**
   * Returns audit events
   */
  public getAuditEvents(entityId?: string): AuditEvent[] {
    if (entityId) {
      return this.auditEvents.filter((e) => e.entityId === entityId);
    }
    return [...this.auditEvents].reverse();
  }
}

export const civicRepo = new CivicDataRepository();
