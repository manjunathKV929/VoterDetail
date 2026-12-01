import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/claims/[id]
 * Returns a single claim record with its provenance source metadata (API_SPEC.md §6).
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = extractRequestId(request);
  const { id } = await params;

  const claim = civicRepo.getClaimById(id);
  if (!claim) {
    return errorResponse("NOT_FOUND", "Claim not found.", 404, undefined, { requestId });
  }

  return successResponse(claim, { requestId });
}
