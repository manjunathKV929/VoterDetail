import React from "react";
import { Vote, ExternalLink, MapPin, Building2 } from "lucide-react";
import { ElectionSummaryMetrics, EnrichedElectionResult } from "@/lib/modules/elections-affidavits";
import { formatIndianVotes, formatVotePercentage, UNAVAILABLE_LABEL } from "@/lib/formatting/indian-currency";

interface ElectionResultsViewProps {
  elections: EnrichedElectionResult[];
  summary?: ElectionSummaryMetrics;
}

export function ElectionResultsView({ elections, summary }: ElectionResultsViewProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-2">
        <div className="flex items-center gap-2">
          <Vote className="h-5 w-5 text-navy-900" />
          <h2 className="text-lg font-bold text-navy-900">Election Outcomes &amp; Results</h2>
        </div>
        <span className="text-xs text-slate-500">Official ECI Return of Election</span>
      </div>

      {elections.length === 0 ? (
        <div className="mt-4 rounded-lg border border-slate-100 bg-slate-50 p-4 text-xs text-slate-600">
          {UNAVAILABLE_LABEL}
        </div>
      ) : (
        <div className="mt-5 space-y-6">
          {/* Summary strip computed strictly from verified results */}
          {summary && summary.totalContestsVerified > 0 && (
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Verified Contests
                </span>
                <div className="mt-1 text-xl font-extrabold text-navy-900">
                  {summary.totalContestsVerified}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Elections Won
                </span>
                <div className="mt-1 text-xl font-extrabold text-navy-900">
                  {summary.electionsWon}
                </div>
              </div>
              <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-3.5">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  Latest Vote Share
                </span>
                <div className="mt-1 text-xl font-extrabold text-navy-900">
                  {formatVotePercentage(summary.latestVotePercentage)}
                </div>
              </div>
            </div>
          )}

          {/* Desktop structured table */}
          <div className="hidden md:block overflow-x-auto rounded-lg border border-slate-200">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold uppercase tracking-wider text-slate-600">
                <tr>
                  <th scope="col" className="px-4 py-3">Election</th>
                  <th scope="col" className="px-4 py-3">Constituency</th>
                  <th scope="col" className="px-4 py-3">Party</th>
                  <th scope="col" className="px-4 py-3 text-right">Votes</th>
                  <th scope="col" className="px-4 py-3 text-right">Vote %</th>
                  <th scope="col" className="px-4 py-3 text-center">Outcome</th>
                  <th scope="col" className="px-4 py-3 text-right">Source</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 bg-white">
                {elections.map((result) => (
                  <tr key={result.id} className="hover:bg-slate-50/70 transition">
                    <td className="px-4 py-3.5 font-semibold text-navy-900">
                      <div>{result.electionType || "General Election"}</div>
                      <div className="text-[11px] font-normal text-slate-500">{result.electionYear}</div>
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {result.constituencyName || "Not specified"}
                    </td>
                    <td className="px-4 py-3.5 text-slate-700">
                      {result.partyAbbreviation || result.partyName || "Independent"}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-800">
                      {formatIndianVotes(result.votes)}
                    </td>
                    <td className="px-4 py-3.5 text-right font-semibold text-slate-800">
                      {formatVotePercentage(result.votePercentage)}
                    </td>
                    <td className="px-4 py-3.5 text-center">
                      <span
                        className={`inline-block rounded px-2 py-0.5 text-[11px] font-bold ${
                          result.result === "WON"
                            ? "bg-emerald-100 text-emerald-800"
                            : "bg-slate-100 text-slate-700"
                        }`}
                      >
                        {result.result || "RECORDED"}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right">
                      {result.sourceUrl ? (
                        <a
                          href={result.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
                        >
                          <span>ECI Record</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      ) : (
                        <span className="text-slate-400">Verified</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Mobile stacked cards */}
          <div className="space-y-4 md:hidden">
            {elections.map((result) => (
              <div key={result.id} className="rounded-lg border border-slate-200 p-4">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-bold text-navy-900">
                    {result.electionType} ({result.electionYear})
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-xs font-bold ${
                      result.result === "WON"
                        ? "bg-emerald-100 text-emerald-800"
                        : "bg-slate-100 text-slate-800"
                    }`}
                  >
                    {result.result || "RECORDED"}
                  </span>
                </div>

                <div className="mt-2 flex flex-wrap gap-3 text-xs text-slate-600">
                  {result.constituencyName && (
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      {result.constituencyName}
                    </span>
                  )}
                  {(result.partyAbbreviation || result.partyName) && (
                    <span className="inline-flex items-center gap-1">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      {result.partyAbbreviation || result.partyName}
                    </span>
                  )}
                </div>

                <div className="mt-3 grid grid-cols-3 gap-3 text-xs text-slate-600">
                  <div>
                    <span className="text-slate-400">Votes:</span>
                    <div className="font-semibold text-slate-800">{formatIndianVotes(result.votes)}</div>
                  </div>
                  <div>
                    <span className="text-slate-400">Vote %:</span>
                    <div className="font-semibold text-slate-800">
                      {formatVotePercentage(result.votePercentage)}
                    </div>
                  </div>
                  <div>
                    <span className="text-slate-400">Rank:</span>
                    <div className="font-semibold text-slate-800">#{result.rank || 1}</div>
                  </div>
                </div>

                {result.sourceUrl && (
                  <div className="mt-3 border-t border-slate-100 pt-2 text-right">
                    <a
                      href={result.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-800 hover:underline"
                    >
                      <span>View ECI Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
