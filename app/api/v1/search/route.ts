import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/search?q=...
 * Unified cross-entity search returning politicians, parties, constituencies, offices, and sources.
 */
export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const searchParams = request.nextUrl.searchParams;

  try {
    const q = searchParams.get("q") || "";

    const searchResults = civicRepo.globalSearch(q);

    return successResponse(searchResults.categories, {
      requestId,
      query: searchResults.query,
      totalMatches: searchResults.totalMatches,
    });
  } catch (error: any) {
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred during search.",
      500,
      undefined,
      { requestId }
    );
  }
}
