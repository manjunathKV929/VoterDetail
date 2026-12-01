import { PoliticianProfile } from "../db/repository";
import { PoliticianReferenceImage, Source } from "../db/types";
import {
  CandidateMatchOutput,
  DetectedFace,
  FaceEmbeddingVector,
  FaceMatchResult,
  IdentifyContextHint,
  InternalReferenceEmbedding,
} from "./types";

export const DEFAULT_MATCH_THRESHOLD = 0.78;
export const MAX_CANDIDATES_PER_FACE = 3;

/**
 * Computes normalized cosine similarity in [-1, 1], clamped to [0, 1].
 */
export function cosineSimilarity(vecA: FaceEmbeddingVector, vecB: FaceEmbeddingVector): number {
  if (!vecA.length || vecA.length !== vecB.length) return 0;

  let dot = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    normA += vecA[i] * vecA[i];
    normB += vecB[i] * vecB[i];
  }

  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  if (denom === 0) return 0;

  const raw = dot / denom;
  return Number(Math.max(0, Math.min(1, raw)).toFixed(4));
}

export function l2Normalize(vec: number[]): FaceEmbeddingVector {
  const norm = Math.sqrt(vec.reduce((sum, v) => sum + v * v, 0));
  if (norm === 0) return vec.map(() => 0);
  return vec.map((v) => Number((v / norm).toFixed(6)));
}

/**
 * Searches ONLY approved public reference image embeddings, applies metadata cross-checks,
 * and strictly abstains when similarity is below threshold or image quality is poor.
 */
export function matchFaceAgainstApprovedReferences(params: {
  face: DetectedFace;
  referenceImages: PoliticianReferenceImage[];
  embeddings: InternalReferenceEmbedding[];
  getProfile: (id: string) => PoliticianProfile | null;
  getSource: (id: string) => Source | null;
  contextHint?: IdentifyContextHint;
  threshold?: number;
}): FaceMatchResult {
  const threshold = params.threshold ?? DEFAULT_MATCH_THRESHOLD;

  if (params.face.quality === "low_quality") {
    return {
      faceId: params.face.faceId,
      quality: params.face.quality,
      boundingBox: params.face.boundingBox,
      status: "low_quality",
      matches: [],
      notice:
        "Image clarity or resolution around this face is insufficient for reliable visual comparison.",
    };
  }

  // Only approved reference images are eligible (SECURITY_MODEL.md §9)
  const approvedRefMap = new Map<string, PoliticianReferenceImage>();
  for (const ref of params.referenceImages) {
    if (ref.approved) {
      approvedRefMap.set(ref.id, ref);
    }
  }

  // Keep highest similarity per canonical politicianId
  const bestByPolitician = new Map<
    string,
    { similarity: number; refImage: PoliticianReferenceImage }
  >();

  for (const emb of params.embeddings) {
    const refImg = approvedRefMap.get(emb.referenceImageId);
    if (!refImg) continue;

    const sim = cosineSimilarity(params.face.embedding, emb.embedding);
    if (sim < threshold) continue;

    const existing = bestByPolitician.get(refImg.politicianId);
    if (!existing || sim > existing.similarity) {
      bestByPolitician.set(refImg.politicianId, { similarity: sim, refImage: refImg });
    }
  }

  const ranked = Array.from(bestByPolitician.entries())
    .sort((a, b) => b[1].similarity - a[1].similarity)
    .slice(0, MAX_CANDIDATES_PER_FACE);

  if (ranked.length === 0) {
    return {
      faceId: params.face.faceId,
      quality: params.face.quality,
      boundingBox: params.face.boundingBox,
      status: "no_confident_match",
      matches: [],
      notice: "No confident match found.",
    };
  }

  const matches: CandidateMatchOutput[] = [];
  for (const [polId, entry] of ranked) {
    const profile = params.getProfile(polId);
    if (!profile) continue;

    const src = params.getSource(entry.refImage.sourceId);

    // Metadata cross-check (PRD §6.6)
    const crossCheckNotes: string[] = [];
    if (params.contextHint?.state) {
      const hintState = params.contextHint.state.toLowerCase();
      if (profile.state.toLowerCase().includes(hintState)) {
        crossCheckNotes.push(`Matches state context (${profile.state})`);
      } else {
        crossCheckNotes.push(`Public record state is ${profile.state} (differs from hint)`);
      }
    }
    if (params.contextHint?.house) {
      const hintHouse = params.contextHint.house.toLowerCase();
      if (profile.house.toLowerCase().includes(hintHouse)) {
        crossCheckNotes.push(`Matches house context (${profile.house})`);
      }
    }
    if (crossCheckNotes.length === 0) {
      crossCheckNotes.push(`Public record: ${profile.currentOffice}, ${profile.state}`);
    }

    matches.push({
      politicianId: profile.id,
      slug: profile.slug,
      displayName: profile.displayName,
      party: profile.party,
      currentOffice: profile.currentOffice,
      state: profile.state,
      constituency: profile.constituency,
      similarity: entry.similarity,
      status: "possible_match",
      metadataCrossCheck: crossCheckNotes.join("; "),
      referenceSourceName: src?.name || "Approved Official Portrait Registry",
      referenceSourceUrl: src?.url || "",
    });
  }

  if (matches.length === 0) {
    return {
      faceId: params.face.faceId,
      quality: params.face.quality,
      boundingBox: params.face.boundingBox,
      status: "no_confident_match",
      matches: [],
      notice: "No confident match found.",
    };
  }

  return {
    faceId: params.face.faceId,
    quality: params.face.quality,
    boundingBox: params.face.boundingBox,
    status: "possible_match",
    matches,
    notice:
      "Possible match based on visual similarity. Face matching is probabilistic, not proof of identity.",
  };
}
