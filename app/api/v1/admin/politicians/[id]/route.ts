import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { authorizeAdminRequest } from "@/lib/security/admin-auth";
import { z } from "zod";

export const dynamic = "force-dynamic";

const UpdatePoliticianSchema = z.object({
  displayName: z.string().min(1).optional(),
  currentStatus: z.string().optional(),
  gender: z.string().optional(),
  dateOfBirth: z.string().optional(),
  editorId: z.string().uuid().optional(),
});

export async function PATCH(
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

  const { id } = await params;

  if (!id) {
    return errorResponse("VALIDATION_ERROR", "Politician ID is required.", 400, undefined, { requestId });
  }

  try {
    const body = await request.json();
    const parsed = UpdatePoliticianSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse("VALIDATION_ERROR", "Invalid update payload.", 400, parsed.error.issues, { requestId });
    }

    const editorId = parsed.data.editorId || "00000000-0000-0000-0000-000000000001";
    const updated = civicRepo.updatePolitician(id, parsed.data, editorId);

    if (!updated) {
      return errorResponse("NOT_FOUND", "Politician not found.", 404, undefined, { requestId });
    }

    return successResponse(
      {
        politician: updated,
        auditLogged: true,
      },
      { requestId }
    );
  } catch (error: any) {
    return errorResponse("INTERNAL_ERROR", "Failed to update politician record.", 500, undefined, { requestId });
  }
}
