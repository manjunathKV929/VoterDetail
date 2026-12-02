import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { db } from "@/lib/db";
import { civicRepo } from "@/lib/db/repository";
import { metricsRegistry } from "@/lib/observability/metrics";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  metricsRegistry.recordRequest("GET /api/v1/health");

  try {
    const dbHealth = await db.checkHealth();
    const integrity = civicRepo.getProvenanceAndIntegrityStats();

    return successResponse(
      {
        status: dbHealth.healthy ? "healthy" : "degraded",
        service: "netalens-api",
        version: "0.1.0",
        environment: process.env.NODE_ENV || "development",
        database: {
          status: dbHealth.healthy ? "connected" : "degraded",
          provider: dbHealth.provider,
          latencyMs: dbHealth.latencyMs,
        },
        readiness: {
          politiciansIndexed: integrity.politiciansCount,
          sourcesVerified: integrity.sourcesCount,
          provenanceCoveragePercent: integrity.provenanceCoveragePercent,
        },
        timestamp: new Date().toISOString(),
      },
      { requestId }
    );
  } catch {
    return errorResponse(
      "SERVICE_UNAVAILABLE",
      "Health check failed to complete.",
      503,
      undefined,
      { requestId }
    );
  }
}
