import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/identify/[jobId]
 * Processes or returns the identification job result.
 * Raw uploaded image bytes are purged immediately upon embedding extraction.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ jobId: string }> }
) {
  const requestId = extractRequestId(request);
  const { jobId } = await params;

  const jobResult = await civicRepo.getOrProcessIdentificationJob(jobId);
  if (!jobResult) {
    return errorResponse("NOT_FOUND", "Identification job not found or expired.", 404, undefined, {
      requestId,
    });
  }

  return successResponse(jobResult, { requestId });
}
