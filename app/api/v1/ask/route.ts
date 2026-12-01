import { NextRequest } from "next/server";
import { z } from "zod";
import { successResponse, errorResponse } from "@/lib/api/response";
import { extractRequestId } from "@/lib/api/request";
import { answerGroundedQuestion } from "@/lib/ai/grounded-qa";
import { askRateLimiter } from "@/lib/security/rate-limiter";

export const dynamic = "force-dynamic";

const AskRequestSchema = z.object({
  politicianId: z.string().min(1).max(120).optional(),
  question: z.string().trim().min(3, "Please enter a question (at least 3 characters).").max(500),
});

/**
 * POST /api/v1/ask
 * Retrieval-grounded civic Q&A endpoint (API_SPEC.md §8 & AI_RULES.md).
 * Answers only from indexed verified public records with source citations and explicit abstention.
 */
export async function POST(request: NextRequest) {
  const requestId = extractRequestId(request);
  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip") ||
    "local-client";

  const rate = askRateLimiter.check(clientIp);
  if (!rate.allowed) {
    return errorResponse(
      "RATE_LIMITED",
      "Too many Q&A requests. Please retry shortly.",
      429,
      { retryAfterSeconds: rate.retryAfterSeconds },
      { requestId }
    );
  }

  try {
    const body = await request.json();
    const parsed = AskRequestSchema.safeParse(body);

    if (!parsed.success) {
      return errorResponse(
        "VALIDATION_ERROR",
        "Invalid question payload.",
        400,
        parsed.error.issues,
        { requestId }
      );
    }

    const answerPayload = answerGroundedQuestion({
      politicianId: parsed.data.politicianId,
      question: parsed.data.question,
    });

    return successResponse(answerPayload, { requestId });
  } catch {
    return errorResponse(
      "VALIDATION_ERROR",
      "Valid JSON body with a 'question' string is required.",
      400,
      undefined,
      { requestId }
    );
  }
}
