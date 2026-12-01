import React from "react";
import { ShieldCheck, Clock, ExternalLink, AlertTriangle } from "lucide-react";
import { VerificationStatus } from "@/lib/db/types";

export interface EvidenceCardProps {
  label: string;
  value: React.ReactNode;
  sourceName?: string;
  sourceUrl?: string;
  date?: string;
  verificationStatus?: VerificationStatus;
  notes?: string;
  className?: string;
}

export function EvidenceCard({
  label,
  value,
  sourceName,
  sourceUrl,
  date,
  verificationStatus = "VERIFIED",
  notes,
  className = "",
}: EvidenceCardProps) {
  const isVerified = verificationStatus === "VERIFIED";
  const isPending = verificationStatus === "PENDING_REVIEW";

  return (
    <div
      className={`rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-slate-300 ${className}`}
    >
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-bold uppercase tracking-wider text-slate-500">{label}</span>
        <span
          className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold ${
            isVerified
              ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
              : isPending
              ? "bg-amber-50 text-amber-800 border border-amber-200"
              : "bg-slate-100 text-slate-700 border border-slate-200"
          }`}
        >
          {isVerified ? (
            <ShieldCheck className="h-3 w-3 text-emerald-600" />
          ) : (
            <AlertTriangle className="h-3 w-3 text-amber-600" />
          )}
          {isVerified ? "Verified" : isPending ? "Review Pending" : "Disputed"}
        </span>
      </div>

      <div className="mt-2 text-xl font-extrabold text-navy-900">{value}</div>

      {notes && <p className="mt-2 text-xs leading-relaxed text-slate-600">{notes}</p>}

      {(sourceName || date) && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-slate-100 pt-3 text-[11px] text-slate-500">
          <div className="flex items-center gap-1.5">
            <Clock className="h-3 w-3 text-slate-400" />
            <span>{date ? `Verified: ${date}` : "Verified Record"}</span>
          </div>
          {sourceUrl && sourceName && (
            <a
              href={sourceUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:text-navy-900 hover:underline"
            >
              <span>{sourceName}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>
      )}
    </div>
  );
}
