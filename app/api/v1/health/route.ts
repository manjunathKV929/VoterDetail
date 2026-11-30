import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);

  try {
    const dbHealth = await db.checkHealth();

    return successResponse(
      {
        status: "healthy",
        service: "netalens-api",
        version: "0.1.0",
        environment: process.env.NODE_ENV || "development",
        database: {
          status: dbHealth.healthy ? "connected" : "degraded",
          provider: dbHealth.provider,
          latencyMs: dbHealth.latencyMs,
        },
        timestamp: new Date().toISOString(),
      },
      { requestId }
    );
  } catch (error: any) {
    // Controlled error response: never expose stack traces or raw errors
    return errorResponse(
      "SERVICE_UNAVAILABLE",
      "Health check failed to complete.",
      503,
      undefined,
      { requestId }
    );
  }
}
