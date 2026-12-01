import { NextRequest } from "next/server";
import { z } from "zod";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";
import { validateSourceUrl } from "@/lib/security/ssrf-guard";

export const dynamic = "force-dynamic";

const AddReferenceImageSchema = z.object({
  politicianId: z.string().min(1),
  storageKey: z.string().min(3).max(255),
  sourceId: z.string().optional(),
  sourceUrl: z.string().url().optional(),
  sourceName: z.string().min(2).max(200).optional(),
  approved: z.boolean().default(false),
  embedding: z.array(z.number()).max(2048).optional(),
});

/**
 * POST /api/v1/admin/reference-images
 * Registers an official politician reference image with source provenance and audit event (API_SPEC.md §7).
 */
export async function POST(request: NextRequest) {
  const requestId = extractRequestId(request);
  const auth = authorizeAdminRequest(request);

  if (!auth.authorized) {
    return errorResponse(
      auth.errorCode || "UNAUTHORIZED",
      auth.message || "Admin access required.",
      auth.statusCode || 401,
      undefined,
      { requestId }
    );
  }

  try {
    const body = await request.json();
    const parsed = AddReferenceImageSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid reference image payload.",
        400,
        parsed.error.issues,
        { requestId }
      );
    }

    if (parsed.data.storageKey.includes("..")) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Path traversal sequences are not permitted in storageKey.",
        400,
        undefined,
        { requestId }
      );
    }

    if (parsed.data.sourceUrl) {
      const urlCheck = validateSourceUrl(parsed.data.sourceUrl);
      if (!urlCheck.valid) {
        return errorResponse(
          "SSRF_OR_DISALLOWED_SOURCE",
          urlCheck.reason || "Source URL failed allow-list verification.",
          403,
          undefined,
          { requestId }
        );
      }
    } else if (!parsed.data.sourceId) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Either sourceId or allow-listed HTTPS sourceUrl is required.",
        400,
        undefined,
        { requestId }
      );
    }

    const created = civicRepo.addReferenceImage({
      politicianIdOrSlug: parsed.data.politicianId,
      storageKey: parsed.data.storageKey,
      sourceId: parsed.data.sourceId,
      sourceUrl: parsed.data.sourceUrl,
      sourceName: parsed.data.sourceName,
      approved: parsed.data.approved,
      embedding: parsed.data.embedding,
      actorId: auth.actorId,
    });

    if (!created) {
      return errorResponse(
        "NOT_FOUND",
        "Referenced politician or provenance source was not found.",
        404,
        undefined,
        { requestId }
      );
    }

    return successResponse(
      {
        referenceImage: created.referenceImage,
        embedded: created.embedded,
        auditLogged: true,
      },
      { requestId },
      201
    );
  } catch {
    return errorResponse("INTERNAL_ERROR", "Failed to register reference image.", 500, undefined, {
      requestId,
    });
  }
}
