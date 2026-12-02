import { NormalizedIngestRecord, SourceAdapter } from "../types";
import { normalizePoliticianName } from "../../resolution/entity-resolution";
import { coerceInputRows, optStr, stripDisplayHonorifics } from "./helpers";

/**
 * Tier 1 Adapter: State Legislature / State Gazette Records
 */
export const stateLegislatureAdapter: SourceAdapter = {
  id: "state-legislature",
  name: "State Legislature & State Gazette Portal",
  description: "Normalizes Vidhan Sabha MLA rosters, State Cabinet portfolios, and official term records.",
  sourceType: "OFFICIAL_GOVERNMENT",
  allowedDomains: ["delhiassembly.nic.in", "data.gov.in", "pmindia.gov.in", "presidentofindia.gov.in"],

  parse(rawInput: unknown): NormalizedIngestRecord[] {
    const rows = coerceInputRows(rawInput, ["mlas", "records"]);

    return rows.map((row, idx) => {
      const rawName = String(row.representative_name || row.name || "").trim();
      const cleanName = stripDisplayHonorifics(rawName);
      const stateName = row.state_name || row.state ? String(row.state_name || row.state).trim() : null;
      const house = String(row.house || (stateName ? `${stateName} Legislative Assembly` : "State Legislative Assembly")).trim();
      const officeName = String(row.office || row.portfolio || "Member of Legislative Assembly").trim();

      const claims: NormalizedIngestRecord["claims"] = [
        {
          fieldName: "current_office",
          valueJson: officeName,
        },
      ];

      if (row.committee_membership) {
        claims.push({
          fieldName: "committee_membership",
          valueJson: String(row.committee_membership).trim(),
        });
      }

      return {
        externalRecordKey: String(
          row.state_member_id || row.officialIdentifier || `state-${normalizePoliticianName(rawName)}-${idx}`
        ),
        politician: {
          canonicalName: cleanName || rawName,
          displayName: cleanName || rawName,
          officialIdentifier: optStr(row.state_member_id ?? row.officialIdentifier),
          stateCode: optStr(row.state_code ?? row.stateCode)?.toUpperCase() || null,
          stateName,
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
        claims,
      };
    });
  },
};
