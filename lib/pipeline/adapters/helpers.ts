/**
 * Shared parsing utilities for Tier 1 / Tier 2 source adapters.
 */

export type RawAdapterRow = Record<string, unknown>;

export function optStr(val: unknown): string | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  return s.length > 0 ? s : null;
}

export function coerceInputRows(rawInput: unknown, containerKeys: string[] = ["records"]): RawAdapterRow[] {
  if (Array.isArray(rawInput)) {
    return rawInput.filter((item): item is RawAdapterRow => Boolean(item) && typeof item === "object");
  }
  if (rawInput && typeof rawInput === "object") {
    const obj = rawInput as RawAdapterRow;
    for (const key of containerKeys) {
      const candidate = obj[key];
      if (Array.isArray(candidate)) {
        return candidate.filter((item): item is RawAdapterRow => Boolean(item) && typeof item === "object");
      }
    }
    return [obj];
  }
  return [];
}

export function stripDisplayHonorifics(rawName: string): string {
  return rawName
    .replace(/^(shri|shrimati|smt\.?|sh\.?|dr\.?|prof\.?|adv\.?|hon'?ble|thiru|kumari|km\.?)\s+/i, "")
    .replace(/\s+/g, " ")
    .trim();
}
