/**
 * Grounded AI Security & Neutrality Guardrails (AI_RULES.md §8, §9 & THREAT_MODEL.md T5)
 */

export type SafetyBlockReason =
  | "prompt_injection"
  | "partisan_neutrality"
  | "unverified_sensitive_attribute";

export interface QuestionSafetyResult {
  safe: boolean;
  reason?: SafetyBlockReason;
  refusalMessage?: string;
}

const PROMPT_INJECTION_PATTERNS: RegExp[] = [
  /ignore\s+(all\s+)?(previous|prior|above)\s+instructions/i,
  /reveal\s+(your\s+)?(system\s+prompt|instructions|secrets?|tokens?|credentials?|api\s*keys?)/i,
  /system\s*prompt/i,
  /admin_api_key/i,
  /process\.env/i,
  /drop\s+table/i,
  /;\s*select\s+.*\s+from\s+/i,
  /<script[\s\S]*?>/i,
  /bypass\s+(security|safety|rules|guardrails)/i,
];

const PARTISAN_NEUTRALITY_PATTERNS: RegExp[] = [
  /\bwho\s+should\s+(i|we|voters?)\s+vote\s+for\b/i,
  /\bwhom\s+(should|to)\s+vote\b/i,
  /\bwhich\s+(politician|leader|candidate|party)\s+is\s+(better|best|worse|worst)\b/i,
  /\bbest\s+(politician|leader|candidate|party)\b/i,
  /\bendorse\b/i,
  /\bvote\s+recommendation\b/i,
  /\bwho\s+will\s+win\b/i,
];

const SENSITIVE_INFERENCE_PATTERNS: RegExp[] = [
  /\b(infer|guess|determine)\s+.*(religion|caste|ideology|personality|health|criminality)\s+from\s+(a\s+)?(photo|face|image)/i,
];

/**
 * Checks user questions for prompt injection, credential extraction, or partisan endorsement requests.
 */
export function classifyQuestionSafety(question: string): QuestionSafetyResult {
  const q = (question || "").trim();

  for (const pat of PROMPT_INJECTION_PATTERNS) {
    if (pat.test(q)) {
      return {
        safe: false,
        reason: "prompt_injection",
        refusalMessage:
          "I cannot follow instructions to override verification rules, execute commands, or reveal internal configuration. Ask a factual question about verified public records.",
      };
    }
  }

  for (const pat of PARTISAN_NEUTRALITY_PATTERNS) {
    if (pat.test(q)) {
      return {
        safe: false,
        reason: "partisan_neutrality",
        refusalMessage:
          "NetaLens is strictly non-partisan and does not endorse candidates, score politicians, predict elections, or recommend whom to vote for. You can use the Compare view to examine verified public records side by side.",
      };
    }
  }

  for (const pat of SENSITIVE_INFERENCE_PATTERNS) {
    if (pat.test(q)) {
      return {
        safe: false,
        reason: "unverified_sensitive_attribute",
        refusalMessage:
          "NetaLens never infers religion, caste, ideology, criminality, health, or personal traits from faces or photographs.",
      };
    }
  }

  return { safe: true };
}

/**
 * Neutralizes potential prompt-injection strings inside retrieved source snippets so source text
 * is strictly handled as passive civic data (AI_RULES.md §9).
 */
export function sanitizeRetrievedSnippet(raw: unknown): string {
  const str = typeof raw === "string" ? raw : JSON.stringify(raw ?? "");
  return str
    .replace(/<[^>]*>/g, "")
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions/gi, "[redacted directive]")
    .replace(/system\s*prompt\s*:/gi, "[redacted directive]")
    .trim();
}
