import React from "react";
import Link from "next/link";
import { ShieldCheck, ExternalLink, Scale, Clock, ArrowUpRight } from "lucide-react";
import { ComparisonSubjectSummary, NormalizedComparisonResult } from "@/lib/modules/compare";

interface ComparisonViewProps {
  comparison: NormalizedComparisonResult;
}

function SubjectHeaderCard({
  subject,
  sideLabel,
}: {
  subject: ComparisonSubjectSummary;
  sideLabel: string;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-2">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
          {sideLabel}
        </span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            subject.verificationStatus === "VERIFIED"
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : "bg-amber-50 text-amber-800 border border-amber-200"
          }`}
        >
          <ShieldCheck className="h-3 w-3" />
          {subject.verificationStatus === "VERIFIED" ? "Verified" : "Review Pending"}
        </span>
      </div>

      <h2 className="mt-2 text-xl font-extrabold text-navy-900">{subject.displayName}</h2>
      <p className="mt-0.5 text-xs font-semibold text-navy-800">{subject.currentOffice}</p>
      <p className="mt-1 text-xs text-slate-600">
        {subject.party} • {subject.constituency}, {subject.state}
      </p>

      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
        <span className="inline-flex items-center gap-1">
          <Clock className="h-3 w-3" />
          Verified: {new Date(subject.lastVerifiedAt).toLocaleDateString()} ({subject.sourcesCount} sources)
        </span>
        <Link
          href={`/politicians/${subject.slug}`}
          className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
        >
          <span>Full Profile</span>
          <ArrowUpRight className="h-3 w-3" />
        </Link>
      </div>
    </div>
  );
}

export function ComparisonView({ comparison }: ComparisonViewProps) {
  const { left, right, categories, differenceCount, neutralityNotice } = comparison;

  return (
    <div className="space-y-8">
      {/* Mandatory Neutrality Disclosure */}
      <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-700 flex items-start gap-3">
        <Scale className="h-5 w-5 text-navy-900 flex-shrink-0 mt-0.5" />
        <div>
          <strong className="text-navy-900">Non-Partisan Evidence Comparison:</strong> {neutralityNotice}{" "}
          <span className="text-slate-500">
            ({differenceCount} factual differences highlighted across compared records.)
          </span>
        </div>
      </div>

      {/* Subject Cards */}
      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <SubjectHeaderCard subject={left} sideLabel="Representative A" />
        <SubjectHeaderCard subject={right} sideLabel="Representative B" />
      </div>

      {/* Desktop Structured Comparison Table */}
      <div className="hidden md:block space-y-6">
        {categories.map((cat) => (
          <section
            key={cat.id}
            className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
          >
            <div className="border-b border-slate-200 bg-navy-900 px-5 py-3 text-sm font-bold text-white">
              {cat.title}
            </div>
            <table className="w-full table-fixed divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th scope="col" className="w-1/4 px-5 py-3">Public Record Attribute</th>
                  <th scope="col" className="w-[37.5%] px-5 py-3">{left.displayName}</th>
                  <th scope="col" className="w-[37.5%] px-5 py-3">{right.displayName}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {cat.rows.map((row) => (
                  <tr
                    key={row.key}
                    className={row.different ? "bg-amber-50/30" : "bg-white"}
                  >
                    <th scope="row" className="px-5 py-4 align-top font-semibold text-slate-800">
                      <div>{row.label}</div>
                      {row.different && (
                        <span className="mt-1 inline-block rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-600">
                          Differs
                        </span>
                      )}
                    </th>

                    <td className="px-5 py-4 align-top text-slate-900">
                      <div className="font-semibold text-sm text-navy-900">{row.leftValue}</div>
                      {row.leftSubtext && (
                        <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{row.leftSubtext}</p>
                      )}
                      {row.leftSourceUrl && (
                        <a
                          href={row.leftSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-navy-800 hover:underline"
                        >
                          <span>{row.leftSourceName || "Official Source"}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>

                    <td className="px-5 py-4 align-top text-slate-900">
                      <div className="font-semibold text-sm text-navy-900">{row.rightValue}</div>
                      {row.rightSubtext && (
                        <p className="mt-1 text-[11px] text-slate-500 leading-relaxed">{row.rightSubtext}</p>
                      )}
                      {row.rightSourceUrl && (
                        <a
                          href={row.rightSourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-navy-800 hover:underline"
                        >
                          <span>{row.rightSourceName || "Official Source"}</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        ))}
      </div>

      {/* Mobile Stacked Comparison Cards (DESIGN.md §8) */}
      <div className="space-y-6 md:hidden">
        {categories.map((cat) => (
          <section key={cat.id} className="space-y-3">
            <h3 className="rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-bold text-white">
              {cat.title}
            </h3>
            {cat.rows.map((row) => (
              <div
                key={row.key}
                className={`rounded-xl border border-slate-200 p-4 shadow-sm ${
                  row.different ? "bg-amber-50/20" : "bg-white"
                }`}
              >
                <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                  <span className="text-xs font-bold uppercase tracking-wider text-slate-600">
                    {row.label}
                  </span>
                  {row.different && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Differs
                    </span>
                  )}
                </div>

                <div className="mt-3 space-y-3">
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-[11px] font-bold text-slate-500">{left.displayName}</div>
                    <div className="mt-0.5 text-sm font-bold text-navy-900">{row.leftValue}</div>
                    {row.leftSubtext && (
                      <p className="mt-1 text-[11px] text-slate-500">{row.leftSubtext}</p>
                    )}
                    {row.leftSourceUrl && (
                      <a
                        href={row.leftSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-navy-800 hover:underline"
                      >
                        <span>{row.leftSourceName || "Official Source"}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>

                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="text-[11px] font-bold text-slate-500">{right.displayName}</div>
                    <div className="mt-0.5 text-sm font-bold text-navy-900">{row.rightValue}</div>
                    {row.rightSubtext && (
                      <p className="mt-1 text-[11px] text-slate-500">{row.rightSubtext}</p>
                    )}
                    {row.rightSourceUrl && (
                      <a
                        href={row.rightSourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-navy-800 hover:underline"
                      >
                        <span>{row.rightSourceName || "Official Source"}</span>
                        <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>
    </div>
  );
}
