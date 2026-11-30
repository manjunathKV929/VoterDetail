import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);

  try {
    const queue = civicRepo.getReviewQueue();

    return successResponse(queue, {
      requestId,
      pendingCount: queue.length,
    });
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to load verification review queue.", 500, undefined, { requestId });
  }
}
