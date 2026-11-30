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
    return errorResponse("VALIDATION_ERROR", "Politician ID or slug is required.", 400, undefined, { requestId });
  }

  try {
    const profile = civicRepo.getProfile(id);

    if (!profile) {
      return errorResponse("NOT_FOUND", "Politician record not found in verified database.", 404, undefined, { requestId });
    }

    return successResponse(profile, { requestId });
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to retrieve politician profile.", 500, undefined, { requestId });
  }
}
