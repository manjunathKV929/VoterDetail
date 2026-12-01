import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { VerificationStatus } from "@/lib/db/types";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const VerifyClaimBodySchema = z.object({
  status: z.enum(["VERIFIED", "PENDING_REVIEW", "DISPUTED", "REJECTED"]),
  notes: z.string().optional(),
  reviewerId: z.string().uuid().optional(),
});

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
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

  const { id: claimId } = await params;

  if (!claimId) {
    return errorResponse("VALIDATION_ERROR", "Claim ID is required.", 400, undefined, { requestId });
  }

  try {
    const body = await request.json();
    const parsed = VerifyClaimBodySchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Invalid claim verification payload.", 400, parsed.error.issues, { requestId });
    }

    const reviewerId = parsed.data.reviewerId || "00000000-0000-0000-0000-000000000001";
    const updated = civicRepo.verifyClaim(claimId, parsed.data.status as VerificationStatus, reviewerId, parsed.data.notes);

    if (!updated) {
      return errorResponse("NOT_FOUND", "Claim not found in registry.", 404, undefined, { requestId });
    }

    return successResponse(
      {
        claim: updated,
        action: "VERIFIED",
        auditLogged: true,
      },
      { requestId }
    );
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to update claim verification status.", 500, undefined, { requestId });
  }
}
