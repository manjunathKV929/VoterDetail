import { NextResponse } from "next/server";
import { v4 as uuidv4 } from "uuid";

export interface ApiResponseMeta {
  requestId: string;
  timestamp?: string;
  [key: string]: unknown;
}

export interface ApiResponseSuccess<T> {
  data: T;
  meta: ApiResponseMeta;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
  code?: string;
}

export interface ApiResponseError {
  error: {
    code: string;
    message: string;
    details?: ApiErrorDetail[] | unknown;
  };
  meta: ApiResponseMeta;
}

/**
 * Creates a standardized success response conforming to NETWORK_PROTOCOL.md
 */
export function successResponse<T>(
  data: T,
  meta: Partial<ApiResponseMeta> = {},
  status = 200
): NextResponse<ApiResponseSuccess<T>> {
  const requestId = meta.requestId || uuidv4();
  const responsePayload: ApiResponseSuccess<T> = {
    data,
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };

  return NextResponse.json(responsePayload, {
    status,
    headers: {
      "X-Request-ID": requestId,
      "Content-Type": "application/json",
    },
  });
}

/**
 * Creates a standardized error response conforming to NETWORK_PROTOCOL.md
 * Never exposes raw SQL, internal paths, or stack traces.
 */
export function errorResponse(
  code: string,
  message: string,
  status = 400,
  details?: unknown,
  meta: Partial<ApiResponseMeta> = {}
): NextResponse<ApiResponseError> {
  const requestId = meta.requestId || uuidv4();
  const responsePayload: ApiResponseError = {
    error: {
      code,
      message,
      ...(details ? { details } : {}),
    },
    meta: {
      requestId,
      timestamp: new Date().toISOString(),
      ...meta,
    },
  };

  return NextResponse.json(responsePayload, {
    status,
    headers: {
      "X-Request-ID": requestId,
      "Content-Type": "application/json",
    },
  });
}
