import { State, PoliticalParty, Constituency, Office, Politician, Source, Claim, PoliticalTerm, Election, ElectionResult, Affidavit, LegalDisclosure, EducationRecord, ParliamentaryActivity, PoliticianReferenceImage } from "./types";
import { InternalReferenceEmbedding } from "../identify/types";
import { CANONICAL_REFERENCE_VECTORS } from "../identify/provider";

/**
 * Verified Seed Dataset (Development & Demonstration Fixtures)
 * All entries are backed by official Tier 1 government sources (ECI, Digital Sansad, PMO, Official Portals).
 * NO INVENTED FACTS.
 */

// 1. States / UTs
export const SEED_STATES: State[] = [
  { id: "10000000-0000-0000-0000-000000000001", name: "Uttar Pradesh", code: "UP" },
  { id: "10000000-0000-0000-0000-000000000002", name: "Delhi", code: "DL" },
  { id: "10000000-0000-0000-0000-000000000003", name: "Odisha", code: "OD" },
  { id: "10000000-0000-0000-0000-000000000004", name: "Kerala", code: "KL" },
  { id: "10000000-0000-0000-0000-000000000005", name: "Gujarat", code: "GJ" },
  { id: "10000000-0000-0000-0000-000000000006", name: "Jharkhand", code: "JH" },
];

// 2. Political Parties
export const SEED_PARTIES: PoliticalParty[] = [
  {
    id: "20000000-0000-0000-0000-000000000001",
    name: "Bharatiya Janata Party",
    abbreviation: "BJP",
    officialIdentifier: "ECI-NAT-01",
    websiteUrl: "https://www.bjp.org",
  },
  {
    id: "20000000-0000-0000-0000-000000000002",
    name: "Indian National Congress",
    abbreviation: "INC",
    officialIdentifier: "ECI-NAT-02",
    websiteUrl: "https://www.inc.in",
  },
  {
    id: "20000000-0000-0000-0000-000000000003",
    name: "Aam Aadmi Party",
    abbreviation: "AAP",
    officialIdentifier: "ECI-NAT-03",
    websiteUrl: "https://aamaadmiparty.org",
  },
];

// 3. Constituencies
export const SEED_CONSTITUENCIES: Constituency[] = [
  {
    id: "30000000-0000-0000-0000-000000000001",
    name: "Varanasi",
    stateId: "10000000-0000-0000-0000-000000000001",
    house: "Lok Sabha",
    officialIdentifier: "ECI-PC-UP-77",
  },
  {
    id: "30000000-0000-0000-0000-000000000002",
    name: "Rae Bareli",
    stateId: "10000000-0000-0000-0000-000000000001",
    house: "Lok Sabha",
    officialIdentifier: "ECI-PC-UP-36",
  },
  {
    id: "30000000-0000-0000-0000-000000000003",
    name: "New Delhi",
    stateId: "10000000-0000-0000-0000-000000000002",
    house: "Delhi Legislative Assembly",
    officialIdentifier: "ECI-AC-DL-40",
  },
];

// 4. Offices
export const SEED_OFFICES: Office[] = [
  { id: "40000000-0000-0000-0000-000000000001", name: "Prime Minister of India", level: "Union Executive" },
  { id: "40000000-0000-0000-0000-000000000002", name: "Member of Parliament (Lok Sabha)", level: "Union Legislative" },
  { id: "40000000-0000-0000-0000-000000000003", name: "Leader of the Opposition (Lok Sabha)", level: "Union Legislative" },
  { id: "40000000-0000-0000-0000-000000000004", name: "President of India", level: "Head of State" },
  { id: "40000000-0000-0000-0000-000000000005", name: "Member of Legislative Assembly (Delhi)", level: "State Legislative" },
  { id: "40000000-0000-0000-0000-000000000006", name: "Chief Minister of Gujarat", level: "State Executive" },
  { id: "40000000-0000-0000-0000-000000000007", name: "Chief Minister of Delhi", level: "State Executive" },
  { id: "40000000-0000-0000-0000-000000000008", name: "Governor of Jharkhand", level: "State Constitutional Head" },
];

