import React from "react";
import { Scale, GraduationCap, ExternalLink, AlertCircle, Briefcase } from "lucide-react";
import {
  AffidavitFinancialSummary,
  EnrichedAffidavit,
  EnrichedEducationRecord,
} from "@/lib/modules/elections-affidavits";
import {
  formatINRCompact,
  formatINRExact,
  UNAVAILABLE_LABEL,
} from "@/lib/formatting/indian-currency";
import { EvidenceCard } from "../evidence/EvidenceCard";

interface PublicDisclosuresViewProps {
  affidavits: EnrichedAffidavit[];
  educationRecords?: EnrichedEducationRecord[];
  summary?: AffidavitFinancialSummary;
}

export function PublicDisclosuresView({
  affidavits,
  educationRecords = [],
  summary,
}: PublicDisclosuresViewProps) {
  const hasAnyDisclosure = affidavits.length > 0 || educationRecords.length > 0;

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-2">
        <div className="flex items-center gap-2">
          <Scale className="h-5 w-5 text-navy-900" />
          <h2 className="text-lg font-bold text-navy-900">Sworn Public Disclosures</h2>
        </div>
        <span className="text-xs text-slate-500">Source: Official ECI Affidavits (Form 26)</span>
      </div>

      {/* Mandatory Non-Partisan Context Banner */}
      <div className="mt-4 rounded-lg border border-slate-200 bg-slate-50 p-3.5 text-xs text-slate-600 flex items-start gap-2.5">
        <AlertCircle className="h-4 w-4 text-slate-500 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-slate-800">Legal Context:</strong> All financial and judicial details represent values
          sworn by candidates under the <em>Representation of the People Act, 1951 (Form 26 Affidavit)</em>. Declared assets
          reflect self-disclosed candidate declarations, not independently audited evaluations of commercial net worth.
          Disclosed pending cases are sub judice matters and are not convictions.
        </div>
      </div>

      {/* Structured Education Disclosures Section */}
      {educationRecords.length > 0 && (
        <div className="mt-6 rounded-xl border border-slate-200 bg-white p-5">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-600">
              <GraduationCap className="h-4 w-4 text-navy-900" />
              <span>Disclosed Educational Qualifications</span>
            </div>
            <span className="text-[11px] text-slate-400">Self-declared in Form 26</span>
          </div>

          <div className="mt-3 divide-y divide-slate-100">
            {educationRecords.map((ed) => (
              <div key={ed.id} className="py-3 first:pt-1 last:pb-1 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                <div>
                  <p className="text-sm font-bold text-navy-900">{ed.qualification || UNAVAILABLE_LABEL}</p>
                  <p className="text-xs text-slate-600 mt-0.5">
                    {ed.institution ? `${ed.institution}` : "Institution not itemized separately"}
                    {ed.year ? ` (${ed.year})` : ""}
                  </p>
                </div>
                {ed.sourceUrl && (
                  <a
                    href={ed.sourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-800 hover:underline flex-shrink-0"
                  >
                    <span>{ed.sourceName || "ECI Source"}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {!hasAnyDisclosure ? (
        <div className="mt-6 rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
          {UNAVAILABLE_LABEL}
        </div>
      ) : affidavits.length === 0 ? (
        <p className="mt-4 text-xs text-slate-500">
          No candidate election affidavit financial or legal disclosures available in verified sources.
        </p>
      ) : (
        <div className="mt-6 space-y-8">
          {affidavits.map((affidavit, index) => {
            const legal = affidavit.disclosures?.[0];
            const exactAssets = formatINRExact(affidavit.declaredAssets);
            const exactLiabilities = formatINRExact(affidavit.declaredLiabilities);
            const verifiedDate = affidavit.sourceRetrievedAt
              ? new Date(affidavit.sourceRetrievedAt).toLocaleDateString()
              : undefined;

            return (
              <div key={affidavit.id} className="space-y-5 rounded-xl border border-slate-200 bg-slate-50/40 p-5">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/80 pb-3">
                  <div>
                    <span className="text-sm font-bold text-navy-900">
                      Affidavit Disclosure (Election Year {affidavit.electionYear || 2024})
                    </span>
                    {index === 0 && summary && summary.latestNetDeclaredPosition !== null && (
                      <span className="ml-2 inline-block rounded bg-slate-200/70 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                        Declared Assets Minus Liabilities: {formatINRCompact(summary.latestNetDeclaredPosition)}
                      </span>
                    )}
                  </div>
                  {affidavit.sourceUrl && (
                    <a
                      href={affidavit.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline"
                    >
                      <span>View Official Form 26 Portal</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>

                {/* Financial Assets & Liabilities Grid */}
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <EvidenceCard
                    label="Declared Assets"
                    value={formatINRCompact(affidavit.declaredAssets)}
                    notes={
                      exactAssets
                        ? `Exact declared total: ${exactAssets}. Self-declared movable & immovable assets for ${affidavit.electionYear || 2024}.`
                        : UNAVAILABLE_LABEL
                    }
                    date={verifiedDate}
                    sourceName={affidavit.sourceName || "Election Commission of India"}
                    sourceUrl={affidavit.sourceUrl}
                    verificationStatus="VERIFIED"
                  />

                  <EvidenceCard
                    label="Declared Liabilities"
                    value={formatINRCompact(affidavit.declaredLiabilities)}
                    notes={
                      exactLiabilities
                        ? `Exact declared liabilities: ${exactLiabilities}. Declared bank/institution loans & government dues.`
                        : UNAVAILABLE_LABEL
                    }
                    date={verifiedDate}
                    sourceName={affidavit.sourceName || "Election Commission of India"}
                    sourceUrl={affidavit.sourceUrl}
                    verificationStatus="VERIFIED"
                  />
                </div>

                {/* Occupation & Raw Affidavit Education fallback */}
                {(affidavit.occupation || (educationRecords.length === 0 && affidavit.education)) && (
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {affidavit.occupation && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <Briefcase className="h-4 w-4 text-slate-400" />
                          <span>Disclosed Occupation</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-800">{affidavit.occupation}</p>
                      </div>
                    )}
                    {educationRecords.length === 0 && affidavit.education && (
                      <div className="rounded-xl border border-slate-200 bg-white p-4">
                        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                          <GraduationCap className="h-4 w-4 text-slate-400" />
                          <span>Disclosed Educational Qualification</span>
                        </div>
                        <p className="mt-2 text-sm font-semibold text-slate-800">{affidavit.education}</p>
                      </div>
                    )}
                  </div>
                )}

                {/* Legal & Judicial Disclosures (Strict Neutral Language) */}
                <div className="rounded-xl border border-slate-200 bg-white p-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
                      Judicial Disclosures (Affidavit Item 5)
                    </span>
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Pending Cases Disclosed in Affidavit
                    </span>
                  </div>

                  <div className="mt-3 grid grid-cols-2 gap-4">
                    <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                      <span className="text-xs text-slate-500 font-medium">Pending Cases Disclosed</span>
                      <div className="text-2xl font-black text-navy-900 mt-1">
                        {legal?.pendingCases ?? 0}
                      </div>
                      <span className="text-[10px] text-slate-400">Matter pending trial or inquiry</span>
                    </div>

                    <div className="rounded-lg bg-slate-50 p-3.5 border border-slate-100">
                      <span className="text-xs text-slate-500 font-medium">Convictions Disclosed</span>
                      <div className="text-2xl font-black text-navy-900 mt-1">
                        {legal?.convictions ?? 0}
                      </div>
                      <span className="text-[10px] text-slate-400">Court convictions under Section 8</span>
                    </div>
                  </div>

                  {legal?.notes && (
                    <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 p-3 text-xs leading-relaxed text-slate-700">
                      <strong className="text-slate-900">Affidavit Notes:</strong> {legal.notes}
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
