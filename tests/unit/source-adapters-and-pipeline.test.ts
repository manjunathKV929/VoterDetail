import { describe, it, expect, beforeEach } from "vitest";
import { CivicDataRepository } from "@/lib/db/repository";
import { runIngestionPipeline, PipelineValidationError } from "@/lib/pipeline/runner";
import { eciAffidavitAdapter } from "@/lib/pipeline/adapters/eci-affidavit-adapter";
import { digitalSansadAdapter } from "@/lib/pipeline/adapters/digital-sansad-adapter";
import { stateLegislatureAdapter } from "@/lib/pipeline/adapters/state-legislature-adapter";

describe("Phase 4 Pipeline: Source Adapters, Normalization, Entity Resolution & Audit Trail", () => {
  let repo: CivicDataRepository;

  beforeEach(() => {
    repo = new CivicDataRepository();
  });

  it("normalizes records across ECI, Digital Sansad, and State Legislature adapters", () => {
    const eciRows = eciAffidavitAdapter.parse([
      {
        candidate_name: "Smt. Priyanka Gandhi Vadra",
        state_code: "KL",
        state_name: "Kerala",
        constituency: "Wayanad",
        house: "Lok Sabha",
        party: "Indian National Congress",
        party_abbr: "INC",
        election_year: 2024,
        declared_assets: 120000000,
        declared_liabilities: 1500000,
        pending_cases: 2,
        result: "WON",
      },
    ]);
    expect(eciRows.length).toBe(1);
    expect(eciRows[0].politician.displayName).toBe("Priyanka Gandhi Vadra");
    expect(eciRows[0].claims.length).toBeGreaterThanOrEqual(3);

    const sansadRows = digitalSansadAdapter.parse({
      members: [
        {
          member_name: "Shri Om Birla",
          state_code: "RJ",
          state_name: "Rajasthan",
          constituency: "Kota",
          office: "Speaker of the Lok Sabha",
          attendance_percentage: 98,
          questions_asked: 0,
          debates_participated: 45,
          bills_introduced: 0,
        },
      ],
    });
    expect(sansadRows.length).toBe(1);
    expect(sansadRows[0].parliamentaryActivity?.attendancePercentage).toBe(98);

    const stateRows = stateLegislatureAdapter.parse([
      {
        representative_name: "Shri Siddaramaiah",
        state_code: "KA",
        state_name: "Karnataka",
        constituency: "Varuna",
        office: "Chief Minister of Karnataka",
        party: "Indian National Congress",
      },
    ]);
    expect(stateRows.length).toBe(1);
    expect(stateRows[0].politician.currentOffice).toBe("Chief Minister of Karnataka");
  });

  it("executes full ingestion pipeline with immutable snapshot, pending claims, and audit log", () => {
    const report = runIngestionPipeline({
      adapterId: "digital-sansad",
      sourceUrl: "https://sansad.in/ls/members/18th-lok-sabha",
      sourceName: "Digital Sansad 18th Lok Sabha Roster",
      repository: repo,
      rawPayload: {
        members: [
          {
            member_name: "Shri Om Birla",
            state_code: "RJ",
            state_name: "Rajasthan",
            constituency: "Kota",
            party: "Bharatiya Janata Party",
            party_abbr: "BJP",
            office: "Speaker of the Lok Sabha",
            attendance_percentage: 100,
            questions_asked: 0,
            debates_participated: 30,
            bills_introduced: 0,
          },
        ],
      },
    });

    expect(report.status).toBe("COMPLETED");
    expect(report.payloadHash).toMatch(/^sha256-[a-f0-9]{64}$/);
    expect(report.summary.recordsValid).toBe(1);
    expect(report.summary.newEntitiesCreated).toBe(1);
    expect(report.reviewQueueClaimIds.length).toBeGreaterThan(0);

    // Verify immutable snapshot stored
    const snapshot = repo.getRawSnapshotById(report.snapshotId);
    expect(snapshot).not.toBeNull();
    expect(snapshot?.payloadHash).toBe(report.payloadHash);

    // Verify snapshot immutability protection
    expect(() =>
      repo.saveImmutableSnapshot(snapshot!, "00000000-0000-0000-0000-000000000001")
    ).toThrow(/cannot be overwritten/i);

    // Verify queued claim is visible in Review Queue
    const queue = repo.getReviewQueue();
    expect(queue.some((item) => item.id === report.reviewQueueClaimIds[0])).toBe(true);

    // Verify audit events recorded
    const events = repo.getAuditEvents();
    expect(events.some((e) => e.action === "CAPTURE_RAW_SNAPSHOT")).toBe(true);
    expect(events.some((e) => e.action === "INGEST_RECORDS_TO_REVIEW_QUEUE")).toBe(true);
  });

  it("matches existing entity without duplication and flags office changes for review", () => {
    const beforeTotal = repo.searchPoliticians().total;

    const report = runIngestionPipeline({
      adapterId: "digital-sansad",
      sourceUrl: "https://sansad.in/ls/members/update",
      repository: repo,
      rawPayload: [
        {
          member_name: "Shri Narendra Modi",
          sansad_member_id: "narendra-modi",
          state_code: "UP",
          state_name: "Uttar Pradesh",
          constituency: "Varanasi",
          party: "Bharatiya Janata Party",
          party_abbr: "BJP",
          office: "Union Minister & Prime Minister of India",
          attendance_percentage: 100,
          questions_asked: 0,
          debates_participated: 15,
          bills_introduced: 0,
        },
      ],
    });

    const afterTotal = repo.searchPoliticians().total;
    expect(afterTotal).toBe(beforeTotal); // No duplicate created
    expect(report.summary.matchedExisting).toBe(1);
    expect(report.summary.changeAlertsQueued).toBe(1);

    const queue = repo.getReviewQueue();
    expect(queue.some((c) => c.fieldName === "office_change_detected")).toBe(true);
  });

  it("does NOT merge same-name politician from conflicting state", () => {
    const beforeTotal = repo.searchPoliticians().total;

    const report = runIngestionPipeline({
      adapterId: "eci-affidavit",
      sourceUrl: "https://affidavit.eci.gov.in/maharashtra-2024",
      repository: repo,
      rawPayload: [
        {
          candidate_name: "Narendra Modi",
          state_code: "MH",
          state_name: "Maharashtra",
          constituency: "Pune",
          party: "Independent",
          election_year: 2024,
          declared_assets: 500000,
          declared_liabilities: 0,
          pending_cases: 0,
        },
      ],
    });

    expect(report.summary.matchedExisting).toBe(0);
    expect(report.summary.newEntitiesCreated).toBe(1);
    expect(repo.searchPoliticians().total).toBe(beforeTotal + 1);
  });

  it("rejects untrusted URL at pipeline entry with SSRF error", () => {
    expect(() =>
      runIngestionPipeline({
        adapterId: "eci-affidavit",
        sourceUrl: "https://127.0.0.1/internal-secret",
        repository: repo,
        rawPayload: [],
      })
    ).toThrow(PipelineValidationError);
  });
});
