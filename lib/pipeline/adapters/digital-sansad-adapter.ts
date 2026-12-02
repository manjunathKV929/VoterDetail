import { NormalizedIngestRecord, SourceAdapter } from "../types";
import { normalizePoliticianName } from "../../resolution/entity-resolution";
import { coerceInputRows, optStr, stripDisplayHonorifics } from "./helpers";

/**
 * Tier 1 Adapter: Digital Sansad (Lok Sabha / Rajya Sabha Parliamentary Records)
 */
export const digitalSansadAdapter: SourceAdapter = {
  id: "digital-sansad",
  name: "Digital Sansad — Parliament of India",
  description: "Normalizes official parliamentary membership terms, house attendance, questions asked, debates, and bills.",
  sourceType: "OFFICIAL_PARLIAMENT",
  allowedDomains: ["sansad.in", "loksabha.nic.in", "rajyasabha.nic.in"],

  parse(rawInput: unknown): NormalizedIngestRecord[] {
    const rows = coerceInputRows(rawInput, ["members", "records"]);

    return rows.map((row, idx) => {
      const rawName = String(row.member_name || row.memberName || row.name || "").trim();
      const cleanName = stripDisplayHonorifics(rawName);
      const house = String(row.house || "Lok Sabha (18th)").trim();
      const termYear = Number(row.term_year || row.termYear || 2024);
      const officeName = String(row.office || `Member of Parliament (${house.includes("Rajya") ? "Rajya Sabha" : "Lok Sabha"})`);

      const claims: NormalizedIngestRecord["claims"] = [
        {
          fieldName: "parliamentary_membership",
          valueJson: {
            house,
            termYear,
            officeName,
            constituency: row.constituency || null,
          },
        },
      ];

      if (row.attendance_percentage !== undefined || row.attendancePercentage !== undefined) {
        claims.push({
          fieldName: "parliamentary_activity",
          valueJson: {
            house,
            termYear,
            attendancePercentage: Number(row.attendance_percentage ?? row.attendancePercentage ?? 0),
            questionsAsked: Number(row.questions_asked ?? row.questionsAsked ?? 0),
            debatesParticipated: Number(row.debates_participated ?? row.debatesParticipated ?? 0),
            billsIntroduced: Number(row.bills_introduced ?? row.billsIntroduced ?? 0),
          },
        });
      }

      return {
        externalRecordKey: String(
          row.sansad_member_id || row.officialIdentifier || `sansad-${termYear}-${normalizePoliticianName(rawName)}-${idx}`
        ),
        politician: {
          canonicalName: cleanName || rawName,
          displayName: cleanName || rawName,
          officialIdentifier: optStr(row.sansad_member_id ?? row.officialIdentifier),
          stateCode: optStr(row.state_code ?? row.stateCode)?.toUpperCase() || null,
          stateName: optStr(row.state_name ?? row.state),
          constituencyName: optStr(row.constituency),
          house,
          partyName: optStr(row.party),
          partyAbbreviation: optStr(row.party_abbr ?? row.partyAbbreviation),
          currentOffice: officeName,
          currentStatus: optStr(row.current_status) || "In Office",
        },
        term: {
          officeName,
          house,
          startDate: optStr(row.start_date ?? row.startDate),
          endDate: optStr(row.end_date ?? row.endDate),
        },
        parliamentaryActivity:
          row.attendance_percentage !== undefined || row.attendancePercentage !== undefined
            ? {
                house,
                termYear,
                attendancePercentage: Number(row.attendance_percentage ?? row.attendancePercentage ?? 0),
                questionsAsked: Number(row.questions_asked ?? row.questionsAsked ?? 0),
                debatesParticipated: Number(row.debates_participated ?? row.debatesParticipated ?? 0),
                billsIntroduced: Number(row.bills_introduced ?? row.billsIntroduced ?? 0),
              }
            : undefined,
        claims,
      };
    });
  },
};
