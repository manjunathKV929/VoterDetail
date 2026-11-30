import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const requestId = extractRequestId(request);
  const { id } = await params;

  if (!id) {
    return errorResponse("VALIDATION_ERROR", "Politician ID is required.", 400, undefined, { requestId });
  }

  try {
    const sources = civicRepo.getPoliticianSources(id);

    return successResponse(sources, {
      requestId,
      count: sources.length,
    });
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to retrieve politician sources.", 500, undefined, { requestId });
  }
}