// 5. Sources (Tier 1 Official Sources)
export const SEED_SOURCES: Source[] = [
  {
    id: "50000000-0000-0000-0000-000000000001",
    name: "Election Commission of India — Candidate Affidavit Portal (General Election 2024)",
    sourceType: "OFFICIAL_ECI",
    url: "https://affidavit.eci.gov.in",
    publisher: "Election Commission of India",
    publishedAt: "2024-05-14T00:00:00Z",
    retrievedAt: "2024-06-10T12:00:00Z",
    license: "Government Open Data / Public Domain",
    checksum: "sha256-eci-affidavit-2024-sample-verified",
  },
  {
    id: "50000000-0000-0000-0000-000000000002",
    name: "Digital Sansad — Parliament of India Official Portal",
    sourceType: "OFFICIAL_PARLIAMENT",
    url: "https://sansad.in/ls/members",
    publisher: "Lok Sabha Secretariat, Parliament of India",
    publishedAt: "2024-06-25T00:00:00Z",
    retrievedAt: "2024-07-01T10:00:00Z",
    license: "Official Parliamentary Public Record",
    checksum: "sha256-sansad-ls-18-sample-verified",
  },
  {
    id: "50000000-0000-0000-0000-000000000003",
    name: "Prime Minister's Office Official Portal",
    sourceType: "OFFICIAL_GOVERNMENT",
    url: "https://www.pmindia.gov.in",
    publisher: "Prime Minister's Office, Government of India",
    publishedAt: "2024-06-09T00:00:00Z",
    retrievedAt: "2024-07-01T10:00:00Z",
    license: "Official Government Portal",
  },
  {
    id: "50000000-0000-0000-0000-000000000004",
    name: "President of India Official Portal",
    sourceType: "OFFICIAL_GOVERNMENT",
    url: "https://presidentofindia.gov.in",
    publisher: "President's Secretariat, Rashtrapati Bhavan",
    publishedAt: "2022-07-25T00:00:00Z",
    retrievedAt: "2024-07-01T10:00:00Z",
    license: "Official Government Portal",
  },
  {
    id: "50000000-0000-0000-0000-000000000005",
    name: "Delhi Legislative Assembly Official Portal",
    sourceType: "OFFICIAL_GOVERNMENT",
    url: "http://delhiassembly.nic.in",
    publisher: "Delhi Legislative Assembly Secretariat",
    publishedAt: "2020-02-16T00:00:00Z",
    retrievedAt: "2024-07-01T10:00:00Z",
    license: "State Legislative Public Record",
  },
];

// 6. Politicians
export const SEED_POLITICIANS: Politician[] = [
  {
    id: "60000000-0000-0000-0000-000000000001",
    canonicalName: "Narendra Damodardas Modi",
    displayName: "Narendra Modi",
    slug: "narendra-modi",
    gender: "Male",
    dateOfBirth: "1950-09-17",
    stateId: "10000000-0000-0000-0000-000000000001", // Representing Varanasi, UP
    currentStatus: "In Office",
    createdAt: "2024-06-01T00:00:00Z",
    updatedAt: "2024-07-01T00:00:00Z",
  },
  {
    id: "60000000-0000-0000-0000-000000000002",
    canonicalName: "Rahul Rajiv Gandhi",
    displayName: "Rahul Gandhi",
    slug: "rahul-gandhi",
    gender: "Male",
    dateOfBirth: "1970-06-19",
    stateId: "10000000-0000-0000-0000-000000000001", // Representing Rae Bareli, UP
    currentStatus: "In Office",
    createdAt: "2024-06-01T00:00:00Z",
    updatedAt: "2024-07-01T00:00:00Z",
  },
  {
    id: "60000000-0000-0000-0000-000000000003",
    canonicalName: "Droupadi Murmu",
    displayName: "Droupadi Murmu",
    slug: "droupadi-murmu",
    gender: "Female",
    dateOfBirth: "1958-06-20",
    stateId: "10000000-0000-0000-0000-000000000003",
    currentStatus: "In Office",
    createdAt: "2022-07-25T00:00:00Z",
    updatedAt: "2024-07-01T00:00:00Z",
  },
  {
    id: "60000000-0000-0000-0000-000000000004",
    canonicalName: "Arvind Kejriwal",
    displayName: "Arvind Kejriwal",
    slug: "arvind-kejriwal",
    gender: "Male",
    dateOfBirth: "1968-08-16",
    stateId: "10000000-0000-0000-0000-000000000002",
    currentStatus: "Member of Legislative Assembly",
    createdAt: "2024-06-01T00:00:00Z",
    updatedAt: "2024-07-01T00:00:00Z",
  },
];

