import { NormalizedIngestRecord, SourceAdapter } from "../types";
import { normalizePoliticianName } from "../../resolution/entity-resolution";
import { coerceInputRows, optStr, stripDisplayHonorifics } from "./helpers";

/**
 * Tier 1 Adapter: Election Commission of India (ECI) Candidate & Form 26 Affidavit Parser
 */
export const eciAffidavitAdapter: SourceAdapter = {
  id: "eci-affidavit",
  name: "Election Commission of India (Form 26 Affidavit & Results)",
  description: "Normalizes official ECI candidate declarations, election results, declared assets, and Item 5 legal disclosures.",
  sourceType: "OFFICIAL_ECI",
  allowedDomains: ["affidavit.eci.gov.in", "eci.gov.in", "results.eci.gov.in"],

  parse(rawInput: unknown): NormalizedIngestRecord[] {
    const rows = coerceInputRows(rawInput, ["records", "candidates"]);

    return rows.map((row, idx) => {
      const rawName = String(row.candidate_name || row.candidateName || row.name || "").trim();
      const cleanDisplay = stripDisplayHonorifics(rawName);
      const normName = normalizePoliticianName(rawName);
      const electionYear = Number(row.election_year || row.electionYear || 2024);
      const house = String(row.house || "Lok Sabha").trim();
      const constituencyName = row.constituency ? String(row.constituency).trim() : null;
      const partyName = row.party ? String(row.party).trim() : null;
      const partyAbbr = row.party_abbr || row.partyAbbreviation ? String(row.party_abbr || row.partyAbbreviation).trim() : null;
      const stateCode = row.state_code || row.stateCode ? String(row.state_code || row.stateCode).trim().toUpperCase() : null;
      const stateName = row.state_name || row.stateName || row.state ? String(row.state_name || row.stateName || row.state).trim() : null;

      const declaredAssets =
        row.declared_assets !== undefined
          ? Number(row.declared_assets)
          : row.declaredAssets !== undefined
          ? Number(row.declaredAssets)
          : null;
      const declaredLiabilities =
        row.declared_liabilities !== undefined
          ? Number(row.declared_liabilities)
          : row.declaredLiabilities !== undefined
          ? Number(row.declaredLiabilities)
          : null;
      const pendingCases =
        row.pending_cases !== undefined
          ? Number(row.pending_cases)
          : row.pendingCases !== undefined
          ? Number(row.pendingCases)
          : 0;
      const convictions =
        row.convictions !== undefined ? Number(row.convictions) : 0;

      const claims: NormalizedIngestRecord["claims"] = [];
      if (partyName) {
        claims.push({ fieldName: "party_affiliation", valueJson: { partyName, partyAbbr, electionYear } });
      }
      if (declaredAssets !== null && !Number.isNaN(declaredAssets)) {
        claims.push({
          fieldName: "declared_assets",
          valueJson: { amount: declaredAssets, currency: "INR", year: electionYear, type: "Affidavit Disclosure" },
        });
      }
      if (row.education) {
        claims.push({ fieldName: "education_disclosure", valueJson: String(row.education).trim() });
      }
      if (row.pending_cases !== undefined || row.pendingCases !== undefined) {
        claims.push({
          fieldName: "pending_cases_disclosed",
          valueJson: { pendingCases, convictions, electionYear, sourceForm: "Form 26" },
        });
      }

      return {
        externalRecordKey: String(row.eci_candidate_id || row.officialIdentifier || `eci-${electionYear}-${normName}-${idx}`),
        politician: {
          canonicalName: cleanDisplay || rawName,
          displayName: cleanDisplay || rawName,
          officialIdentifier: optStr(row.eci_candidate_id ?? row.officialIdentifier),
          gender: optStr(row.gender),
          dateOfBirth: optStr(row.date_of_birth ?? row.dateOfBirth),
          stateCode,
          stateName,
          constituencyName,
          house,
          partyName,
          partyAbbreviation: partyAbbr,
          currentOffice:
            optStr(row.current_office ?? row.office) ||
            (optStr(row.result)?.toUpperCase() === "WON" ? `Member of ${house}` : null),
          currentStatus:
            optStr(row.result)?.toUpperCase() === "WON" ? "In Office" : optStr(row.current_status),
        },
        electionResult: row.votes !== undefined || row.result
          ? {
              electionType: String(row.election_type || row.electionType || `General Election (${house})`),
              year: electionYear,
              house,
              votes: row.votes !== undefined ? Number(row.votes) : null,
              votePercentage:
                typeof row.vote_percentage === "number" || typeof row.vote_percentage === "string"
                  ? row.vote_percentage
                  : typeof row.votePercentage === "number" || typeof row.votePercentage === "string"
                  ? row.votePercentage
                  : null,
              rank: row.rank !== undefined ? Number(row.rank) : null,
              result: row.result ? String(row.result).toUpperCase() : null,
            }
          : undefined,
        affidavit: {
          electionYear,
          education: row.education ? String(row.education).trim() : null,
          occupation: row.occupation ? String(row.occupation).trim() : null,
          declaredAssets,
          declaredLiabilities,
          pendingCases,
          convictions,
          notes: row.legal_notes || row.notes ? String(row.legal_notes || row.notes).trim() : null,
        },
        claims,
      };
    });
  },
};
