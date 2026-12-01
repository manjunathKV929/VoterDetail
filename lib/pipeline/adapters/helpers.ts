/**
 * Shared parsing utilities for Tier 1 / Tier 2 source adapters.
 */

export function coerceInputRows(rawInput: unknown, containerKeys: string[] = ["records"]): Record<string, any>[] {
  if (Array.isArray(rawInput)) {
    return rawInput.filter((item): item is Record<string, any> => Boolean(item) && typeof item === "object");
  }
  if (rawInput && typeof rawInput === "object") {
    const obj = rawInput as Record<string, any>;
    for (const key of containerKeys) {
      if (Array.isArray(obj[key])) {
        return obj[key].filter((item: unknown): item is Record<string, any> => Boolean(item) && typeof item === "object");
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
