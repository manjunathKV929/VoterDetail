import { NextRequest } from "next/server";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { civicRepo } from "@/lib/db/repository";
import { OfficeRoleCategory } from "@/lib/modules/state-coverage";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const requestId = extractRequestId(request);
  const searchParams = request.nextUrl.searchParams;

  try {
    const q = searchParams.get("q") || undefined;
    const state = searchParams.get("state") || undefined;
    const party = searchParams.get("party") || undefined;
    const house = searchParams.get("house") || undefined;
    const constituency = searchParams.get("constituency") || undefined;
    const office = searchParams.get("office") || undefined;
    const roleCategory = (searchParams.get("roleCategory") || undefined) as
      | OfficeRoleCategory
      | "HISTORICAL"
      | undefined;
    const limit = searchParams.get("limit") ? parseInt(searchParams.get("limit")!, 10) : 20;
    const cursor = searchParams.get("cursor") || undefined;

    const result = civicRepo.searchPoliticians({
      q,
      state,
      party,
      house,
      constituency,
      office,
      roleCategory,
      limit,
      cursor,
    });

    return successResponse(result.items, {
      requestId,
      nextCursor: result.nextCursor,
      total: result.total,
    });
  } catch (error: any) {
    return errorResponse(
      "INTERNAL_ERROR",
      "An unexpected error occurred while searching politicians.",
      500,
      undefined,
      { requestId }
    );
  }
}