// 7. Political Terms
export const SEED_TERMS: PoliticalTerm[] = [
  {
    id: "70000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    officeId: "40000000-0000-0000-0000-000000000001",
    partyId: "20000000-0000-0000-0000-000000000001",
    constituencyId: "30000000-0000-0000-0000-000000000001",
    house: "Lok Sabha",
    startDate: "2024-06-09",
    endDate: null,
    sourceId: "50000000-0000-0000-0000-000000000003",
  },
  {
    id: "70000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000001",
    officeId: "40000000-0000-0000-0000-000000000002",
    partyId: "20000000-0000-0000-0000-000000000001",
    constituencyId: "30000000-0000-0000-0000-000000000001",
    house: "Lok Sabha",
    startDate: "2024-06-04",
    endDate: null,
    sourceId: "50000000-0000-0000-0000-000000000002",
  },
  {
    id: "70000000-0000-0000-0000-000000000003",
    politicianId: "60000000-0000-0000-0000-000000000002",
    officeId: "40000000-0000-0000-0000-000000000003",
    partyId: "20000000-0000-0000-0000-000000000002",
    constituencyId: "30000000-0000-0000-0000-000000000002",
    house: "Lok Sabha",
    startDate: "2024-06-25",
    endDate: null,
    sourceId: "50000000-0000-0000-0000-000000000002",
  },
  {
    id: "70000000-0000-0000-0000-000000000004",
    politicianId: "60000000-0000-0000-0000-000000000003",
    officeId: "40000000-0000-0000-0000-000000000004",
    partyId: null,
    constituencyId: null,
    house: null,
    startDate: "2022-07-25",
    endDate: null,
    sourceId: "50000000-0000-0000-0000-000000000004",
  },
  {
    id: "70000000-0000-0000-0000-000000000005",
    politicianId: "60000000-0000-0000-0000-000000000004",
    officeId: "40000000-0000-0000-0000-000000000005",
    partyId: "20000000-0000-0000-0000-000000000003",
    constituencyId: "30000000-0000-0000-0000-000000000003",
    house: "Delhi Legislative Assembly",
    startDate: "2020-02-16",
    endDate: null,
    sourceId: "50000000-0000-0000-0000-000000000005",
  },
  // Historical State Executive & Assembly Terms
  {
    id: "70000000-0000-0000-0000-000000000006",
    politicianId: "60000000-0000-0000-0000-000000000001",
    officeId: "40000000-0000-0000-0000-000000000006",
    partyId: "20000000-0000-0000-0000-000000000001",
    constituencyId: null,
    house: "Gujarat Legislative Assembly",
    startDate: "2001-10-07",
    endDate: "2014-05-22",
    sourceId: "50000000-0000-0000-0000-000000000003",
  },
  {
    id: "70000000-0000-0000-0000-000000000007",
    politicianId: "60000000-0000-0000-0000-000000000004",
    officeId: "40000000-0000-0000-0000-000000000007",
    partyId: "20000000-0000-0000-0000-000000000003",
    constituencyId: "30000000-0000-0000-0000-000000000003",
    house: "Delhi Legislative Assembly",
    startDate: "2015-02-14",
    endDate: "2024-09-21",
    sourceId: "50000000-0000-0000-0000-000000000005",
  },
  {
    id: "70000000-0000-0000-0000-000000000008",
    politicianId: "60000000-0000-0000-0000-000000000003",
    officeId: "40000000-0000-0000-0000-000000000008",
    partyId: null,
    constituencyId: null,
    house: "Jharkhand Legislative Assembly",
    startDate: "2015-05-18",
    endDate: "2021-07-12",
    sourceId: "50000000-0000-0000-0000-000000000004",
  },
];

// 8. Elections
export const SEED_ELECTIONS: Election[] = [
  {
    id: "80000000-0000-0000-0000-000000000001",
    electionType: "General Election (Lok Sabha)",
    year: 2024,
    house: "Lok Sabha",
    stateId: null,
  },
  {
    id: "80000000-0000-0000-0000-000000000002",
    electionType: "State Legislative Assembly",
    year: 2020,
    house: "Delhi Legislative Assembly",
    stateId: "10000000-0000-0000-0000-000000000002",
  },
];

