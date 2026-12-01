import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/compare?left={idOrSlug}&right={idOrSlug}
 * Returns normalized side-by-side comparison categories with provenance.
 * Strictly neutral: never includes a "winner" or ranking field (API_SPEC.md §3).
 */
export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const searchParams = request.nextUrl.searchParams;
  const left = searchParams.get("left")?.trim();
  const right = searchParams.get("right")?.trim();

  if (!left || !right) {
    return errorResponse(
      "VALIDATION_ERROR",
      "Both 'left' and 'right' politician identifiers are required.",
      400,
      undefined,
      { requestId }
    );
  }

  const leftProfile = civicRepo.getProfile(left);
  const rightProfile = civicRepo.getProfile(right);

  if (!leftProfile || !rightProfile) {
    return errorResponse(
      "NOT_FOUND",
      "One or both requested politicians could not be found.",
      404,
      { leftFound: Boolean(leftProfile), rightFound: Boolean(rightProfile) },
      { requestId }
    );
  }

  if (leftProfile.id === rightProfile.id) {
    return errorResponse(
      "VALIDATION_ERROR",
      "Please select two different public representatives to compare.",
      400,
      undefined,
      { requestId }
    );
  }

  const comparison = civicRepo.comparePoliticians(leftProfile.id, rightProfile.id);

  return successResponse(comparison, {
    requestId,
    categoryCount: comparison?.categories.length ?? 0,
  });
}
