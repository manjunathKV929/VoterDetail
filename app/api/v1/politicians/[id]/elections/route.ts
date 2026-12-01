import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/politicians/[id]/elections
 * Returns verified election results, constituency/party context, summary metrics, and official source links.
 */
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = extractRequestId(request);
  const { id } = await params;

  const data = civicRepo.getPoliticianElections(id);
  if (!data) {
    return errorResponse("NOT_FOUND", "Politician not found.", 404, undefined, { requestId });
  }

  return successResponse(data, {
    requestId,
    count: data.results.length,
  });
}
