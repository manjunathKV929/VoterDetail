import Link from "next/link";
import { civicRepo } from "@/lib/db/repository";
import { Landmark, MapPin, ShieldCheck, ExternalLink, ChevronRight } from "lucide-react";

export const dynamic = "force-dynamic";

export default function StatesDirectoryPage() {
  const coverage = civicRepo.getStateCoverageList();
  const statesOnly = coverage.filter((s) => s.type === "State");
  const utsOnly = coverage.filter((s) => s.type === "Union Territory");

  const statesWithDataCount = coverage.filter((s) => s.verifiedRepresentativesCount > 0).length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
          <Landmark className="h-4 w-4 text-emerald-600" />
          <span>India State-Wide Civic Architecture</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          State Assemblies, Chief Ministers &amp; Executive Coverage
        </h1>
        <p className="mt-2 max-w-3xl text-sm text-slate-600">
          Browse India&apos;s 28 States and 8 Union Territories, legislative structures (Vidhan Sabha and
          bicameral Vidhan Parishad), Chief Ministers, Ministers, and verified historical office records.
          Currently {statesWithDataCount} jurisdictions have active verified seed/ingested records.
        </p>
      </div>

      {/* States Section */}
      <section className="mt-8">
        <h2 className="text-lg font-bold text-navy-900 border-b border-slate-200 pb-3">
          States ({statesOnly.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {statesOnly.map((st) => (
            <Link
              key={st.code}
              href={`/states/${st.code.toLowerCase()}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-navy-700 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {st.code} • {st.bicameral ? "Bicameral" : "Unicameral"}
                    </span>
                    <h3 className="text-base font-extrabold text-navy-900 group-hover:text-navy-700">
                      {st.name}
                    </h3>
                  </div>
                  {st.verifiedRepresentativesCount > 0 ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                      <ShieldCheck className="h-3 w-3" />
                      {st.verifiedRepresentativesCount} Verified
                    </span>
                  ) : (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-slate-600">
                      Metadata Ready
                    </span>
                  )}
                </div>

                <p className="mt-2 text-xs font-medium text-slate-700">{st.assemblyName}</p>
                {st.councilName && (
                  <p className="text-[11px] text-slate-500">+ {st.councilName}</p>
                )}

                <div className="mt-3 flex flex-wrap gap-2 text-[11px] text-slate-500">
                  {st.chiefMinisterTermsCount > 0 && (
                    <span className="rounded bg-navy-50 px-2 py-0.5 font-semibold text-navy-800">
                      {st.chiefMinisterTermsCount} CM Record(s)
                    </span>
                  )}
                  {st.historicalTermsCount > 0 && (
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold text-slate-700">
                      {st.historicalTermsCount} Historical Term(s)
                    </span>
                  )}
                </div>
              </div>

              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-navy-800">
                <span>View Assembly &amp; Officeholders</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* Union Territories Section */}
      <section className="mt-10">
        <h2 className="text-lg font-bold text-navy-900 border-b border-slate-200 pb-3">
          Union Territories ({utsOnly.length})
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {utsOnly.map((ut) => (
            <Link
              key={ut.code}
              href={`/states/${ut.code.toLowerCase()}`}
              className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm hover:border-navy-700 hover:shadow-md transition"
            >
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                      {ut.code} • {ut.hasLegislature ? "Legislative Assembly" : "Central Administered"}
                    </span>
                    <h3 className="text-base font-extrabold text-navy-900 group-hover:text-navy-700">
                      {ut.name}
                    </h3>
                  </div>
                  {ut.verifiedRepresentativesCount > 0 && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                      <ShieldCheck className="h-3 w-3" />
                      {ut.verifiedRepresentativesCount} Verified
                    </span>
                  )}
                </div>
                <p className="mt-2 text-xs text-slate-600">
                  {ut.assemblyName || "No territorial Legislative Assembly; represented in Parliament of India."}
                </p>
              </div>
              <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs font-semibold text-navy-800">
                <span>Inspect UT Records</span>
                <ChevronRight className="h-4 w-4 group-hover:translate-x-0.5 transition" />
              </div>
            </Link>
          ))}
        </div>
      </section>

      <div className="mt-8 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 flex items-center justify-between flex-wrap gap-2">
        <span className="flex items-center gap-1.5">
          <MapPin className="h-4 w-4 text-navy-800" />
          Official state legislature records ingest through the allow-listed Tier 1 pipeline.
        </span>
        <a
          href="https://legislativebodiesinindia.nic.in"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-navy-800 hover:underline"
        >
          <span>NIC Legislative Bodies of India Portal</span>
          <ExternalLink className="h-3 w-3" />
        </a>
      </div>
    </div>
  );
}
