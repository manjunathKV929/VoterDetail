import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/states/[code]
 * Returns State Assembly / Council structure, Chief Ministers, Ministers, MLAs, constituencies, and historical terms.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ code: string }> }
) {
  const requestId = extractRequestId(request);
  const { code } = await params;

  const detail = civicRepo.getStateDetail(code);
  if (!detail) {
    return errorResponse("NOT_FOUND", "State or Union Territory not found.", 404, undefined, {
      requestId,
    });
  }

  return successResponse(detail, {
    requestId,
    stateCode: detail.metadata.code,
    hasHistoricalTerms: detail.historicalTerms.length > 0,
  });
}
