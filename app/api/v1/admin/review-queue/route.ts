import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const auth = authorizeAdminRequest(request);

  if (!auth.authorized) {
    return errorResponse(
      auth.errorCode || "UNAUTHORIZED",
      auth.message || "Admin access required.",
      auth.statusCode || 401,
      undefined,
      { requestId }
    );
  }

  try {
    const queue = civicRepo.getReviewQueue();
    const auditEvents = civicRepo.getAuditEvents().slice(0, 50);
    const snapshots = civicRepo.getRawSnapshots().map((s) => ({
      id: s.id,
      adapterId: s.adapterId,
      sourceName: s.sourceName,
      sourceUrl: s.sourceUrl,
      payloadHash: s.payloadHash,
      recordCount: s.recordCount,
      capturedAt: s.capturedAt,
    }));

    return successResponse(queue, {
      requestId,
      pendingCount: queue.length,
      auditEvents,
      snapshots,
    });
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to load verification review queue.", 500, undefined, { requestId });
  }
}
