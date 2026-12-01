import { SourceType, VerificationStatus } from "../db/types";

export type AdapterId = "eci-affidavit" | "digital-sansad" | "state-legislature";

export interface RawSourceSnapshot {
  id: string;
  adapterId: AdapterId;
  sourceId: string;
  sourceUrl: string;
  sourceName: string;
  sourceType: SourceType;
  payloadHash: string; // SHA-256 checksum of canonical raw payload
  rawPayload: unknown;
  capturedAt: string;
  recordCount: number;
}

export interface NormalizedIngestRecord {
  externalRecordKey: string;
  politician: {
    canonicalName: string;
    displayName: string;
    officialIdentifier?: string | null;
    gender?: string | null;
    dateOfBirth?: string | null;
    stateCode?: string | null;
    stateName?: string | null;
    constituencyName?: string | null;
    house?: string | null;
    partyName?: string | null;
    partyAbbreviation?: string | null;
    currentOffice?: string | null;
    currentStatus?: string | null;
  };
  term?: {
    officeName: string;
    house?: string | null;
    startDate?: string | null;
    endDate?: string | null;
  };
  electionResult?: {
    electionType: string;
    year: number;
    house: string;
    votes?: number | null;
    votePercentage?: number | string | null;
    rank?: number | null;
    result?: string | null;
  };
  affidavit?: {
    electionYear: number;
    education?: string | null;
    occupation?: string | null;
    declaredAssets?: number | null;
    declaredLiabilities?: number | null;
    pendingCases?: number | null;
    convictions?: number | null;
    notes?: string | null;
  };
  parliamentaryActivity?: {
    house: string;
    termYear: number;
    attendancePercentage: number;
    questionsAsked: number;
    debatesParticipated: number;
    billsIntroduced: number;
  };
  claims: Array<{
    fieldName: string;
    valueJson: unknown;
  }>;
}

export interface SourceAdapter {
  id: AdapterId;
  name: string;
  description: string;
  sourceType: SourceType;
  allowedDomains: string[];
  parse(rawInput: unknown): NormalizedIngestRecord[];
}

export interface ValidationIssue {
  recordKey: string;
  field: string;
  severity: "ERROR" | "WARNING";
  message: string;
}

export interface PipelineIngestionReport {
  snapshotId: string;
  adapterId: AdapterId;
  sourceId: string;
  payloadHash: string;
  stagesCompleted: string[];
  summary: {
    recordsParsed: number;
    recordsValid: number;
    recordsRejected: number;
    matchedExisting: number;
    possibleMatchesQueued: number;
    newEntitiesCreated: number;
    claimsCreated: number;
    changeAlertsQueued: number;
  };
  reviewQueueClaimIds: string[];
  auditEventIds: string[];
  issues: ValidationIssue[];
  status: VerificationStatus | "COMPLETED";
}
