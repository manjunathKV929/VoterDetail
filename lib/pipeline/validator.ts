import { NormalizedIngestRecord, ValidationIssue } from "./types";
import { validateSourceUrl } from "../security/ssrf-guard";

export interface RecordValidationOutcome {
  valid: boolean;
  sanitizedRecord: NormalizedIngestRecord;
  issues: ValidationIssue[];
}

// Prejudicial or non-neutral terms prohibited in civic disclosures (RULES.md & PRD.md)
const NON_NEUTRAL_TERMS: Array<{ pattern: RegExp; suggestion: string }> = [
  { pattern: /\bcriminal politician\b/i, suggestion: "Use 'pending cases disclosed in affidavit'" },
  { pattern: /\bcorrupt leader\b/i, suggestion: "Remove subjective characterization" },
  { pattern: /\bguaranteed winner\b/i, suggestion: "Remove subjective electoral prediction" },
  { pattern: /\bvote for\b/i, suggestion: "Remove partisan voting recommendation" },
  { pattern: /\bbest politician\b/i, suggestion: "Remove partisan ranking" },
];

// Prompt-injection / HTML script patterns in untrusted source strings (THREAT_MODEL.md T5)
const UNSAFE_TEXT_PATTERNS: RegExp[] = [
  /<script[\s\S]*?>/i,
  /javascript:/i,
  /ignore previous instructions/i,
  /system prompt:/i,
];

/**
 * Strips potentially dangerous HTML/control characters from untrusted ingested strings.
 */
export function sanitizeUntrustedText(input?: string | null): string | null | undefined {
  if (input === null || input === undefined) return input;
  let cleaned = input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim();
  cleaned = cleaned.replace(/<[^>]*>/g, "");
  return cleaned;
}

/**
 * Checks ingested normalized records against NetaLens Data Quality & Neutrality gates (TEST_PLAN.md §5):
 * - Required name and state provenance
 * - Valid election year bounds (1951 .. currentYear + 1)
 * - Non-negative declared assets & liabilities
 * - Non-negative pending cases & convictions
 * - Neutral language & prompt-injection guardrails
 */
