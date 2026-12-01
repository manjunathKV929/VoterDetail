/**
 * Indian Numbering & Civic Disclosure Formatting Utilities
 * Enforces "Not available in verified sources." for missing values.
 */

export const UNAVAILABLE_LABEL = "Not available in verified sources.";

/**
 * Formats an INR monetary amount into Indian Lakhs / Crores summary form.
 */
export function formatINRCompact(val?: number | string | null): string {
  if (val === undefined || val === null || val === "") return UNAVAILABLE_LABEL;
  const num = typeof val === "string" ? parseFloat(val) : Number(val);
  if (Number.isNaN(num)) return UNAVAILABLE_LABEL;

  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";

  if (abs >= 10_000_000) {
    return `${sign}₹${(abs / 10_000_000).toFixed(2)} Crore`;
  }
  if (abs >= 100_000) {
    return `${sign}₹${(abs / 100_000).toFixed(2)} Lakh`;
  }
  return `${sign}₹${abs.toLocaleString("en-IN")}`;
}

/**
 * Formats an exact INR figure using en-IN comma grouping (e.g. ₹3,02,06,000).
 */
export function formatINRExact(val?: number | string | null): string | null {
  if (val === undefined || val === null || val === "") return null;
  const num = typeof val === "string" ? parseFloat(val) : Number(val);
  if (Number.isNaN(num)) return null;

  const abs = Math.abs(num);
  const sign = num < 0 ? "-" : "";
  return `${sign}₹${Math.round(abs).toLocaleString("en-IN")}`;
}

/**
 * Formats vote count using Indian grouping (e.g. 6,12,970).
 */
export function formatIndianVotes(votes?: number | string | null): string {
  if (votes === undefined || votes === null || votes === "") return UNAVAILABLE_LABEL;
  const num = typeof votes === "string" ? parseInt(votes, 10) : Number(votes);
  if (Number.isNaN(num)) return UNAVAILABLE_LABEL;
  return num.toLocaleString("en-IN");
}

/**
 * Formats vote share percentage consistently (e.g. 54.24%).
 */
export function formatVotePercentage(pct?: number | string | null): string {
  if (pct === undefined || pct === null || pct === "") return UNAVAILABLE_LABEL;
  const num = typeof pct === "string" ? parseFloat(pct) : Number(pct);
  if (Number.isNaN(num)) return UNAVAILABLE_LABEL;
  return `${num.toFixed(2)}%`;
}
