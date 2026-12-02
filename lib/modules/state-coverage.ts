import { PoliticalTerm, Politician, State } from "../db/types";

export type OfficeRoleCategory =
  | "CHIEF_MINISTER"
  | "MINISTER"
  | "STATE_ASSEMBLY"
  | "UNION_PARLIAMENT"
  | "HEAD_OF_STATE"
  | "OTHER";

export interface StateLegislatureMetadata {
  code: string;
  name: string;
  type: "State" | "Union Territory";
  hasLegislature: boolean;
  assemblyName: string | null;
  councilName: string | null;
  bicameral: boolean;
  officialLegislaturePortal: string;
}

/**
 * Authoritative registry of India's 28 States and 8 Union Territories (MHA / NIC Legislative Bodies Portal).
 */
export const INDIA_STATES_AND_UTS: StateLegislatureMetadata[] = [
  { code: "AP", name: "Andhra Pradesh", type: "State", hasLegislature: true, assemblyName: "Andhra Pradesh Legislative Assembly", councilName: "Andhra Pradesh Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "AR", name: "Arunachal Pradesh", type: "State", hasLegislature: true, assemblyName: "Arunachal Pradesh Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "AS", name: "Assam", type: "State", hasLegislature: true, assemblyName: "Assam Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "BR", name: "Bihar", type: "State", hasLegislature: true, assemblyName: "Bihar Legislative Assembly", councilName: "Bihar Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "CG", name: "Chhattisgarh", type: "State", hasLegislature: true, assemblyName: "Chhattisgarh Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "GA", name: "Goa", type: "State", hasLegislature: true, assemblyName: "Goa Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "GJ", name: "Gujarat", type: "State", hasLegislature: true, assemblyName: "Gujarat Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "HR", name: "Haryana", type: "State", hasLegislature: true, assemblyName: "Haryana Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "HP", name: "Himachal Pradesh", type: "State", hasLegislature: true, assemblyName: "Himachal Pradesh Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "JH", name: "Jharkhand", type: "State", hasLegislature: true, assemblyName: "Jharkhand Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "KA", name: "Karnataka", type: "State", hasLegislature: true, assemblyName: "Karnataka Legislative Assembly", councilName: "Karnataka Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "KL", name: "Kerala", type: "State", hasLegislature: true, assemblyName: "Kerala Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "MP", name: "Madhya Pradesh", type: "State", hasLegislature: true, assemblyName: "Madhya Pradesh Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "MH", name: "Maharashtra", type: "State", hasLegislature: true, assemblyName: "Maharashtra Legislative Assembly", councilName: "Maharashtra Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "MN", name: "Manipur", type: "State", hasLegislature: true, assemblyName: "Manipur Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "ML", name: "Meghalaya", type: "State", hasLegislature: true, assemblyName: "Meghalaya Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "MZ", name: "Mizoram", type: "State", hasLegislature: true, assemblyName: "Mizoram Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "NL", name: "Nagaland", type: "State", hasLegislature: true, assemblyName: "Nagaland Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "OD", name: "Odisha", type: "State", hasLegislature: true, assemblyName: "Odisha Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "PB", name: "Punjab", type: "State", hasLegislature: true, assemblyName: "Punjab Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "RJ", name: "Rajasthan", type: "State", hasLegislature: true, assemblyName: "Rajasthan Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "SK", name: "Sikkim", type: "State", hasLegislature: true, assemblyName: "Sikkim Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "TN", name: "Tamil Nadu", type: "State", hasLegislature: true, assemblyName: "Tamil Nadu Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "TG", name: "Telangana", type: "State", hasLegislature: true, assemblyName: "Telangana Legislative Assembly", councilName: "Telangana Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "TR", name: "Tripura", type: "State", hasLegislature: true, assemblyName: "Tripura Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "UP", name: "Uttar Pradesh", type: "State", hasLegislature: true, assemblyName: "Uttar Pradesh Legislative Assembly", councilName: "Uttar Pradesh Legislative Council", bicameral: true, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "UK", name: "Uttarakhand", type: "State", hasLegislature: true, assemblyName: "Uttarakhand Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "WB", name: "West Bengal", type: "State", hasLegislature: true, assemblyName: "West Bengal Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  // 8 Union Territories
  { code: "AN", name: "Andaman and Nicobar Islands", type: "Union Territory", hasLegislature: false, assemblyName: null, councilName: null, bicameral: false, officialLegislaturePortal: "https://www.eci.gov.in" },
  { code: "CH", name: "Chandigarh", type: "Union Territory", hasLegislature: false, assemblyName: null, councilName: null, bicameral: false, officialLegislaturePortal: "https://www.eci.gov.in" },
  { code: "DN", name: "Dadra and Nagar Haveli and Daman and Diu", type: "Union Territory", hasLegislature: false, assemblyName: null, councilName: null, bicameral: false, officialLegislaturePortal: "https://www.eci.gov.in" },
  { code: "DL", name: "Delhi", type: "Union Territory", hasLegislature: true, assemblyName: "Delhi Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://delhiassembly.nic.in" },
  { code: "JK", name: "Jammu and Kashmir", type: "Union Territory", hasLegislature: true, assemblyName: "Jammu and Kashmir Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
  { code: "LA", name: "Ladakh", type: "Union Territory", hasLegislature: false, assemblyName: null, councilName: null, bicameral: false, officialLegislaturePortal: "https://www.eci.gov.in" },
  { code: "LD", name: "Lakshadweep", type: "Union Territory", hasLegislature: false, assemblyName: null, councilName: null, bicameral: false, officialLegislaturePortal: "https://www.eci.gov.in" },
  { code: "PY", name: "Puducherry", type: "Union Territory", hasLegislature: true, assemblyName: "Puducherry Legislative Assembly", councilName: null, bicameral: false, officialLegislaturePortal: "https://legislativebodiesinindia.nic.in" },
];

export function classifyOfficeRole(officeName?: string | null): OfficeRoleCategory {
  const name = (officeName || "").toLowerCase();
  if (name.includes("chief minister")) return "CHIEF_MINISTER";
  if (name.includes("president of india") || name.includes("governor")) return "HEAD_OF_STATE";
  if (name.includes("minister")) return "MINISTER";
  if (name.includes("legislative assembly") || name.includes("legislative council") || name.includes("mla") || name.includes("mlc")) {
    return "STATE_ASSEMBLY";
  }
  if (name.includes("parliament") || name.includes("lok sabha") || name.includes("rajya sabha") || name.includes("opposition")) {
    return "UNION_PARLIAMENT";
  }
  return "OTHER";
}

export function isHistoricalTerm(term: Pick<PoliticalTerm, "endDate">): boolean {
  return Boolean(term.endDate && term.endDate.trim().length > 0);
}

export interface StateCoverageOverview extends StateLegislatureMetadata {
  registeredStateId?: string;
  verifiedRepresentativesCount: number;
  chiefMinisterTermsCount: number;
  ministerTermsCount: number;
  historicalTermsCount: number;
  constituenciesCount: number;
}

export interface StateTermEntry {
  termId: string;
  politicianId: string;
  politicianSlug: string;
  politicianName: string;
  officeName: string;
  roleCategory: OfficeRoleCategory;
  partyName: string;
  constituencyName: string;
  house: string;
  startDate: string | null;
  endDate: string | null;
  isHistorical: boolean;
  sourceName: string;
  sourceUrl: string;
}
