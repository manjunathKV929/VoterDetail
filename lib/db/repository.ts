import { v4 as uuidv4 } from "uuid";
import {
  Politician,
  Source,
  SourceType,
  Claim,
  PoliticalTerm,
  Election,
  ElectionResult,
  Affidavit,
  LegalDisclosure,
  EducationRecord,
  State,
  PoliticalParty,
  Constituency,
  Office,
  ParliamentaryActivity,
  PoliticianReferenceImage,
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
  SEED_EDUCATION_RECORDS,
  SEED_REFERENCE_IMAGES,
  SEED_FACE_EMBEDDINGS,
} from "./seed-data";
import { entityResolutionEngine, normalizePoliticianName } from "../resolution/entity-resolution";
import { NormalizedIngestRecord, RawSourceSnapshot } from "../pipeline/types";
import {
  AffidavitFinancialSummary,
  computeAffidavitSummary,
  computeElectionMetrics,
  ElectionSummaryMetrics,
  EnrichedAffidavit,
  EnrichedEducationRecord,
  EnrichedElectionResult,
} from "../modules/elections-affidavits";
import { buildPoliticianComparison, NormalizedComparisonResult } from "../modules/compare";
import {
  FaceMatchResult,
  IdentificationJobResultPayload,
  IdentifyContextHint,
  InternalReferenceEmbedding,
} from "../identify/types";
import { defaultFaceProvider } from "../identify/provider";
import { matchFaceAgainstApprovedReferences } from "../identify/vector-index";
import {
  classifyOfficeRole,
  INDIA_STATES_AND_UTS,
  isHistoricalTerm,
  OfficeRoleCategory,
  StateCoverageOverview,
  StateLegislatureMetadata,
  StateTermEntry,
} from "../modules/state-coverage";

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
  terms: Array<
    PoliticalTerm & {
      officeName?: string;
      partyName?: string;
      sourceName?: string;
      sourceUrl?: string;
      isHistorical?: boolean;
      roleCategory?: OfficeRoleCategory;
    }
  >;
  elections: EnrichedElectionResult[];
  electionSummary: ElectionSummaryMetrics;
  affidavits: EnrichedAffidavit[];
  affidavitSummary: AffidavitFinancialSummary;
  educationRecords: EnrichedEducationRecord[];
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
  roleCategory?: OfficeRoleCategory | "HISTORICAL";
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
  private educationRecords = new Map<string, EducationRecord>();
  private claims = new Map<string, Claim>();
  private parliamentaryActivity = new Map<string, ParliamentaryActivity>();
  private referenceImages = new Map<string, PoliticianReferenceImage>();
  private faceEmbeddings = new Map<string, InternalReferenceEmbedding>();
  private identificationJobs = new Map<
    string,
    {
      payload: IdentificationJobResultPayload;
      ephemeralBytes?: Uint8Array | null;
      filename?: string;
      contextHint?: IdentifyContextHint;
    }
  >();
  private rawSnapshots = new Map<string, RawSourceSnapshot>();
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
    for (const ed of SEED_EDUCATION_RECORDS) this.educationRecords.set(ed.id, ed);
    for (const cl of SEED_CLAIMS) this.claims.set(cl.id, cl);
    for (const pa of SEED_PARLIAMENTARY_ACTIVITY) this.parliamentaryActivity.set(pa.id, pa);
    for (const ref of SEED_REFERENCE_IMAGES) this.referenceImages.set(ref.id, ref);
    for (const emb of SEED_FACE_EMBEDDINGS) this.faceEmbeddings.set(emb.id, emb);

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
    const roleCategoryFilter = params.roleCategory;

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
        if (
          state &&
          (state.name.toLowerCase().includes(stateFilter) || state.code.toLowerCase() === stateFilter)
        ) {
          return true;
        }
        // Also match if politician served a state executive/assembly term in that state (e.g., CM of Gujarat)
        const polTerms = Array.from(this.terms.values()).filter((t) => t.politicianId === p.id);
        return polTerms.some((t) => {
          const officeName = (t.officeId ? this.offices.get(t.officeId)?.name : "") || "";
          const houseName = t.house || "";
          return (
            officeName.toLowerCase().includes(stateFilter) ||
            houseName.toLowerCase().includes(stateFilter)
          );
        });
      });
    }

    if (roleCategoryFilter) {
      list = list.filter((p) => {
        const polTerms = Array.from(this.terms.values()).filter((t) => t.politicianId === p.id);
        if (roleCategoryFilter === "HISTORICAL") {
          return polTerms.some((t) => isHistoricalTerm(t));
        }
        return polTerms.some((t) => {
          const officeName = t.officeId ? this.offices.get(t.officeId)?.name : undefined;
          return classifyOfficeRole(officeName) === roleCategoryFilter;
        });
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

    // Terms enriched with source metadata (current terms first, then newest startDate)
    const termsEnriched = polTerms
      .map((t) => {
        const o = t.officeId ? this.offices.get(t.officeId) : null;
        const p = t.partyId ? this.parties.get(t.partyId) : null;
        const s = this.sources.get(t.sourceId);
        return {
          ...t,
          officeName: o?.name,
          partyName: p?.name,
          sourceName: s?.name,
          sourceUrl: s?.url,
          isHistorical: isHistoricalTerm(t),
          roleCategory: classifyOfficeRole(o?.name),
        };
      })
      .sort((a, b) => {
        if (!a.endDate && b.endDate) return -1;
        if (a.endDate && !b.endDate) return 1;
        return (b.startDate || "").localeCompare(a.startDate || "");
      });

    // Elections enriched with constituency, party & source metadata (newest first)
    const electionsEnriched: EnrichedElectionResult[] = Array.from(this.electionResults.values())
      .filter((r) => r.politicianId === pol.id)
      .map((r) => {
        const e = this.elections.get(r.electionId);
        const s = this.sources.get(r.sourceId);
        const c = r.constituencyId ? this.constituencies.get(r.constituencyId) : null;
        const p = r.partyId ? this.parties.get(r.partyId) : null;
        return {
          ...r,
          electionYear: e?.year,
          electionType: e?.electionType,
          house: e?.house || c?.house,
          constituencyName: c?.name,
          partyName: p?.name,
          partyAbbreviation: p?.abbreviation || undefined,
          sourceName: s?.name,
          sourceUrl: s?.url,
        };
      })
      .sort((a, b) => (b.electionYear || 0) - (a.electionYear || 0));

    // Affidavits enriched with legal disclosures and sources (newest first)
    const affidavitsEnriched: EnrichedAffidavit[] = Array.from(this.affidavits.values())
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
          electionType: e?.electionType,
          disclosures,
          sourceName: s?.name,
          sourceUrl: s?.url,
          sourceRetrievedAt: s?.retrievedAt,
        };
      })
      .sort((a, b) => (b.electionYear || 0) - (a.electionYear || 0));

    // Structured Education Records enriched with sources
    const educationEnriched: EnrichedEducationRecord[] = Array.from(this.educationRecords.values())
      .filter((ed) => ed.politicianId === pol.id)
      .map((ed) => {
        const s = this.sources.get(ed.sourceId);
        return {
          ...ed,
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
    educationEnriched.forEach((ed) => sourceIds.add(ed.sourceId));
    claimsEnriched.forEach((c) => sourceIds.add(c.sourceId));
    parliaEnriched.forEach((p) => sourceIds.add(p.sourceId));

    const uniqueSources: Source[] = [];
    for (const sid of sourceIds) {
      const src = this.sources.get(sid);
      if (src) uniqueSources.push(src);
    }

    const electionSummary = computeElectionMetrics(electionsEnriched);
    const affidavitSummary = computeAffidavitSummary(affidavitsEnriched, educationEnriched);

    return {
      ...summary,
      gender: pol.gender,
      dateOfBirth: pol.dateOfBirth,
      terms: termsEnriched,
      elections: electionsEnriched,
      electionSummary,
      affidavits: affidavitsEnriched,
      affidavitSummary,
      educationRecords: educationEnriched,
      claims: claimsEnriched,
      parliamentaryActivity: parliaEnriched,
      sources: uniqueSources,
    };
  }

  /**
   * Returns enriched election results and metrics for a politician
   */
  public getPoliticianElections(idOrSlug: string): {
    politicianId: string;
    politicianName: string;
    summary: ElectionSummaryMetrics;
    results: EnrichedElectionResult[];
  } | null {
    const profile = this.getProfile(idOrSlug);
    if (!profile) return null;
    return {
      politicianId: profile.id,
      politicianName: profile.displayName,
      summary: profile.electionSummary,
      results: profile.elections,
    };
  }

  /**
   * Returns enriched affidavits, education records, and financial/legal disclosures for a politician
   */
  public getPoliticianAffidavits(idOrSlug: string): {
    politicianId: string;
    politicianName: string;
    summary: AffidavitFinancialSummary;
    affidavits: EnrichedAffidavit[];
    educationRecords: EnrichedEducationRecord[];
  } | null {
    const profile = this.getProfile(idOrSlug);
    if (!profile) return null;
    return {
      politicianId: profile.id,
      politicianName: profile.displayName,
      summary: profile.affidavitSummary,
      affidavits: profile.affidavits,
      educationRecords: profile.educationRecords,
    };
  }

  /**
   * Side-by-side neutral comparison between two verified politicians (API_SPEC.md §3).
   */
  public comparePoliticians(
    leftIdOrSlug: string,
    rightIdOrSlug: string
  ): NormalizedComparisonResult | null {
    const left = this.getProfile(leftIdOrSlug);
    const right = this.getProfile(rightIdOrSlug);
    if (!left || !right) return null;
    return buildPoliticianComparison(left, right);
  }

  private termMatchesState(term: PoliticalTerm, meta: StateLegislatureMetadata): boolean {
    const officeName = (term.officeId ? this.offices.get(term.officeId)?.name : "") || "";
    const houseName = term.house || "";
    const constituency = term.constituencyId ? this.constituencies.get(term.constituencyId) : null;
    const pol = this.politicians.get(term.politicianId);
    const registeredState =
      (constituency?.stateId && this.states.get(constituency.stateId)) ||
      (pol?.stateId && this.states.get(pol.stateId)) ||
      null;

    if (
      officeName.toLowerCase().includes(meta.name.toLowerCase()) ||
      houseName.toLowerCase().includes(meta.name.toLowerCase())
    ) {
      return true;
    }

    if (registeredState && !term.endDate && registeredState.code.toUpperCase() === meta.code.toUpperCase()) {
      return true;
    }

    return Boolean(
      constituency?.stateId &&
        this.states.get(constituency.stateId)?.code.toUpperCase() === meta.code.toUpperCase()
    );
  }

  private buildStateTermEntries(meta: StateLegislatureMetadata): StateTermEntry[] {
    const entries: StateTermEntry[] = [];
    for (const term of this.terms.values()) {
      if (!this.termMatchesState(term, meta)) continue;
      const pol = this.politicians.get(term.politicianId);
      if (!pol) continue;
      const office = term.officeId ? this.offices.get(term.officeId) : null;
      const party = term.partyId ? this.parties.get(term.partyId) : null;
      const constituency = term.constituencyId ? this.constituencies.get(term.constituencyId) : null;
      const source = this.sources.get(term.sourceId);

      entries.push({
        termId: term.id,
        politicianId: pol.id,
        politicianSlug: pol.slug,
        politicianName: pol.displayName,
        officeName: office?.name || "Public Office",
        roleCategory: classifyOfficeRole(office?.name),
        partyName: party?.name || "Independent / Non-Partisan",
        constituencyName: constituency?.name || meta.name,
        house: term.house || meta.assemblyName || "Legislature",
        startDate: term.startDate ?? null,
        endDate: term.endDate ?? null,
        isHistorical: isHistoricalTerm(term),
        sourceName: source?.name || "Official Public Record",
        sourceUrl: source?.url || meta.officialLegislaturePortal,
      });
    }

    return entries.sort((a, b) => {
      if (!a.isHistorical && b.isHistorical) return -1;
      if (a.isHistorical && !b.isHistorical) return 1;
      return (b.startDate || "").localeCompare(a.startDate || "");
    });
  }

  /**
   * Returns all 28 Indian States and 8 Union Territories with assembly metadata and live record counts.
   */
  public getStateCoverageList(): StateCoverageOverview[] {
    return INDIA_STATES_AND_UTS.map((meta) => {
      const regState = Array.from(this.states.values()).find(
        (s) => s.code.toUpperCase() === meta.code.toUpperCase()
      );
      const constituenciesCount = regState
        ? Array.from(this.constituencies.values()).filter((c) => c.stateId === regState.id).length
        : 0;
      const entries = this.buildStateTermEntries(meta);
      const uniquePolIds = new Set(entries.map((e) => e.politicianId));

      return {
        ...meta,
        registeredStateId: regState?.id,
        verifiedRepresentativesCount: uniquePolIds.size,
        chiefMinisterTermsCount: entries.filter((e) => e.roleCategory === "CHIEF_MINISTER").length,
        ministerTermsCount: entries.filter((e) => e.roleCategory === "MINISTER").length,
        historicalTermsCount: entries.filter((e) => e.isHistorical).length,
        constituenciesCount,
      };
    });
  }

  /**
   * Returns detailed legislature, CM, Minister, Assembly, and historical records for a State/UT code or name.
   */
  public getStateDetail(codeOrName: string): {
    metadata: StateLegislatureMetadata;
    constituencies: Constituency[];
    representatives: PoliticianSummary[];
    chiefMinisters: StateTermEntry[];
    ministers: StateTermEntry[];
    assemblyAndOtherTerms: StateTermEntry[];
    historicalTerms: StateTermEntry[];
    sources: Source[];
  } | null {
    const key = codeOrName.trim().toLowerCase();
    const meta = INDIA_STATES_AND_UTS.find(
      (s) => s.code.toLowerCase() === key || s.name.toLowerCase() === key || s.name.toLowerCase().replace(/\s+/g, "-") === key
    );
    if (!meta) return null;

    const regState = Array.from(this.states.values()).find(
      (s) => s.code.toUpperCase() === meta.code.toUpperCase()
    );
    const constituencies = regState
      ? Array.from(this.constituencies.values()).filter((c) => c.stateId === regState.id)
      : [];

    const allEntries = this.buildStateTermEntries(meta);
    const uniquePolIds = Array.from(new Set(allEntries.map((e) => e.politicianId)));
    const representatives = uniquePolIds
      .map((id) => this.politicians.get(id))
      .filter((p): p is Politician => Boolean(p))
      .map((p) => this.buildSummary(p));

    const sourceIds = new Set<string>();
    for (const term of this.terms.values()) {
      if (this.termMatchesState(term, meta)) {
        sourceIds.add(term.sourceId);
      }
    }
    const sources: Source[] = [];
    for (const sid of sourceIds) {
      const src = this.sources.get(sid);
      if (src) sources.push(src);
    }

    return {
      metadata: meta,
      constituencies,
      representatives,
      chiefMinisters: allEntries.filter((e) => e.roleCategory === "CHIEF_MINISTER"),
      ministers: allEntries.filter((e) => e.roleCategory === "MINISTER"),
      assemblyAndOtherTerms: allEntries.filter(
        (e) => e.roleCategory !== "CHIEF_MINISTER" && e.roleCategory !== "MINISTER"
      ),
      historicalTerms: allEntries.filter((e) => e.isHistorical),
      sources,
    };
  }

  /**
   * Lists reference images (metadata only, never raw embeddings).
   */
  public getReferenceImages(approvedOnly = false): PoliticianReferenceImage[] {
    const all = Array.from(this.referenceImages.values());
    return approvedOnly ? all.filter((r) => r.approved) : all;
  }

  /**
   * Admin Action: Registers an official politician reference image and optionally embeds it if approved.
   */
  public addReferenceImage(input: {
    politicianIdOrSlug: string;
    storageKey: string;
    sourceId?: string;
    sourceUrl?: string;
    sourceName?: string;
    approved?: boolean;
    embedding?: number[];
    actorId?: string;
  }): { referenceImage: PoliticianReferenceImage; embedded: boolean } | null {
    const pol =
      this.politicians.get(input.politicianIdOrSlug) ||
      Array.from(this.politicians.values()).find(
        (p) => p.slug === input.politicianIdOrSlug.toLowerCase()
      );
    if (!pol) return null;

    let resolvedSourceId = input.sourceId;
    if (!resolvedSourceId && input.sourceUrl) {
      const src = this.ensureSource({
        name: input.sourceName || `Official Portrait (${pol.displayName})`,
        sourceType: "OFFICIAL_GOVERNMENT",
        url: input.sourceUrl,
        actorId: input.actorId,
      });
      resolvedSourceId = src.id;
    }

    if (!resolvedSourceId || !this.sources.has(resolvedSourceId)) {
      return null;
    }

    const refImage: PoliticianReferenceImage = {
      id: uuidv4(),
      politicianId: pol.id,
      storageKey: input.storageKey,
      sourceId: resolvedSourceId,
      approved: Boolean(input.approved),
      createdAt: new Date().toISOString(),
    };

    this.referenceImages.set(refImage.id, refImage);

    let embedded = false;
    if (refImage.approved && input.embedding && input.embedding.length > 0) {
      const embRecord: InternalReferenceEmbedding = {
        id: uuidv4(),
        referenceImageId: refImage.id,
        politicianId: pol.id,
        modelVersion: defaultFaceProvider.modelVersion,
        embedding: input.embedding,
        createdAt: refImage.createdAt,
      };
      this.faceEmbeddings.set(embRecord.id, embRecord);
      embedded = true;
    }

    this.appendAuditEvent(
      input.actorId || "00000000-0000-0000-0000-000000000001",
      "ADD_REFERENCE_IMAGE",
      "REFERENCE_IMAGE",
      refImage.id,
      null,
      { ...refImage, embedded }
    );

    return { referenceImage: refImage, embedded };
  }

  /**
   * Queues an ephemeral photo identification job with a strict 5-minute retention TTL.
   */
  public createIdentificationJob(input: {
    bytes: Uint8Array;
    filename: string;
    contextHint?: IdentifyContextHint;
  }): IdentificationJobResultPayload {
    const jobId = uuidv4();
    const now = new Date();
    const expiresAt = new Date(now.getTime() + 5 * 60 * 1000).toISOString();

    const payload: IdentificationJobResultPayload = {
      jobId,
      status: "queued",
      createdAt: now.toISOString(),
      expiresAt,
      completedAt: null,
      imageDeleted: false,
      probabilisticNotice:
        "Face recognition is probabilistic, not proof of identity. Always verify candidate matches against official public records.",
      faces: [],
    };

    this.identificationJobs.set(jobId, {
      payload,
      ephemeralBytes: input.bytes,
      filename: input.filename,
      contextHint: input.contextHint,
    });

    return payload;
  }

  /**
   * Processes (if queued) and returns an identification job, automatically purging uploaded bytes.
   */
  public async getOrProcessIdentificationJob(
    jobId: string
  ): Promise<IdentificationJobResultPayload | null> {
    const entry = this.identificationJobs.get(jobId);
    if (!entry) return null;

    const nowMs = Date.now();
    if (nowMs > new Date(entry.payload.expiresAt).getTime() && entry.payload.status !== "completed") {
      entry.ephemeralBytes = null;
      entry.payload.imageDeleted = true;
      entry.payload.status = "failed";
      entry.payload.errorMessage = "Temporary photo expired under retention policy before processing.";
      return entry.payload;
    }

    if (entry.payload.status === "queued" && entry.ephemeralBytes) {
      entry.payload.status = "processing";
      try {
        const detection = await defaultFaceProvider.detectAndEmbed({
          bytes: entry.ephemeralBytes,
          filename: entry.filename,
          contextHint: entry.contextHint,
        });

        // Immediately purge raw uploaded photo bytes after feature extraction (SECURITY_MODEL.md §12)
        entry.ephemeralBytes = null;
        entry.payload.imageDeleted = true;

        const approvedRefs = this.getReferenceImages(true);
        const internalEmbeddings = Array.from(this.faceEmbeddings.values());

        const faceResults: FaceMatchResult[] = detection.faces.map((face) =>
          matchFaceAgainstApprovedReferences({
            face,
            referenceImages: approvedRefs,
            embeddings: internalEmbeddings,
            getProfile: (id) => this.getProfile(id),
            getSource: (id) => this.getSourceById(id),
            contextHint: entry.contextHint,
          })
        );

        entry.payload.imageIssue = detection.imageIssue;
        entry.payload.faces = faceResults;
        entry.payload.status = "completed";
        entry.payload.completedAt = new Date().toISOString();
      } catch {
        entry.ephemeralBytes = null;
        entry.payload.imageDeleted = true;
        entry.payload.status = "failed";
        entry.payload.errorMessage = "Unable to process uploaded image safely.";
      }
    }

    return entry.payload;
  }

  /**
   * Internal check helper for verification/tests that ephemeral bytes were purged.
   */
  public hasEphemeralImageBytes(jobId: string): boolean {
    const entry = this.identificationJobs.get(jobId);
    return Boolean(entry?.ephemeralBytes && entry.ephemeralBytes.byteLength > 0);
  }

  /**
   * Returns a single source by ID
   */
  public getSourceById(sourceId: string): Source | null {
    return this.sources.get(sourceId) || null;
  }

  /**
   * Returns all sources in registry
   */
  public getAllSources(): Source[] {
    return Array.from(this.sources.values());
  }

  /**
   * Returns a single claim enriched with source & politician details
   */
  public getClaimById(claimId: string): (Claim & { politicianName?: string; source?: Source | null }) | null {
    const claim = this.claims.get(claimId);
    if (!claim) return null;
    const pol = this.politicians.get(claim.politicianId);
    const src = this.sources.get(claim.sourceId) || null;
    return {
      ...claim,
      politicianName: pol?.displayName,
      source: src,
    };
  }

  /**
   * Returns immutable raw source snapshots (newest first)
   */
  public getRawSnapshots(): RawSourceSnapshot[] {
    return Array.from(this.rawSnapshots.values()).reverse();
  }

  public getRawSnapshotById(snapshotId: string): RawSourceSnapshot | null {
    return this.rawSnapshots.get(snapshotId) || null;
  }

  private appendAuditEvent(
    actorId: string,
    action: string,
    entityType: string,
    entityId: string | null,
    beforeJson: unknown,
    afterJson: unknown
  ): AuditEvent {
    const event: AuditEvent = {
      id: uuidv4(),
      actorId,
      action,
      entityType,
      entityId,
      beforeJson,
      afterJson,
      createdAt: new Date().toISOString(),
    };
    this.auditEvents.push(event);
    return event;
  }

  /**
   * Registers an approved Source if not already present by URL + checksum, otherwise returns existing source.
   */
  public ensureSource(input: {
    name: string;
    sourceType: SourceType;
    url: string;
    publisher?: string | null;
    publishedAt?: string | null;
    checksum?: string | null;
    actorId?: string;
  }): Source {
    const existing = Array.from(this.sources.values()).find(
      (s) => s.url === input.url && (!input.checksum || s.checksum === input.checksum)
    );
    if (existing) return existing;

    const newSource: Source = {
      id: uuidv4(),
      name: input.name,
      sourceType: input.sourceType,
      url: input.url,
      publisher: input.publisher ?? null,
      publishedAt: input.publishedAt ?? null,
      retrievedAt: new Date().toISOString(),
      license: "Official Public Record",
      checksum: input.checksum ?? null,
    };

    this.sources.set(newSource.id, newSource);
    this.appendAuditEvent(
      input.actorId || "00000000-0000-0000-0000-000000000001",
      "REGISTER_SOURCE",
      "SOURCE",
      newSource.id,
      null,
      newSource
    );
    return newSource;
  }

  /**
   * Stores an immutable raw snapshot (never overwrites existing snapshots).
   */
  public saveImmutableSnapshot(snapshot: RawSourceSnapshot, actorId: string): {
    snapshot: RawSourceSnapshot;
    auditEvent: AuditEvent;
  } {
    if (this.rawSnapshots.has(snapshot.id)) {
      throw new Error(`Immutable snapshot '${snapshot.id}' already exists and cannot be overwritten.`);
    }
    this.rawSnapshots.set(snapshot.id, snapshot);
    const auditEvent = this.appendAuditEvent(
      actorId,
      "CAPTURE_RAW_SNAPSHOT",
      "RAW_SNAPSHOT",
      snapshot.id,
      null,
      {
        adapterId: snapshot.adapterId,
        sourceUrl: snapshot.sourceUrl,
        payloadHash: snapshot.payloadHash,
        recordCount: snapshot.recordCount,
      }
    );
    return { snapshot, auditEvent };
  }

  private findOrCreateState(stateCode?: string | null, stateName?: string | null): State | null {
    if (!stateCode && !stateName) return null;
    const found = Array.from(this.states.values()).find(
      (s) =>
        (stateCode && s.code.toUpperCase() === stateCode.toUpperCase()) ||
        (stateName && s.name.toLowerCase() === stateName.toLowerCase())
    );
    if (found) return found;

    const created: State = {
      id: uuidv4(),
      name: stateName || stateCode || "Unknown State",
      code: (stateCode || (stateName || "ST").slice(0, 2)).toUpperCase(),
    };
    this.states.set(created.id, created);
    return created;
  }

  private findOrCreateParty(partyName?: string | null, partyAbbr?: string | null): PoliticalParty | null {
    if (!partyName && !partyAbbr) return null;
    const found = Array.from(this.parties.values()).find(
      (p) =>
        (partyAbbr && p.abbreviation?.toUpperCase() === partyAbbr.toUpperCase()) ||
        (partyName && p.name.toLowerCase() === partyName.toLowerCase())
    );
    if (found) return found;

    const created: PoliticalParty = {
      id: uuidv4(),
      name: partyName || partyAbbr || "Independent",
      abbreviation: partyAbbr || null,
    };
    this.parties.set(created.id, created);
    return created;
  }

  private findOrCreateConstituency(
    name?: string | null,
    stateId?: string | null,
    house?: string | null
  ): Constituency | null {
    if (!name || !stateId) return null;
    const found = Array.from(this.constituencies.values()).find(
      (c) =>
        c.name.toLowerCase() === name.toLowerCase() &&
        c.stateId === stateId &&
        (!house || c.house.toLowerCase() === house.toLowerCase())
    );
    if (found) return found;

    const created: Constituency = {
      id: uuidv4(),
      name,
      stateId,
      house: house || "Lok Sabha",
    };
    this.constituencies.set(created.id, created);
    return created;
  }

  private findOrCreateOffice(officeName?: string | null): Office | null {
    if (!officeName) return null;
    const found = Array.from(this.offices.values()).find(
      (o) => o.name.toLowerCase() === officeName.toLowerCase()
    );
    if (found) return found;

    const created: Office = {
      id: uuidv4(),
      name: officeName,
      level: officeName.toLowerCase().includes("parliament") ? "Union Legislative" : "Public Office",
    };
    this.offices.set(created.id, created);
    return created;
  }

  /**
   * Resolves, detects changes/conflicts, and ingests validated normalized records into the canonical database + review queue.
   */
  public applyNormalizedIngestBatch(params: {
    records: NormalizedIngestRecord[];
    sourceId: string;
    snapshotId: string;
    actorId: string;
  }): {
    matchedExisting: number;
    possibleMatchesQueued: number;
    newEntitiesCreated: number;
    claimsCreated: number;
    changeAlertsQueued: number;
    reviewQueueClaimIds: string[];
    auditEventIds: string[];
  } {
    let matchedExisting = 0;
    let possibleMatchesQueued = 0;
    let newEntitiesCreated = 0;
    let claimsCreated = 0;
    let changeAlertsQueued = 0;
    const reviewQueueClaimIds: string[] = [];
    const auditEventIds: string[] = [];

    const existingCorpus = Array.from(this.politicians.values()).map((p) => ({
      ...p,
      stateCode: p.stateId ? this.states.get(p.stateId)?.code : undefined,
    }));

    for (const rec of params.records) {
      const state = this.findOrCreateState(rec.politician.stateCode, rec.politician.stateName);
      const party = this.findOrCreateParty(rec.politician.partyName, rec.politician.partyAbbreviation);
      const constituency = this.findOrCreateConstituency(
        rec.politician.constituencyName,
        state?.id,
        rec.politician.house
      );
      const office = this.findOrCreateOffice(rec.politician.currentOffice);

      const resolution = entityResolutionEngine.resolve(
        {
          name: rec.politician.canonicalName,
          officialIdentifier: rec.politician.officialIdentifier,
          stateId: state?.id,
          stateCode: state?.code,
          constituency: constituency?.name,
          house: rec.politician.house,
          partyAbbreviation: party?.abbreviation,
          dateOfBirth: rec.politician.dateOfBirth,
        },
        existingCorpus
      );

      let targetPoliticianId: string;

      if (
        (resolution.status === "EXACT_MATCH" || resolution.status === "CONFIDENT_MATCH") &&
        resolution.matchedPoliticianId
      ) {
        targetPoliticianId = resolution.matchedPoliticianId;
        matchedExisting++;

        // Change detection (THREAT_MODEL T10): if office differs from current verified profile, queue change alert!
        const existingProfile = this.getProfile(targetPoliticianId);
        if (
          existingProfile &&
          rec.politician.currentOffice &&
          existingProfile.currentOffice.toLowerCase() !== rec.politician.currentOffice.toLowerCase()
        ) {
          const changeClaim: Claim = {
            id: uuidv4(),
            politicianId: targetPoliticianId,
            fieldName: "office_change_detected",
            valueJson: {
              previousOffice: existingProfile.currentOffice,
              incomingOffice: rec.politician.currentOffice,
              snapshotId: params.snapshotId,
            },
            sourceId: params.sourceId,
            verificationStatus: "PENDING_REVIEW",
            verifiedAt: null,
            reviewedBy: null,
          };
          this.claims.set(changeClaim.id, changeClaim);
          reviewQueueClaimIds.push(changeClaim.id);
          claimsCreated++;
          changeAlertsQueued++;

          const evt = this.appendAuditEvent(
            params.actorId,
            "FLAG_CHANGE_DETECTED",
            "CLAIM",
            changeClaim.id,
            { currentOffice: existingProfile.currentOffice },
            changeClaim
          );
          auditEventIds.push(evt.id);
        }
      } else {
        // Create distinct candidate entity (never silently merge uncertain matches!)
        const baseSlug = rec.politician.displayName
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");
        const uniqueSlug = Array.from(this.politicians.values()).some((p) => p.slug === baseSlug)
          ? `${baseSlug}-${uuidv4().slice(0, 6)}`
          : baseSlug;

        const now = new Date().toISOString();
        const newPol: Politician = {
          id: uuidv4(),
          canonicalName: rec.politician.canonicalName,
          displayName: rec.politician.displayName,
          slug: uniqueSlug,
          gender: rec.politician.gender ?? null,
          dateOfBirth: rec.politician.dateOfBirth ?? null,
          stateId: state?.id ?? null,
          currentStatus: "Pending Verification",
          createdAt: now,
          updatedAt: now,
        };
        this.politicians.set(newPol.id, newPol);
        existingCorpus.push({ ...newPol, stateCode: state?.code });
        targetPoliticianId = newPol.id;
        newEntitiesCreated++;

        const evt = this.appendAuditEvent(
          params.actorId,
          "INGEST_NEW_POLITICIAN_CANDIDATE",
          "POLITICIAN",
          newPol.id,
          null,
          { politician: newPol, snapshotId: params.snapshotId }
        );
        auditEventIds.push(evt.id);

        if (resolution.status === "POSSIBLE_MATCH_NEEDS_REVIEW" && resolution.matchedPoliticianId) {
          possibleMatchesQueued++;
          const mergeCandidateClaim: Claim = {
            id: uuidv4(),
            politicianId: targetPoliticianId,
            fieldName: "entity_resolution_candidate",
            valueJson: {
              suspectedExistingPoliticianId: resolution.matchedPoliticianId,
              confidence: resolution.confidence,
              reasons: resolution.reasons,
              snapshotId: params.snapshotId,
            },
            sourceId: params.sourceId,
            verificationStatus: "PENDING_REVIEW",
            verifiedAt: null,
            reviewedBy: null,
          };
          this.claims.set(mergeCandidateClaim.id, mergeCandidateClaim);
          reviewQueueClaimIds.push(mergeCandidateClaim.id);
          claimsCreated++;
        }
      }

      // Queue term if provided
      if (rec.term) {
        const term: PoliticalTerm = {
          id: uuidv4(),
          politicianId: targetPoliticianId,
          officeId: office?.id ?? null,
          partyId: party?.id ?? null,
          constituencyId: constituency?.id ?? null,
          house: rec.term.house || rec.politician.house || null,
          startDate: rec.term.startDate ?? null,
          endDate: rec.term.endDate ?? null,
          sourceId: params.sourceId,
        };
        this.terms.set(term.id, term);
      }

      // Queue election & affidavit if provided
      let electionId: string | null = null;
      if (rec.electionResult || rec.affidavit) {
        const year = rec.electionResult?.year || rec.affidavit?.electionYear || 2024;
        const house = rec.electionResult?.house || rec.politician.house || "Lok Sabha";
        let election = Array.from(this.elections.values()).find(
          (e) => e.year === year && e.house.toLowerCase() === house.toLowerCase()
        );
        if (!election) {
          election = {
            id: uuidv4(),
            electionType: rec.electionResult?.electionType || `Election (${house})`,
            year,
            house,
            stateId: state?.id ?? null,
          };
          this.elections.set(election.id, election);
        }
        electionId = election.id;
      }

      if (rec.electionResult && electionId) {
        const er: ElectionResult = {
          id: uuidv4(),
          electionId,
          politicianId: targetPoliticianId,
          constituencyId: constituency?.id ?? null,
          partyId: party?.id ?? null,
          votes: rec.electionResult.votes ?? null,
          votePercentage: rec.electionResult.votePercentage ?? null,
          rank: rec.electionResult.rank ?? null,
          result: rec.electionResult.result ?? null,
          sourceId: params.sourceId,
        };
        this.electionResults.set(er.id, er);
      }

      if (rec.affidavit && electionId) {
        const affidavit: Affidavit = {
          id: uuidv4(),
          politicianId: targetPoliticianId,
          electionId,
          education: rec.affidavit.education ?? null,
          occupation: rec.affidavit.occupation ?? null,
          declaredAssets: rec.affidavit.declaredAssets ?? null,
          declaredLiabilities: rec.affidavit.declaredLiabilities ?? null,
          sourceId: params.sourceId,
        };
        this.affidavits.set(affidavit.id, affidavit);

        if (rec.affidavit.education) {
          const ed: EducationRecord = {
            id: uuidv4(),
            politicianId: targetPoliticianId,
            qualification: rec.affidavit.education,
            institution: null,
            year: String(rec.affidavit.electionYear),
            sourceId: params.sourceId,
          };
          this.educationRecords.set(ed.id, ed);
        }

        if (rec.affidavit.pendingCases !== undefined || rec.affidavit.notes) {
          const ld: LegalDisclosure = {
            id: uuidv4(),
            affidavitId: affidavit.id,
            pendingCases: rec.affidavit.pendingCases ?? 0,
            convictions: rec.affidavit.convictions ?? 0,
            notes: rec.affidavit.notes ?? null,
            sourceId: params.sourceId,
          };
          this.legalDisclosures.set(ld.id, ld);
        }
      }

      if (rec.parliamentaryActivity) {
        const pa: ParliamentaryActivity = {
          id: uuidv4(),
          politicianId: targetPoliticianId,
          house: rec.parliamentaryActivity.house,
          termYear: rec.parliamentaryActivity.termYear,
          attendancePercentage: rec.parliamentaryActivity.attendancePercentage,
          questionsAsked: rec.parliamentaryActivity.questionsAsked,
          debatesParticipated: rec.parliamentaryActivity.debatesParticipated,
          billsIntroduced: rec.parliamentaryActivity.billsIntroduced,
          sourceId: params.sourceId,
        };
        this.parliamentaryActivity.set(pa.id, pa);
      }

      // All ingested factual claims enter as PENDING_REVIEW for admin verification
      for (const cl of rec.claims) {
        const newClaim: Claim = {
          id: uuidv4(),
          politicianId: targetPoliticianId,
          fieldName: cl.fieldName,
          valueJson: cl.valueJson,
          sourceId: params.sourceId,
          verificationStatus: "PENDING_REVIEW",
          verifiedAt: null,
          reviewedBy: null,
        };
        this.claims.set(newClaim.id, newClaim);
        reviewQueueClaimIds.push(newClaim.id);
        claimsCreated++;
      }

      const ingestAudit = this.appendAuditEvent(
        params.actorId,
        "INGEST_RECORDS_TO_REVIEW_QUEUE",
        "POLITICIAN",
        targetPoliticianId,
        null,
        {
          snapshotId: params.snapshotId,
          externalRecordKey: rec.externalRecordKey,
          resolutionStatus: resolution.status,
          claimsCreated: rec.claims.length,
        }
      );
      auditEventIds.push(ingestAudit.id);
    }

    return {
      matchedExisting,
      possibleMatchesQueued,
      newEntitiesCreated,
      claimsCreated,
      changeAlertsQueued,
      reviewQueueClaimIds,
      auditEventIds,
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

    // Refresh parent politician freshness timestamp & promote pending verification status
    const pol = this.politicians.get(claim.politicianId);
    if (pol && newStatus === "VERIFIED") {
      this.politicians.set(pol.id, {
        ...pol,
        currentStatus: pol.currentStatus === "Pending Verification" ? "In Office" : pol.currentStatus,
        updatedAt: claim.verifiedAt,
      });
    }

    // Create Audit Event
    this.appendAuditEvent(
      actorId,
      "VERIFY_CLAIM",
      "CLAIM",
      claimId,
      before,
      { ...claim, notes }
    );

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

  /**
   * Production Observability & Data-Quality Integrity Metrics (TEST_PLAN.md §5 & PRD §11)
   */
  public getProvenanceAndIntegrityStats(): {
    politiciansCount: number;
    uniqueSlugsCount: number;
    sourcesCount: number;
    claimsTotal: number;
    claimsVerified: number;
    claimsWithValidSource: number;
    provenanceCoveragePercent: number;
    hasNegativeDeclaredAssets: boolean;
    snapshotsCount: number;
    auditEventsCount: number;
  } {
    const claimsList = Array.from(this.claims.values());
    const claimsVerified = claimsList.filter((c) => c.verificationStatus === "VERIFIED").length;
    const claimsWithValidSource = claimsList.filter((c) => this.sources.has(c.sourceId)).length;
    const provenanceCoveragePercent =
      claimsList.length > 0
        ? Number(((claimsWithValidSource / claimsList.length) * 100).toFixed(2))
        : 100;

    const uniqueSlugs = new Set(Array.from(this.politicians.values()).map((p) => p.slug));
    const hasNegativeDeclaredAssets = Array.from(this.affidavits.values()).some(
      (a) => a.declaredAssets !== null && a.declaredAssets !== undefined && Number(a.declaredAssets) < 0
    );

    return {
      politiciansCount: this.politicians.size,
      uniqueSlugsCount: uniqueSlugs.size,
      sourcesCount: this.sources.size,
      claimsTotal: claimsList.length,
      claimsVerified,
      claimsWithValidSource,
      provenanceCoveragePercent,
      hasNegativeDeclaredAssets,
      snapshotsCount: this.rawSnapshots.size,
      auditEventsCount: this.auditEvents.length,
    };
  }
}

export const civicRepo = new CivicDataRepository();
