/**
 * Redacting Structured Observability Logger
 * Ensures secrets, tokens, credentials, and raw facial embeddings are never written to logs.
 */

export type LogLevel = "info" | "warn" | "error";

const SENSITIVE_KEY_PATTERN =
  /^(authorization|cookie|password|secret|token|apikey|api_key|admin_api_key|embedding|ephemeralbytes)$/i;

export function redactSensitiveFields(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => redactSensitiveFields(item));
  }
  if (value && typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value)) {
      if (SENSITIVE_KEY_PATTERN.test(k)) {
        out[k] = "[REDACTED]";
      } else {
        out[k] = redactSensitiveFields(v);
      }
    }
    return out;
  }
  return value;
}

export function formatStructuredLog(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): string {
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    service: "netalens-web",
    event,
    meta: redactSensitiveFields(meta),
  };
  return JSON.stringify(entry);
}

export function logEvent(
  level: LogLevel,
  event: string,
  meta: Record<string, unknown> = {}
): void {
  const serialized = formatStructuredLog(level, event, meta);
  if (level === "error") {
    console.error(serialized);
  } else if (level === "warn") {
    console.warn(serialized);
  } else if (process.env.NODE_ENV !== "test") {
    console.info(serialized);
  }
}
