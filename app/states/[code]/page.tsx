import Link from "next/link";
import { notFound } from "next/navigation";
import { civicRepo } from "@/lib/db/repository";
import { UNAVAILABLE_LABEL } from "@/lib/formatting/indian-currency";
import {
  ArrowLeft,
  Landmark,
  MapPin,
  ShieldCheck,
  ExternalLink,
  History,
  UserCheck,
  Building2,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface StateDetailPageProps {
  params: Promise<{
    code: string;
  }>;
}

export default async function StateDetailPage({ params }: StateDetailPageProps) {
  const { code } = await params;
  const detail = civicRepo.getStateDetail(code);

  if (!detail) {
    notFound();
  }

  const { metadata, constituencies, representatives, chiefMinisters, ministers, historicalTerms, sources } =
    detail;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="mb-6">
        <Link
          href="/states"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to All States &amp; UTs</span>
        </Link>
      </div>

      {/* State Header */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <span className="rounded bg-navy-900 px-2.5 py-0.5 text-xs font-bold text-white">
                {metadata.code}
              </span>
              <span className="rounded bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-700">
                {metadata.type} • {metadata.hasLegislature ? (metadata.bicameral ? "Bicameral" : "Unicameral") : "No Assembly"}
              </span>
            </div>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
              {metadata.name}
            </h1>
            <p className="mt-1 text-sm font-medium text-slate-700">
              {metadata.assemblyName || "Union Parliament Representation"}
              {metadata.councilName ? ` & ${metadata.councilName}` : ""}
            </p>
          </div>

          <a
            href={metadata.officialLegislaturePortal}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-sm hover:bg-slate-50 transition"
          >
            <Landmark className="h-4 w-4 text-emerald-600" />
            <span>Official Legislature Portal</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Main Column */}
        <div className="space-y-8 lg:col-span-2">
          {/* Chief Ministers (Current & Historical) */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <UserCheck className="h-5 w-5 text-navy-900" />
              <h2 className="text-lg font-bold text-navy-900">Chief Ministers (Current &amp; Historical)</h2>
            </div>

            {chiefMinisters.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">{UNAVAILABLE_LABEL}</p>
            ) : (
              <div className="mt-4 space-y-3">
                {chiefMinisters.map((cm) => (
                  <div
                    key={cm.termId}
                    className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 rounded-lg border border-slate-200 p-4"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/politicians/${cm.politicianSlug}`}
                          className="text-sm font-bold text-navy-900 hover:underline"
                        >
                          {cm.politicianName}
                        </Link>
                        <span
                          className={`rounded px-2 py-0.5 text-[10px] font-bold uppercase ${
                            cm.isHistorical
                              ? "bg-slate-100 text-slate-600"
                              : "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          }`}
                        >
                          {cm.isHistorical ? "Historical" : "Current"}
                        </span>
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {cm.officeName} • {cm.partyName}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Term: {cm.startDate || "?"} – {cm.endDate || "Present"}
                      </p>
                    </div>

                    <a
                      href={cm.sourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-semibold text-navy-800 hover:underline"
                    >
                      <span>Source</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* State Cabinet Ministers */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Building2 className="h-5 w-5 text-navy-900" />
              <h2 className="text-lg font-bold text-navy-900">Cabinet Ministers</h2>
            </div>

            {ministers.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">
                No verified state cabinet minister portfolios ingested for {metadata.name} yet. ({UNAVAILABLE_LABEL})
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {ministers.map((m) => (
                  <div key={m.termId} className="rounded-lg border border-slate-200 p-4 text-xs">
                    <Link href={`/politicians/${m.politicianSlug}`} className="font-bold text-navy-900 hover:underline">
                      {m.politicianName}
                    </Link>
                    <p className="text-slate-600">{m.officeName} ({m.startDate} – {m.endDate || "Present"})</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Verified Representatives Linked to State */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-navy-900" />
                <h2 className="text-lg font-bold text-navy-900">Verified Representatives ({representatives.length})</h2>
              </div>
            </div>

            {representatives.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">{UNAVAILABLE_LABEL}</p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {representatives.map((rep) => (
                  <Link
                    key={rep.id}
                    href={`/politicians/${rep.slug}`}
                    className="rounded-lg border border-slate-200 p-4 hover:border-navy-700 transition"
                  >
                    <h3 className="text-sm font-bold text-navy-900">{rep.displayName}</h3>
                    <p className="mt-0.5 text-xs font-medium text-navy-800">{rep.currentOffice}</p>
                    <p className="mt-1 text-[11px] text-slate-500">
                      {rep.party} • {rep.constituency}
                    </p>
                  </Link>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Constituencies, Historical Terms & Sources */}
        <div className="space-y-8">
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <MapPin className="h-5 w-5 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Indexed Constituencies ({constituencies.length})</h2>
            </div>
            {constituencies.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">{UNAVAILABLE_LABEL}</p>
            ) : (
              <ul className="mt-4 space-y-2 text-xs">
                {constituencies.map((c) => (
                  <li key={c.id} className="rounded-lg border border-slate-100 bg-slate-50 p-3">
                    <div className="font-bold text-navy-900">{c.name}</div>
                    <div className="text-[11px] text-slate-500">{c.house}</div>
                  </li>
                ))}
              </ul>
            )}
          </section>

          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <History className="h-5 w-5 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Historical Terms ({historicalTerms.length})</h2>
            </div>
            {historicalTerms.length === 0 ? (
              <p className="mt-4 text-xs text-slate-500">{UNAVAILABLE_LABEL}</p>
            ) : (
              <div className="mt-4 space-y-3 text-xs">
                {historicalTerms.map((ht) => (
                  <div key={ht.termId} className="border-b border-slate-100 pb-2.5 last:border-0">
                    <Link href={`/politicians/${ht.politicianSlug}`} className="font-bold text-navy-900 hover:underline">
                      {ht.politicianName}
                    </Link>
                    <p className="text-slate-700">{ht.officeName}</p>
                    <p className="text-[11px] text-slate-500">
                      {ht.startDate} – {ht.endDate}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {sources.length > 0 && (
            <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-base font-bold text-navy-900 border-b border-slate-100 pb-3">
                State Sources ({sources.length})
              </h2>
              <div className="mt-3 space-y-2.5 text-xs">
                {sources.map((src) => (
                  <a
                    key={src.id}
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-start justify-between gap-2 font-semibold text-navy-800 hover:underline"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3 flex-shrink-0 mt-0.5" />
                  </a>
                ))}
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
