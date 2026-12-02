// Domain entity types matching DATABASE_SCHEMA.md

export interface State {
  id: string;
  name: string;
  code: string;
}

export interface PoliticalParty {
  id: string;
  name: string;
  abbreviation?: string | null;
  officialIdentifier?: string | null;
  websiteUrl?: string | null;
}

export interface Constituency {
  id: string;
  name: string;
  stateId: string;
  house: string;
  officialIdentifier?: string | null;
}

export interface Office {
  id: string;
  name: string;
  level: string;
}

export interface Politician {
  id: string;
  canonicalName: string;
  displayName: string;
  slug: string;
  gender?: string | null;
  dateOfBirth?: string | null;
  stateId?: string | null;
  currentStatus?: string | null;
  createdAt: string;
  updatedAt: string;
}

export type SourceType =
  | "OFFICIAL_ECI"
  | "OFFICIAL_PARLIAMENT"
  | "OFFICIAL_GOVERNMENT"
  | "SECONDARY_VERIFIED"
  | "NEWS_REPORT";

export interface Source {
  id: string;
  name: string;
  sourceType: SourceType;
  url: string;
  publisher?: string | null;
  publishedAt?: string | null;
  retrievedAt: string;
  license?: string | null;
  checksum?: string | null;
}

export type VerificationStatus = "VERIFIED" | "PENDING_REVIEW" | "DISPUTED" | "REJECTED";

export interface Claim {
  id: string;
  politicianId: string;
  fieldName: string;
  valueJson: unknown;
  sourceId: string;
  verificationStatus: VerificationStatus;
  verifiedAt?: string | null;
  reviewedBy?: string | null;
}

export interface PoliticalTerm {
  id: string;
  politicianId: string;
  officeId?: string | null;
  partyId?: string | null;
  constituencyId?: string | null;
  house?: string | null;
  startDate?: string | null;
  endDate?: string | null;
  sourceId: string;
}

export interface Election {
  id: string;
  electionType: string;
  year: number;
  house: string;
  stateId?: string | null;
}

export interface ElectionResult {
  id: string;
  electionId: string;
  politicianId: string;
  constituencyId?: string | null;
  partyId?: string | null;
  votes?: number | string | null;
  votePercentage?: number | string | null;
  rank?: number | null;
  result?: string | null;
  sourceId: string;
}

export interface Affidavit {
  id: string;
  politicianId: string;
  electionId: string;
  education?: string | null;
  occupation?: string | null;
  declaredAssets?: number | string | null;
  declaredLiabilities?: number | string | null;
  sourceId: string;
}

export interface LegalDisclosure {
  id: string;
  affidavitId: string;
  pendingCases?: number | null;
  convictions?: number | null;
  notes?: string | null;
  sourceId: string;
}

export interface EducationRecord {
  id: string;
  politicianId: string;
  qualification?: string | null;
  institution?: string | null;
  year?: string | null;
  sourceId: string;
}

export interface ParliamentaryActivity {
  id: string;
  politicianId: string;
  house: string;
  termYear: number;
  attendancePercentage: number;
  questionsAsked: number;
  debatesParticipated: number;
  billsIntroduced: number;
  sourceId: string;
}

export interface PoliticianReferenceImage {
  id: string;
  politicianId: string;
  storageKey: string;
  sourceId: string;
  approved: boolean;
  createdAt: string;
}

export interface AuditEvent {
  id: string;
  actorId?: string | null;
  action: string;
  entityType: string;
  entityId?: string | null;
  beforeJson?: unknown;
  afterJson?: unknown;
  createdAt: string;
}
