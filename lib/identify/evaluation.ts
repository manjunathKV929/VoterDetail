import { PoliticianProfile } from "../db/repository";
import { PoliticianReferenceImage, Source } from "../db/types";
import { FaceEmbeddingVector, InternalReferenceEmbedding } from "./types";
import {
  DEFAULT_MATCH_THRESHOLD,
  matchFaceAgainstApprovedReferences,
} from "./vector-index";

export interface EvaluationSample {
  id: string;
  label: string;
  expectedPoliticianSlug: string | null; // null => unknown/negative sample
  quality: "clear" | "low_quality";
  embedding: FaceEmbeddingVector;
}

export interface EvaluationReport {
  threshold: number;
  totalSamples: number;
  knownSamples: number;
  unknownSamples: number;
  top1Accuracy: number;
  falsePositiveRate: number;
  falseNegativeRate: number;
  lowQualityAbstentionRate: number;
}

/**
 * Controlled Evaluation Suite (TEST_PLAN.md §7):
 * Validates Top-1 accuracy, false-positive rate, false-negative rate, and abstention behavior
 * before publishing thresholds.
 */
export function evaluateFaceMatcher(params: {
  samples: EvaluationSample[];
  referenceImages: PoliticianReferenceImage[];
  embeddings: InternalReferenceEmbedding[];
  getProfile: (id: string) => PoliticianProfile | null;
  getSource: (id: string) => Source | null;
  threshold?: number;
}): EvaluationReport {
  const threshold = params.threshold ?? DEFAULT_MATCH_THRESHOLD;

  let knownTotal = 0;
  let knownCorrectTop1 = 0;
  let falseNegatives = 0;

  let unknownTotal = 0;
  let falsePositives = 0;

  let lowQualityTotal = 0;
  let lowQualityAbstained = 0;

  for (const sample of params.samples) {
    const res = matchFaceAgainstApprovedReferences({
      face: {
        faceId: sample.id,
        boundingBox: { x: 0.2, y: 0.2, width: 0.5, height: 0.5 },
        quality: sample.quality,
        qualityScore: sample.quality === "clear" ? 0.92 : 0.25,
        embedding: sample.embedding,
      },
      referenceImages: params.referenceImages,
      embeddings: params.embeddings,
      getProfile: params.getProfile,
      getSource: params.getSource,
      threshold,
    });

    if (sample.quality === "low_quality") {
      lowQualityTotal++;
      if (res.status === "low_quality" && res.matches.length === 0) {
        lowQualityAbstained++;
      }
      continue;
    }

    if (sample.expectedPoliticianSlug) {
      knownTotal++;
      if (res.status === "possible_match" && res.matches.length > 0) {
        if (res.matches[0].slug === sample.expectedPoliticianSlug) {
          knownCorrectTop1++;
        }
      } else {
        falseNegatives++;
      }
    } else {
      unknownTotal++;
      if (res.status === "possible_match" && res.matches.length > 0) {
        falsePositives++;
      }
    }
  }

  return {
    threshold,
    totalSamples: params.samples.length,
    knownSamples: knownTotal,
    unknownSamples: unknownTotal,
    top1Accuracy: knownTotal > 0 ? Number((knownCorrectTop1 / knownTotal).toFixed(4)) : 1,
    falsePositiveRate: unknownTotal > 0 ? Number((falsePositives / unknownTotal).toFixed(4)) : 0,
    falseNegativeRate: knownTotal > 0 ? Number((falseNegatives / knownTotal).toFixed(4)) : 0,
    lowQualityAbstentionRate:
      lowQualityTotal > 0 ? Number((lowQualityAbstained / lowQualityTotal).toFixed(4)) : 1,
  };
}
