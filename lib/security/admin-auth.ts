import { NextRequest } from "next/server";

export type UserRole = "USER" | "VERIFIED_EDITOR" | "ADMIN" | "SUPER_ADMIN";

export interface AdminAuthResult {
  authorized: boolean;
  statusCode?: 401 | 403;
  errorCode?: "UNAUTHORIZED" | "FORBIDDEN";
  message?: string;
  actorId: string;
  role: UserRole;
}

const PRIVILEGED_ROLES = new Set<UserRole>(["VERIFIED_EDITOR", "ADMIN", "SUPER_ADMIN"]);
const DEFAULT_SYSTEM_ADMIN_UUID = "00000000-0000-0000-0000-000000000001";

/**
 * Server-side authorization guard for Admin API routes (SECURITY_MODEL.md §4).
 *
 * Behavior:
 * - Rejects requests claiming an unprivileged role (`x-netalens-role: USER`) with 403 FORBIDDEN.
 * - When `ADMIN_API_KEY` is configured in the environment (or `REQUIRE_ADMIN_AUTH=true`),
 *   requires matching `Authorization: Bearer <token>` or `x-admin-api-key` header (401 on missing/invalid).
 * - Preserves deterministic local/test operation when `ADMIN_API_KEY` is unset and no unprivileged role is declared.
 */
export function authorizeAdminRequest(request: NextRequest): AdminAuthResult {
  const declaredRoleHeader = request.headers.get("x-netalens-role")?.toUpperCase() as UserRole | undefined;
  const actorIdHeader = request.headers.get("x-netalens-actor-id");
  const actorId = actorIdHeader && actorIdHeader.trim() ? actorIdHeader.trim() : DEFAULT_SYSTEM_ADMIN_UUID;

  if (declaredRoleHeader && !PRIVILEGED_ROLES.has(declaredRoleHeader)) {
    return {
      authorized: false,
      statusCode: 403,
      errorCode: "FORBIDDEN",
      message: "Insufficient role permissions. Admin or Verified Editor role is required.",
      actorId,
      role: declaredRoleHeader,
    };
  }

  const configuredKey = process.env.ADMIN_API_KEY;
  const strictAuth = process.env.REQUIRE_ADMIN_AUTH === "true" || Boolean(configuredKey);

  if (strictAuth) {
    const authHeader = request.headers.get("authorization") || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";
    const apiKeyHeader = request.headers.get("x-admin-api-key")?.trim() || "";
    const suppliedToken = bearerToken || apiKeyHeader;

    if (!configuredKey || !suppliedToken || suppliedToken !== configuredKey) {
      return {
        authorized: false,
        statusCode: 401,
        errorCode: "UNAUTHORIZED",
        message: "Valid admin authentication credentials are required.",
        actorId,
        role: declaredRoleHeader || "USER",
      };
    }
  }

  return {
    authorized: true,
    actorId,
    role: declaredRoleHeader && PRIVILEGED_ROLES.has(declaredRoleHeader) ? declaredRoleHeader : "ADMIN",
  };
}
