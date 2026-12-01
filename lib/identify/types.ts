export type FaceEmbeddingVector = number[];

export interface BoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
}

export type FaceQuality = "clear" | "low_quality";

export interface DetectedFace {
  faceId: string;
  boundingBox: BoundingBox;
  quality: FaceQuality;
  qualityScore: number; // 0.0 to 1.0 image sharpness/resolution indicator
  embedding: FaceEmbeddingVector;
}

export interface FaceDetectionOutput {
  faces: DetectedFace[];
  imageIssue?: "no_face" | "low_quality";
}

export interface IdentifyContextHint {
  state?: string;
  house?: string;
}

/**
 * Pluggable Face Provider Interface (RULES.md §8 & SYSTEM_ARCHITECTURE.md §2)
 * Allows swapping deterministic evaluation providers with InsightFace / ONNX / Cloud Vision services.
 */
export interface FaceProvider {
  readonly modelVersion: string;
  detectAndEmbed(input: {
    bytes: Uint8Array;
    filename?: string;
    contextHint?: IdentifyContextHint;
  }): Promise<FaceDetectionOutput>;
}

export interface InternalReferenceEmbedding {
  id: string;
  referenceImageId: string;
  politicianId: string;
  modelVersion: string;
  embedding: FaceEmbeddingVector;
  createdAt: string;
}

export interface CandidateMatchOutput {
  politicianId: string;
  slug: string;
  displayName: string;
  party: string;
  currentOffice: string;
  state: string;
  constituency: string;
  similarity: number; // Uncalibrated cosine similarity (NOT probability)
  status: "possible_match";
  metadataCrossCheck: string;
  referenceSourceName: string;
  referenceSourceUrl: string;
}

export interface FaceMatchResult {
  faceId: string;
  quality: FaceQuality;
  boundingBox: BoundingBox;
  status: "possible_match" | "no_confident_match" | "low_quality";
  matches: CandidateMatchOutput[];
  notice: string;
}

export interface IdentificationJobResultPayload {
  jobId: string;
  status: "queued" | "processing" | "completed" | "failed";
  expiresAt: string;
  createdAt: string;
  completedAt?: string | null;
  imageDeleted: boolean;
  probabilisticNotice: string;
  imageIssue?: "no_face" | "low_quality";
  faces: FaceMatchResult[];
  errorMessage?: string;
}
