import { SourceType, VerificationStatus } from "../db/types";

export type AskResponseConfidence =
  | "supported"
  | "insufficient_evidence"
  | "conflicting_sources"
  | "refused_policy"
  | "ambiguous";

export interface AiCitation {
  sourceId: string;
  label: string;
  url: string;
  sourceType: SourceType;
  retrievedAt: string;
  verificationStatus?: VerificationStatus;
}

export interface AiConflictEntry {
  value: string;
  verificationStatus: VerificationStatus;
  sourceName: string;
  sourceType: SourceType;
  retrievedAt: string;
}

export interface AiConflictDisclosure {
  fieldName: string;
  entries: AiConflictEntry[];
}

export interface AskQuestionInput {
  politicianId?: string;
  question: string;
}

export interface AskAnswerPayload {
  answer: string;
  citations: AiCitation[];
  confidence: AskResponseConfidence;
  politician?: {
    id: string;
    slug: string;
    displayName: string;
  };
  freshnessNote?: string;
  uncertaintyNote?: string;
  conflicts?: AiConflictDisclosure[];
}