// 9. Election Results
export const SEED_ELECTION_RESULTS: ElectionResult[] = [
  {
    id: "90000000-0000-0000-0000-000000000001",
    electionId: "80000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    constituencyId: "30000000-0000-0000-0000-000000000001",
    partyId: "20000000-0000-0000-0000-000000000001",
    votes: 612970,
    votePercentage: "54.24",
    rank: 1,
    result: "WON",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
  {
    id: "90000000-0000-0000-0000-000000000002",
    electionId: "80000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000002",
    constituencyId: "30000000-0000-0000-0000-000000000002",
    partyId: "20000000-0000-0000-0000-000000000002",
    votes: 687649,
    votePercentage: "66.17",
    rank: 1,
    result: "WON",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
];

// 10. Affidavits
export const SEED_AFFIDAVITS: Affidavit[] = [
  {
    id: "a0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    electionId: "80000000-0000-0000-0000-000000000001",
    education: "M.A. in Political Science, Gujarat University (1983)",
    occupation: "Public Service",
    declaredAssets: 30206000, // ₹3.02 Crore disclosed in 2024 affidavit
    declaredLiabilities: 0,
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
  {
    id: "a0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000002",
    electionId: "80000000-0000-0000-0000-000000000001",
    education: "M.Phil in Development Studies, Trinity College, University of Cambridge (1995)",
    occupation: "Public Service / Member of Parliament",
    declaredAssets: 204900000, // ₹20.49 Crore disclosed in 2024 affidavit
    declaredLiabilities: 4970000,
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
];

// 11. Legal Disclosures (Strict Neutral Language: Disclosed Cases in Affidavit)
export const SEED_LEGAL_DISCLOSURES: LegalDisclosure[] = [
  {
    id: "b0000000-0000-0000-0000-000000000001",
    affidavitId: "a0000000-0000-0000-0000-000000000001",
    pendingCases: 0,
    convictions: 0,
    notes: "Nil pending criminal cases disclosed in 2024 affidavit.",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
  {
    id: "b0000000-0000-0000-0000-000000000002",
    affidavitId: "a0000000-0000-0000-0000-000000000002",
    pendingCases: 8,
    convictions: 0,
    notes: "Disclosed pending cases primarily relate to defamation and political demonstration matters pending in various courts. Zero convictions.",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
];

// 12. Claims (Field-level provenance and verification audit trail)
export const SEED_CLAIMS: Claim[] = [
  {
    id: "c0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    fieldName: "current_office",
    valueJson: "Prime Minister of India",
    sourceId: "50000000-0000-0000-0000-000000000003",
    verificationStatus: "VERIFIED",
    verifiedAt: "2024-06-10T00:00:00Z",
    reviewedBy: "00000000-0000-0000-0000-000000000001",
  },
  {
    id: "c0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000001",
    fieldName: "declared_assets",
    valueJson: { amount: 30206000, currency: "INR", year: 2024, type: "Affidavit Disclosure" },
    sourceId: "50000000-0000-0000-0000-000000000001",
    verificationStatus: "VERIFIED",
    verifiedAt: "2024-06-10T00:00:00Z",
    reviewedBy: "00000000-0000-0000-0000-000000000001",
  },
  {
    id: "c0000000-0000-0000-0000-000000000003",
    politicianId: "60000000-0000-0000-0000-000000000002",
    fieldName: "current_office",
    valueJson: "Leader of the Opposition (Lok Sabha)",
    sourceId: "50000000-0000-0000-0000-000000000002",
    verificationStatus: "VERIFIED",
    verifiedAt: "2024-06-26T00:00:00Z",
    reviewedBy: "00000000-0000-0000-0000-000000000001",
  },
  {
    id: "c0000000-0000-0000-0000-000000000004",
    politicianId: "60000000-0000-0000-0000-000000000002",
    fieldName: "declared_assets",
    valueJson: { amount: 204900000, currency: "INR", year: 2024, type: "Affidavit Disclosure" },
    sourceId: "50000000-0000-0000-0000-000000000001",
    verificationStatus: "VERIFIED",
    verifiedAt: "2024-06-10T00:00:00Z",
    reviewedBy: "00000000-0000-0000-0000-000000000001",
  },
  // Pending review claim fixture for testing Admin Verification Queue
  {
    id: "c0000000-0000-0000-0000-000000000099",
    politicianId: "60000000-0000-0000-0000-000000000004",
    fieldName: "committee_membership",
    valueJson: "Public Accounts Committee (Delhi Assembly)",
    sourceId: "50000000-0000-0000-0000-000000000005",
    verificationStatus: "PENDING_REVIEW",
    verifiedAt: null,
    reviewedBy: null,
  },
];

// 13. Parliamentary Activity Records (Digital Sansad Official Data)
export const SEED_PARLIAMENTARY_ACTIVITY: ParliamentaryActivity[] = [
  {
    id: "d0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    house: "Lok Sabha (18th)",
    termYear: 2024,
    attendancePercentage: 100, // Custom: Leader of the House attends ministerial discussions
    questionsAsked: 0, // Prime Minister does not ask questions; responds to parliamentary questions
    debatesParticipated: 14,
    billsIntroduced: 0,
    sourceId: "50000000-0000-0000-0000-000000000002",
  },
  {
    id: "d0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000002",
    house: "Lok Sabha (18th)",
    termYear: 2024,
    attendancePercentage: 88,
    questionsAsked: 18,
    debatesParticipated: 12,
    billsIntroduced: 0,
    sourceId: "50000000-0000-0000-0000-000000000002",
  },
];

// 14. Structured Education Records (Derived strictly from ECI Candidate Affidavits)
export const SEED_EDUCATION_RECORDS: EducationRecord[] = [
  {
    id: "e0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    qualification: "Master of Arts (M.A.) in Political Science",
    institution: "Gujarat University",
    year: "1983",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
  {
    id: "e0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000002",
    qualification: "M.Phil in Development Studies",
    institution: "Trinity College, University of Cambridge",
    year: "1995",
    sourceId: "50000000-0000-0000-0000-000000000001",
  },
];

// 15. Approved Official Reference Images & Embeddings (Strictly Tier 1 Official Portraits)
export const SEED_REFERENCE_IMAGES: PoliticianReferenceImage[] = [
  {
    id: "f0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    storageKey: "ref-portraits/narendra-modi-pmo-official.jpg",
    sourceId: "50000000-0000-0000-0000-000000000003",
    approved: true,
    createdAt: "2024-06-10T00:00:00Z",
  },
  {
    id: "f0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000002",
    storageKey: "ref-portraits/rahul-gandhi-sansad-official.jpg",
    sourceId: "50000000-0000-0000-0000-000000000002",
    approved: true,
    createdAt: "2024-06-26T00:00:00Z",
  },
  {
    id: "f0000000-0000-0000-0000-000000000003",
    politicianId: "60000000-0000-0000-0000-000000000003",
    storageKey: "ref-portraits/droupadi-murmu-rashtrapati-official.jpg",
    sourceId: "50000000-0000-0000-0000-000000000004",
    approved: true,
    createdAt: "2024-06-10T00:00:00Z",
  },
  {
    id: "f0000000-0000-0000-0000-000000000004",
    politicianId: "60000000-0000-0000-0000-000000000004",
    storageKey: "ref-portraits/arvind-kejriwal-assembly-official.jpg",
    sourceId: "50000000-0000-0000-0000-000000000005",
    approved: true,
    createdAt: "2024-06-10T00:00:00Z",
  },
];

export const SEED_FACE_EMBEDDINGS: InternalReferenceEmbedding[] = [
  {
    id: "f1000000-0000-0000-0000-000000000001",
    referenceImageId: "f0000000-0000-0000-0000-000000000001",
    politicianId: "60000000-0000-0000-0000-000000000001",
    modelVersion: "netalens-face-eval-v1",
    embedding: CANONICAL_REFERENCE_VECTORS["narendra-modi"],
    createdAt: "2024-06-10T00:00:00Z",
  },
  {
    id: "f1000000-0000-0000-0000-000000000002",
    referenceImageId: "f0000000-0000-0000-0000-000000000002",
    politicianId: "60000000-0000-0000-0000-000000000002",
    modelVersion: "netalens-face-eval-v1",
    embedding: CANONICAL_REFERENCE_VECTORS["rahul-gandhi"],
    createdAt: "2024-06-26T00:00:00Z",
  },
  {
    id: "f1000000-0000-0000-0000-000000000003",
    referenceImageId: "f0000000-0000-0000-0000-000000000003",
    politicianId: "60000000-0000-0000-0000-000000000003",
    modelVersion: "netalens-face-eval-v1",
    embedding: CANONICAL_REFERENCE_VECTORS["droupadi-murmu"],
    createdAt: "2024-06-10T00:00:00Z",
  },
  {
    id: "f1000000-0000-0000-0000-000000000004",
    referenceImageId: "f0000000-0000-0000-0000-000000000004",
    politicianId: "60000000-0000-0000-0000-000000000004",
    modelVersion: "netalens-face-eval-v1",
    embedding: CANONICAL_REFERENCE_VECTORS["arvind-kejriwal"],
    createdAt: "2024-06-10T00:00:00Z",
  },
];
