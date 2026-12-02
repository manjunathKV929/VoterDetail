import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";
import { civicRepo } from "@/lib/db/repository";
import { metricsRegistry } from "@/lib/observability/metrics";

export const dynamic = "force-dynamic";

/**
 * GET /api/v1/admin/metrics
 * Protected observability and data-quality metrics endpoint (ROADMAP Phase 10).
 */
export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const auth = authorizeAdminRequest(request);

  if (!auth.authorized) {
    metricsRegistry.recordSecurityBlock();
    return errorResponse(
      auth.errorCode || "UNAUTHORIZED",
      auth.message || "Admin access required.",
      auth.statusCode || 401,
      undefined,
      { requestId }
    );
  }

  metricsRegistry.recordRequest("GET /api/v1/admin/metrics");

  return successResponse(
    {
      runtime: metricsRegistry.getSnapshot(),
      dataIntegrity: civicRepo.getProvenanceAndIntegrityStats(),
    },
    { requestId }
  );
}
