import React from "react";
import { Landmark, ExternalLink, Activity, MessageSquare, BookOpen } from "lucide-react";
import { ParliamentaryActivity } from "@/lib/db/types";

interface ParliamentRecordSectionProps {
  records: Array<ParliamentaryActivity & { sourceName?: string; sourceUrl?: string }>;
}

export function ParliamentRecordSection({ records }: ParliamentRecordSectionProps) {
  if (!records || records.length === 0) {
    return (
      <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
          <Landmark className="h-5 w-5 text-navy-900" />
          <h2 className="text-lg font-bold text-navy-900">Parliament & Legislative Record</h2>
        </div>
        <p className="mt-4 text-xs text-slate-500">
          No legislative activity records found in verified official parliamentary sources.
        </p>
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-2">
        <div className="flex items-center gap-2">
          <Landmark className="h-5 w-5 text-navy-900" />
          <h2 className="text-lg font-bold text-navy-900">Parliament & Legislative Record</h2>
        </div>
        <span className="text-xs text-slate-500">Source: Official Digital Sansad Records</span>
      </div>

      <div className="mt-6 space-y-6">
        {records.map((rec) => (
          <div key={rec.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200/60 pb-3">
              <div>
                <span className="text-sm font-bold text-navy-900">{rec.house}</span>
                <span className="ml-2 rounded bg-slate-200/80 px-2 py-0.5 text-[11px] font-semibold text-slate-700">
                  Term {rec.termYear}
                </span>
              </div>
              {rec.sourceUrl && (
                <a
                  href={rec.sourceUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-navy-800 hover:underline"
                >
                  <span>{rec.sourceName || "Digital Sansad"}</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </a>
              )}
            </div>

            {/* Attendance Meter */}
            <div className="mt-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-700">Parliamentary Session Attendance</span>
                <span className="font-extrabold text-navy-900">{rec.attendancePercentage}%</span>
              </div>
              <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-emerald-600 transition-all duration-500"
                  style={{ width: `${Math.min(rec.attendancePercentage, 100)}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-slate-400">
                Official attendance registered in the parliamentary registry.
              </p>
            </div>

            {/* Participation Metrics Grid */}
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <MessageSquare className="h-4 w-4 text-slate-400" />
                  <span>Questions Asked</span>
                </div>
                <div className="mt-1 text-2xl font-black text-navy-900">{rec.questionsAsked}</div>
                <span className="text-[10px] text-slate-400">Starred & Unstarred</span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <Activity className="h-4 w-4 text-slate-400" />
                  <span>Debates Participated</span>
                </div>
                <div className="mt-1 text-2xl font-black text-navy-900">{rec.debatesParticipated}</div>
                <span className="text-[10px] text-slate-400">Floor & Committee Debates</span>
              </div>

              <div className="rounded-lg border border-slate-200 bg-white p-3.5">
                <div className="flex items-center gap-2 text-xs font-semibold text-slate-500">
                  <BookOpen className="h-4 w-4 text-slate-400" />
                  <span>Bills Introduced</span>
                </div>
                <div className="mt-1 text-2xl font-black text-navy-900">{rec.billsIntroduced}</div>
                <span className="text-[10px] text-slate-400">Private Member & Govt Bills</span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