export function validateNormalizedRecord(
  record: NormalizedIngestRecord,
  sourceUrl: string
): RecordValidationOutcome {
  const issues: ValidationIssue[] = [];
  const key = record.externalRecordKey || record.politician.canonicalName || "unknown-record";

  // 1. Source URL security check
  const urlCheck = validateSourceUrl(sourceUrl);
  if (!urlCheck.valid) {
    issues.push({
      recordKey: key,
      field: "sourceUrl",
      severity: "ERROR",
      message: urlCheck.reason || "Invalid source URL.",
    });
  }

  // 2. Politician identity checks
  const canonicalName = sanitizeUntrustedText(record.politician.canonicalName) || "";
  const displayName = sanitizeUntrustedText(record.politician.displayName) || canonicalName;

  if (!canonicalName || canonicalName.length < 2) {
    issues.push({
      recordKey: key,
      field: "politician.canonicalName",
      severity: "ERROR",
      message: "Politician canonicalName is required and must be at least 2 characters.",
    });
  }

  const currentYear = new Date().getFullYear();

  // 3. Election result data-quality rules
  if (record.electionResult) {
    const { year, votes, votePercentage } = record.electionResult;
    if (!Number.isInteger(year) || year < 1951 || year > currentYear + 1) {
      issues.push({
        recordKey: key,
        field: "electionResult.year",
        severity: "ERROR",
        message: `Election year ${year} is outside valid Indian electoral bounds (1951–${currentYear + 1}).`,
      });
    }
    if (votes !== undefined && votes !== null && votes < 0) {
      issues.push({
        recordKey: key,
        field: "electionResult.votes",
        severity: "ERROR",
        message: "Vote count cannot be negative.",
      });
    }
    if (votePercentage !== undefined && votePercentage !== null) {
      const pct = typeof votePercentage === "string" ? parseFloat(votePercentage) : votePercentage;
      if (isNaN(pct) || pct < 0 || pct > 100) {
        issues.push({
          recordKey: key,
          field: "electionResult.votePercentage",
          severity: "ERROR",
          message: `Invalid vote percentage '${votePercentage}'. Must be between 0 and 100.`,
        });
      }
    }
  }

  // 4. Affidavit & financial data-quality rules (TEST_PLAN.md §5)
  const sanitizedNotes = sanitizeUntrustedText(record.affidavit?.notes);
  if (record.affidavit) {
    const { electionYear, declaredAssets, declaredLiabilities, pendingCases, convictions } = record.affidavit;

    if (!Number.isInteger(electionYear) || electionYear < 1951 || electionYear > currentYear + 1) {
      issues.push({
        recordKey: key,
        field: "affidavit.electionYear",
        severity: "ERROR",
        message: `Affidavit year ${electionYear} is invalid.`,
      });
    }

    if (declaredAssets !== undefined && declaredAssets !== null && declaredAssets < 0) {
      issues.push({
        recordKey: key,
        field: "affidavit.declaredAssets",
        severity: "ERROR",
        message: "Declared assets cannot be negative.",
      });
    }

    if (declaredLiabilities !== undefined && declaredLiabilities !== null && declaredLiabilities < 0) {
      issues.push({
        recordKey: key,
        field: "affidavit.declaredLiabilities",
        severity: "ERROR",
        message: "Declared liabilities cannot be negative.",
      });
    }

    if (pendingCases !== undefined && pendingCases !== null && pendingCases < 0) {
      issues.push({
        recordKey: key,
        field: "affidavit.pendingCases",
        severity: "ERROR",
        message: "Pending cases count cannot be negative.",
      });
    }

    if (convictions !== undefined && convictions !== null && convictions < 0) {
      issues.push({
        recordKey: key,
        field: "affidavit.convictions",
        severity: "ERROR",
        message: "Convictions count cannot be negative.",
      });
    }

    if (sanitizedNotes) {
      for (const rule of NON_NEUTRAL_TERMS) {
        if (rule.pattern.test(sanitizedNotes)) {
          issues.push({
            recordKey: key,
            field: "affidavit.notes",
            severity: "ERROR",
            message: `Non-neutral or prejudicial phrasing detected. ${rule.suggestion}.`,
          });
        }
      }
    }
  }

  // 5. Parliamentary metrics validation
  if (record.parliamentaryActivity) {
    const { attendancePercentage, questionsAsked, debatesParticipated, billsIntroduced } =
      record.parliamentaryActivity;
    if (attendancePercentage < 0 || attendancePercentage > 100) {
      issues.push({
        recordKey: key,
        field: "parliamentaryActivity.attendancePercentage",
        severity: "ERROR",
        message: "Attendance percentage must be between 0 and 100.",
      });
    }
    if (questionsAsked < 0 || debatesParticipated < 0 || billsIntroduced < 0) {
      issues.push({
        recordKey: key,
        field: "parliamentaryActivity",
        severity: "ERROR",
        message: "Parliamentary activity counts cannot be negative.",
      });
    }
  }

  // 6. Prompt injection & malicious payload scan across string fields
  const textFieldsToScan = [
    canonicalName,
    displayName,
    record.politician.currentOffice,
    sanitizedNotes,
    record.affidavit?.education,
  ];

  for (const val of textFieldsToScan) {
    if (!val) continue;
    for (const unsafe of UNSAFE_TEXT_PATTERNS) {
      if (unsafe.test(val)) {
        issues.push({
          recordKey: key,
          field: "textSecurity",
          severity: "ERROR",
          message: "Potentially malicious or prompt-injection sequence detected in ingested text.",
        });
        break;
      }
    }
  }

  const sanitizedRecord: NormalizedIngestRecord = {
    ...record,
    politician: {
      ...record.politician,
      canonicalName,
      displayName,
      currentOffice: sanitizeUntrustedText(record.politician.currentOffice),
      currentStatus: sanitizeUntrustedText(record.politician.currentStatus),
      constituencyName: sanitizeUntrustedText(record.politician.constituencyName),
      partyName: sanitizeUntrustedText(record.politician.partyName),
    },
    affidavit: record.affidavit
      ? {
          ...record.affidavit,
          education: sanitizeUntrustedText(record.affidavit.education),
          occupation: sanitizeUntrustedText(record.affidavit.occupation),
          notes: sanitizedNotes,
        }
      : undefined,
  };

  const hasError = issues.some((i) => i.severity === "ERROR");

  return {
    valid: !hasError,
    sanitizedRecord,
    issues,
  };
}
