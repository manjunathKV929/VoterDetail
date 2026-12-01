import { createHash } from "crypto";
import { v4 as uuidv4 } from "uuid";
import { civicRepo, CivicDataRepository } from "../db/repository";
import { validateSourceUrl } from "../security/ssrf-guard";
import { getSourceAdapter } from "./adapters/registry";
import {
  AdapterId,
  NormalizedIngestRecord,
  PipelineIngestionReport,
  RawSourceSnapshot,
  ValidationIssue,
} from "./types";
import { validateNormalizedRecord } from "./validator";

export interface RunPipelineInput {
  adapterId: AdapterId;
  sourceUrl: string;
  sourceName?: string;
  publisher?: string;
  publishedAt?: string;
  rawPayload: unknown;
  actorId?: string;
  repository?: CivicDataRepository;
}

export class PipelineValidationError extends Error {
  public readonly code: string;
  public readonly statusCode: number;
  public readonly details?: unknown;

  constructor(code: string, message: string, statusCode = 400, details?: unknown) {
    super(message);
    this.name = "PipelineValidationError";
    this.code = code;
    this.statusCode = statusCode;
    this.details = details;
  }
}

/**
 * Executes the Official Data Pipeline end-to-end (SYSTEM_ARCHITECTURE.md §6):
 * VALIDATE URL (SSRF Guard) -> RAW CAPTURE (Immutable Snapshot + SHA-256) ->
 * PARSE (Source Adapter) -> NORMALIZE -> VALIDATE -> ENTITY MATCH ->
 * QUEUE REVIEW / PUBLISH -> AUDIT
 */
export function runIngestionPipeline(input: RunPipelineInput): PipelineIngestionReport {
  const repo = input.repository || civicRepo;
  const actorId = input.actorId || "00000000-0000-0000-0000-000000000001";
  const stagesCompleted: string[] = [];

  // 1. Validate Adapter
  const adapter = getSourceAdapter(input.adapterId);
  if (!adapter) {
    throw new PipelineValidationError("UNKNOWN_ADAPTER", `Source adapter '${input.adapterId}' is not registered.`, 400);
  }

  // 2. SSRF & Domain Allow-list Enforcement (THREAT_MODEL.md T6)
  const urlValidation = validateSourceUrl(input.sourceUrl);
  if (!urlValidation.valid) {
    throw new PipelineValidationError(
      "SSRF_OR_DISALLOWED_SOURCE",
      urlValidation.reason || "Source URL failed allow-list verification.",
      403,
      { hostname: urlValidation.hostname }
    );
  }
  stagesCompleted.push("SSRF_ALLOWLIST_CHECK");

  // 3. Raw Capture & Immutable Snapshot Hash
  const canonicalRawJson = JSON.stringify(input.rawPayload ?? {});
  const payloadHash = `sha256-${createHash("sha256").update(canonicalRawJson).digest("hex")}`;

  const source = repo.ensureSource({
    name: input.sourceName?.trim() || `${adapter.name} (${urlValidation.hostname})`,
    sourceType: adapter.sourceType,
    url: input.sourceUrl.trim(),
    publisher: input.publisher || adapter.name,
    publishedAt: input.publishedAt || null,
    checksum: payloadHash,
    actorId,
  });

  // Parse using adapter
  const parsedRecords = adapter.parse(input.rawPayload);
  stagesCompleted.push("PARSE_AND_NORMALIZE");

  const snapshotId = uuidv4();
  const snapshot: RawSourceSnapshot = {
    id: snapshotId,
    adapterId: adapter.id,
    sourceId: source.id,
    sourceUrl: source.url,
    sourceName: source.name,
    sourceType: source.sourceType,
    payloadHash,
    rawPayload: input.rawPayload,
    capturedAt: new Date().toISOString(),
    recordCount: parsedRecords.length,
  };

  const { auditEvent: snapshotAudit } = repo.saveImmutableSnapshot(snapshot, actorId);
  stagesCompleted.push("RAW_CAPTURE");

  // 4. Data Quality & Security Validation Gate
  const validRecords: NormalizedIngestRecord[] = [];
  const allIssues: ValidationIssue[] = [];
  let rejectedCount = 0;

  for (const record of parsedRecords) {
    const outcome = validateNormalizedRecord(record, input.sourceUrl);
    allIssues.push(...outcome.issues);
    if (outcome.valid) {
      validRecords.push(outcome.sanitizedRecord);
    } else {
      rejectedCount++;
    }
  }
  stagesCompleted.push("VALIDATE");

  // 5. Entity Resolution, Change Detection & Review Queue Persistence
  const batchResult = repo.applyNormalizedIngestBatch({
    records: validRecords,
    sourceId: source.id,
    snapshotId,
    actorId,
  });
  stagesCompleted.push("ENTITY_MATCH", "QUEUE_FOR_REVIEW", "AUDIT");

  return {
    snapshotId,
    adapterId: adapter.id,
    sourceId: source.id,
    payloadHash,
    stagesCompleted,
    summary: {
      recordsParsed: parsedRecords.length,
      recordsValid: validRecords.length,
      recordsRejected: rejectedCount,
      matchedExisting: batchResult.matchedExisting,
      possibleMatchesQueued: batchResult.possibleMatchesQueued,
      newEntitiesCreated: batchResult.newEntitiesCreated,
      claimsCreated: batchResult.claimsCreated,
      changeAlertsQueued: batchResult.changeAlertsQueued,
    },
    reviewQueueClaimIds: batchResult.reviewQueueClaimIds,
    auditEventIds: [snapshotAudit.id, ...batchResult.auditEventIds],
    issues: allIssues,
    status: "COMPLETED",
  };
}
