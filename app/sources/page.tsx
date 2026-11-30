import { SEED_SOURCES } from "@/lib/db/seed-data";
import { ShieldCheck, ExternalLink, CheckCircle2, AlertTriangle, FileText, Database } from "lucide-react";

export const dynamic = "force-dynamic";

export default function SourcesPage() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
          Source Provenance & Authority Hierarchy
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-3xl">
          NetaLens enforces a foundational civic-tech principle: <strong>No Source → No Fact</strong>.
          Every public office, affidavit disclosure, asset value, and election outcome is strictly mapped to authoritative public records.
        </p>
      </div>

      {/* Tier Explanation Cards */}
      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-3">
        {/* Tier 1 */}
        <div className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-6">
          <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm uppercase tracking-wider">
            <CheckCircle2 className="h-5 w-5 text-emerald-600" />
            <span>Tier 1: Official Constitutional Records</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-700">
            Election Commission of India (ECI), Digital Sansad (Lok Sabha & Rajya Sabha Secretariats),
            Prime Minister&apos;s Office (PMO), Rashtrapati Bhavan, State Legislative Assemblies, and Official Gazettes.
            Holds primary authority for all factual claims.
          </p>
        </div>

        {/* Tier 2 */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm uppercase tracking-wider">
            <Database className="h-5 w-5 text-navy-800" />
            <span>Tier 2: Established Civic Datasets</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Established non-partisan election-data research organizations and statistical repositories (data.gov.in)
            used exclusively for secondary enrichment and cross-validation. Never overrides Tier 1.
          </p>
        </div>

        {/* Tier 3 */}
        <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-amber-800 font-bold text-sm uppercase tracking-wider">
            <FileText className="h-5 w-5 text-amber-600" />
            <span>Tier 3: Reputable Journalism</span>
          </div>
          <p className="mt-3 text-xs leading-relaxed text-slate-600">
            Documented news media reports used strictly for contextual political timeline and historical office dates.
            Always displayed with publisher name and published date.
          </p>
        </div>
      </div>

      {/* Active Verified Sources Table */}
      <div className="mt-12">
        <h2 className="text-xl font-bold text-navy-900 mb-4">
          Active Verified Source Registries
        </h2>

        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-left text-xs">
              <thead className="bg-slate-50 font-semibold text-slate-700">
                <tr>
                  <th className="py-3.5 pl-4 pr-3 sm:pl-6">Source Name</th>
                  <th className="px-3 py-3.5">Authority Tier</th>
                  <th className="px-3 py-3.5">Publisher</th>
                  <th className="px-3 py-3.5">Retrieval Date</th>
                  <th className="px-3 py-3.5">Status</th>
                  <th className="py-3.5 pl-3 pr-4 sm:pr-6 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-slate-600">
                {SEED_SOURCES.map((src) => (
                  <tr key={src.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-4 pl-4 pr-3 sm:pl-6 font-medium text-navy-900">
                      {src.name}
                    </td>
                    <td className="px-3 py-4">
                      <span className="inline-flex rounded-full bg-emerald-100 px-2.5 py-0.5 text-[10px] font-bold text-emerald-800">
                        Tier 1 ({src.sourceType})
                      </span>
                    </td>
                    <td className="px-3 py-4">{src.publisher || "Official Gazette"}</td>
                    <td className="px-3 py-4 text-slate-400">
                      {new Date(src.retrievedAt).toLocaleDateString()}
                    </td>
                    <td className="px-3 py-4">
                      <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                        <ShieldCheck className="h-3.5 w-3.5" />
                        Active & Verified
                      </span>
                    </td>
                    <td className="py-4 pl-3 pr-4 sm:pr-6 text-right">
                      <a
                        href={src.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
                      >
                        <span>Visit</span>
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
