import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { validateUploadedImage, MAX_UPLOAD_BYTES } from "@/lib/security/upload-validation";
import { identifyRateLimiter } from "@/lib/security/rate-limiter";

export const dynamic = "force-dynamic";

/**
 * POST /api/v1/identify
 * Accepts multipart/form-data containing an image (`image` or `file` field) and optional `state`/`house` hints.
 * Enforces rate limits, MIME & magic-byte checks, size limits (5 MB), and ephemeral retention.
 */
export async function POST(request: NextRequest) {
  const requestId = extractRequestId(request);
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local-client";

  const rate = identifyRateLimiter.check(clientIp);
  if (!rate.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many photo identification requests. Please retry shortly.",
      429,
      { retryAfterSeconds: rate.retryAfterSeconds },
      { requestId }
    );
  }

  try {
    const contentLengthHeader = request.headers.get("content-length");
    if (contentLengthHeader && Number(contentLengthHeader) > MAX_UPLOAD_BYTES + 65_536) {
      return errorResponse(
        "PAYLOAD_TOO_LARGE",
        "Request payload exceeds maximum 5 MB limit.",
        413,
        undefined,
        { requestId }
      );
    }

    const formData = await request.formData();
    const uploaded = formData.get("image") || formData.get("file");

    if (!uploaded || !(uploaded instanceof File)) {
      return errorResponse(
        "VALIDATION_ERROR",
        "An image file field named 'image' is required.",
        400,
        undefined,
        { requestId }
      );
    }

    const arrayBuf = await uploaded.arrayBuffer();
    const bytes = new Uint8Array(arrayBuf);

    const validation = validateUploadedImage({
      bytes,
      declaredMime: uploaded.type,
      filename: uploaded.name,
    });

    if (!validation.valid) {
      return errorResponse(
        validation.errorCode || "VALIDATION_ERROR",
        validation.message || "Invalid uploaded image.",
        validation.statusCode || 400,
        undefined,
        { requestId }
      );
    }

    const stateHint = formData.get("state")?.toString().trim() || undefined;
    const houseHint = formData.get("house")?.toString().trim() || undefined;

    const job = civicRepo.createIdentificationJob({
      bytes,
      filename: validation.sanitizedFilename || "upload.jpg",
      contextHint: { state: stateHint, house: houseHint },
    });

    return successResponse(
      {
        jobId: job.jobId,
        status: job.status,
        expiresAt: job.expiresAt,
      },
      { requestId },
      202
    );
  } catch {
    return errorResponse(
      "VALIDATION_ERROR",
      "Multipart form data containing a valid image file is required.",
      400,
      undefined,
      { requestId }
    );
  }
}
