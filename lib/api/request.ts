import { NextRequest } from "next/server";
import { v4 as uuidv4 } from "uuid";

export function extractRequestId(request: NextRequest): string {
  const headerId = request.headers.get("x-request-id");
  if (headerId && typeof headerId === "string" && headerId.trim().length > 0) {
    return headerId.trim();
  }
  return uuidv4();
}
