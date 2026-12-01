import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/sources/[id]
 * Returns metadata and provenance record for an official source (API_SPEC.md §6).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = extractRequestId(request);
  const { id } = await params;

  const source = civicRepo.getSourceById(id);
  if (!source) {
    return errorResponse("NOT_FOUND", "Source not found.", 404, undefined, { requestId });
  }

  return successResponse(source, { requestId });
}
