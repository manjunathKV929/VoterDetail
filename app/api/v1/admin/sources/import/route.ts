import { NextRequest } from "next/server";
import { z } from "zod";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";
import { runIngestionPipeline, PipelineValidationError } from "@/lib/pipeline/runner";

export const dynamic = "force-dynamic";

const SourceImportRequestSchema = z.object({
  adapterId: z.enum(["eci-affidavit", "digital-sansad", "state-legislature"]),
  sourceUrl: z.string().url("Valid HTTPS source URL is required."),
  sourceName: z.string().min(2).max(200).optional(),
  publisher: z.string().min(2).max(160).optional(),
  publishedAt: z.string().optional(),
  payload: z.unknown(),
});

/**
 * POST /api/v1/admin/sources/import
 * Executes an official source ingestion run (SSRF check -> Immutable snapshot -> Normalize -> Entity Resolve -> Validate -> Queue).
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
    const parsed = SourceImportRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid source import request payload.",
        400,
        parsed.error.issues,
        { requestId }
      );
    }

    const report = runIngestionPipeline({
      adapterId: parsed.data.adapterId,
      sourceUrl: parsed.data.sourceUrl,
      sourceName: parsed.data.sourceName,
      publisher: parsed.data.publisher,
      publishedAt: parsed.data.publishedAt,
      rawPayload: parsed.data.payload,
      actorId: auth.actorId,
    });

    return successResponse(
      report,
      {
        requestId,
        auditLogged: true,
      },
      201
    );
  } catch (error: unknown) {
    if (error instanceof PipelineValidationError) {
      return errorResponse(
        error.code,
        error.message,
        error.statusCode,
        error.details,
        { requestId }
      );
    }

    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred during source ingestion.",
      500,
      undefined,
      { requestId }
    );
  }
}
