import { describe, it, expect } from "vitest";
import { validateUploadedImage, detectImageMagicBytes } from "@/lib/security/upload-validation";
import { SlidingWindowRateLimiter } from "@/lib/security/rate-limiter";
import { CivicDataRepository } from "@/lib/db/repository";
import { evaluateFaceMatcher, EvaluationSample } from "@/lib/identify/evaluation";
import { CANONICAL_REFERENCE_VECTORS, computePerceptualByteEmbedding, perturbVector } from "@/lib/identify/provider";
import { SEED_FACE_EMBEDDINGS, SEED_REFERENCE_IMAGES } from "@/lib/db/seed-data";
import { matchFaceAgainstApprovedReferences } from "@/lib/identify/vector-index";

function makePngBytes(suffix = ""): Uint8Array {
  const header = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
  ]);
  if (!suffix) return header;
  const extra = new TextEncoder().encode(suffix);
  const out = new Uint8Array(header.length + extra.length);
  out.set(header, 0);
  out.set(extra, header.length);
  return out;
}

describe("Phase 7 Security: Image Upload & Rate Limiting", () => {
  it("detects valid JPEG, PNG, and WebP magic bytes and rejects mismatched/spoofed payloads", () => {
    const png = makePngBytes();
    expect(detectImageMagicBytes(png)).toBe("image/png");
    expect(
      validateUploadedImage({ bytes: png, declaredMime: "image/png", filename: "leader.png" }).valid
    ).toBe(true);

    // Mismatched MIME (PNG bytes claiming image/jpeg)
    const spoofedMime = validateUploadedImage({
      bytes: png,
      declaredMime: "image/jpeg",
      filename: "leader.jpg",
    });
    expect(spoofedMime.valid).toBe(false);
    expect(spoofedMime.errorCode).toBe("UNSUPPORTED_MEDIA_TYPE");

    // WebP magic bytes
    const webp = new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x24, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50, 0x56, 0x50, 0x38, 0x20]);
    expect(detectImageMagicBytes(webp)).toBe("image/webp");
  });

  it("rejects executable headers, SVG XSS scripts, path traversal, and oversized files", () => {
    // Path traversal
    const traversal = validateUploadedImage({
      bytes: makePngBytes(),
      declaredMime: "image/png",
      filename: "../../etc/passwd.png",
    });
    expect(traversal.valid).toBe(false);
    expect(traversal.statusCode).toBe(400);

    // SVG / XSS payload disguised as PNG
    const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    const svgRes = validateUploadedImage({ bytes: svg, declaredMime: "image/png", filename: "xss.png" });
    expect(svgRes.valid).toBe(false);
    expect(svgRes.errorCode).toBe("UNSUPPORTED_MEDIA_TYPE");

    // PE Executable ('MZ') disguised as JPEG
    const exe = new Uint8Array([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00, 0x00, 0x00, 0x04, 0x00, 0x00, 0x00, 0xff, 0xff, 0x00, 0x00]);
    const exeRes = validateUploadedImage({ bytes: exe, declaredMime: "image/jpeg", filename: "malware.jpg" });
    expect(exeRes.valid).toBe(false);

    // Oversized payload (> maxBytes) -> 413
    const big = validateUploadedImage({
      bytes: makePngBytes("x".repeat(128)),
      declaredMime: "image/png",
      filename: "huge.png",
      maxBytes: 64,
    });
    expect(big.valid).toBe(false);
    expect(big.statusCode).toBe(413);
    expect(big.errorCode).toBe("PAYLOAD_TOO_LARGE");
  });

  it("enforces sliding-window rate limiting", () => {
    const limiter = new SlidingWindowRateLimiter(2, 60_000);
    expect(limiter.check("client-1", 1000).allowed).toBe(true);
    expect(limiter.check("client-1", 2000).allowed).toBe(true);
    const blocked = limiter.check("client-1", 3000);
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBeGreaterThan(0);
  });
});

describe("Phase 7 Evaluation Suite: Precision, Abstention, and Approved-Only Corpus", () => {
  const repo = new CivicDataRepository();

  it("achieves 100% top-1 accuracy, 0% false positive rate on unknown faces, and 100% low-quality abstention", () => {
    const samples: EvaluationSample[] = [
      {
        id: "eval-modi-1",
        label: "Modi slight pose variance",
        expectedPoliticianSlug: "narendra-modi",
        quality: "clear",
        embedding: perturbVector(CANONICAL_REFERENCE_VECTORS["narendra-modi"], 0.08, 3),
      },
      {
        id: "eval-rahul-1",
        label: "Rahul slight lighting variance",
        expectedPoliticianSlug: "rahul-gandhi",
        quality: "clear",
        embedding: perturbVector(CANONICAL_REFERENCE_VECTORS["rahul-gandhi"], 0.08, 4),
      },
      {
        id: "eval-murmu-1",
        label: "Murmu official portrait variance",
        expectedPoliticianSlug: "droupadi-murmu",
        quality: "clear",
        embedding: perturbVector(CANONICAL_REFERENCE_VECTORS["droupadi-murmu"], 0.08, 5),
      },
      {
        id: "eval-unknown-1",
        label: "Random civilian photograph 1",
        expectedPoliticianSlug: null,
        quality: "clear",
        embedding: computePerceptualByteEmbedding(new Uint8Array([1, 2, 3, 4, 5, 6, 7]), "civ1"),
      },
      {
        id: "eval-unknown-2",
        label: "Random civilian photograph 2",
        expectedPoliticianSlug: null,
        quality: "clear",
        embedding: computePerceptualByteEmbedding(new Uint8Array([9, 8, 7, 6, 5, 4, 3]), "civ2"),
      },
      {
        id: "eval-blurry-1",
        label: "Motion blurred Modi lookalike",
        expectedPoliticianSlug: "narendra-modi",
        quality: "low_quality",
        embedding: CANONICAL_REFERENCE_VECTORS["narendra-modi"],
      },
    ];

    const report = evaluateFaceMatcher({
      samples,
      referenceImages: SEED_REFERENCE_IMAGES,
      embeddings: SEED_FACE_EMBEDDINGS,
      getProfile: (id) => repo.getProfile(id),
      getSource: (id) => repo.getSourceById(id),
    });

    expect(report.top1Accuracy).toBe(1);
    expect(report.falsePositiveRate).toBe(0);
    expect(report.falseNegativeRate).toBe(0);
    expect(report.lowQualityAbstentionRate).toBe(1);
  });

  it("never matches against unapproved reference images", () => {
    const unapprovedRef = {
      ...SEED_REFERENCE_IMAGES[0],
      id: "unapproved-ref-1",
      approved: false,
    };
    const emb = {
      ...SEED_FACE_EMBEDDINGS[0],
      id: "unapproved-emb-1",
      referenceImageId: "unapproved-ref-1",
    };

    const res = matchFaceAgainstApprovedReferences({
      face: {
        faceId: "face-1",
        boundingBox: { x: 0, y: 0, width: 1, height: 1 },
        quality: "clear",
        qualityScore: 0.99,
        embedding: CANONICAL_REFERENCE_VECTORS["narendra-modi"],
      },
      referenceImages: [unapprovedRef],
      embeddings: [emb],
      getProfile: (id) => repo.getProfile(id),
      getSource: (id) => repo.getSourceById(id),
    });

    expect(res.status).toBe("no_confident_match");
    expect(res.matches).toEqual([]);
  });
});
