import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/states
 * Lists all 28 Indian States and 8 Union Territories with Assembly/Council metadata and live coverage counts.
 */
export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const typeFilter = request.nextUrl.searchParams.get("type")?.toLowerCase();

  try {
    let states = civicRepo.getStateCoverageList();
    if (typeFilter === "state" || typeFilter === "union territory") {
      states = states.filter((s) => s.type.toLowerCase() === typeFilter);
    }

    return successResponse(states, {
      requestId,
      total: states.length,
      statesWithVerifiedRecords: states.filter((s) => s.verifiedRepresentativesCount > 0).length,
    });
  } catch {
    return errorResponse("INTERNAL_ERROR", "Failed to load state coverage registry.", 500, undefined, {
      requestId,
    });
  }
}
