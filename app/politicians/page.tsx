import Link from "next/link";
import { civicRepo } from "@/lib/db/repository";
import { OfficeRoleCategory } from "@/lib/modules/state-coverage";
import { Search, ShieldCheck, Clock, MapPin, Building2, User, ChevronRight, Landmark } from "lucide-react";

export const dynamic = "force-dynamic";

interface PoliticiansPageProps {
  searchParams: Promise<{
    q?: string;
    state?: string;
    party?: string;
    house?: string;
    constituency?: string;
    office?: string;
    roleCategory?: string;
  }>;
}

export default async function PoliticiansPage({ searchParams }: PoliticiansPageProps) {
  const { q, state, party, house, constituency, office, roleCategory } = await searchParams;
  const result = civicRepo.searchPoliticians({
    q,
    state,
    party,
    house,
    constituency,
    office,
    roleCategory: roleCategory as OfficeRoleCategory | "HISTORICAL" | undefined,
    limit: 50,
  });
  const states = civicRepo.getAllStates();
  const parties = civicRepo.getAllParties();
  const constituencies = civicRepo.getAllConstituencies();
  const offices = civicRepo.getAllOffices();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
            Public Representatives Directory
          </h1>
          <p className="mt-2 text-sm text-slate-600 max-w-2xl">
            Browse verified Indian political leaders with source-backed records from the Election Commission of India,
            Digital Sansad, and official state legislatures.
          </p>
        </div>
        <Link
          href="/states"
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-navy-900 shadow-sm hover:bg-slate-50 transition"
        >
          <Landmark className="h-4 w-4 text-emerald-600" />
          <span>Explore State Assemblies &amp; CMs</span>
        </Link>
      </div>

      {/* Filter & Search Bar */}
      <form method="GET" className="mt-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <label htmlFor="q" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Search by Name
            </label>
            <div className="relative mt-1">
              <input
                type="text"
                id="q"
                name="q"
                defaultValue={q}
                placeholder="e.g. Narendra Modi, Rahul Gandhi"
                className="w-full rounded-md border border-slate-300 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700"
              />
              <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            </div>
          </div>

          <div>
            <label htmlFor="state" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              State / UT
            </label>
            <select
              id="state"
              name="state"
              defaultValue={state || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All States</option>
              {states.map((s) => (
                <option key={s.id} value={s.name}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="party" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Party
            </label>
            <select
              id="party"
              name="party"
              defaultValue={party || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All Parties</option>
              {parties.map((p) => (
                <option key={p.id} value={p.abbreviation || p.name}>
                  {p.name} {p.abbreviation ? `(${p.abbreviation})` : ""}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="constituency" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Constituency
            </label>
            <select
              id="constituency"
              name="constituency"
              defaultValue={constituency || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All Constituencies</option>
              {constituencies.map((c) => (
                <option key={c.id} value={c.name}>
                  {c.name} ({c.house})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="office" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Office
            </label>
            <select
              id="office"
              name="office"
              defaultValue={office || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All Offices</option>
              {offices.map((o) => (
                <option key={o.id} value={o.name}>
                  {o.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="house" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              House / Body
            </label>
            <select
              id="house"
              name="house"
              defaultValue={house || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All Houses</option>
              <option value="Lok Sabha">Lok Sabha</option>
              <option value="Delhi Legislative Assembly">Delhi Legislative Assembly</option>
              <option value="Gujarat Legislative Assembly">Gujarat Legislative Assembly</option>
            </select>
          </div>

          <div>
            <label htmlFor="roleCategory" className="block text-xs font-semibold uppercase tracking-wider text-slate-600">
              Role / Term Scope
            </label>
            <select
              id="roleCategory"
              name="roleCategory"
              defaultValue={roleCategory || ""}
              className="mt-1 w-full rounded-md border border-slate-300 py-2 px-3 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700 bg-white"
            >
              <option value="">All Roles</option>
              <option value="CHIEF_MINISTER">Chief Ministers (Current / Past)</option>
              <option value="MINISTER">Cabinet / State Ministers</option>
              <option value="STATE_ASSEMBLY">State Assemblies (MLAs)</option>
              <option value="UNION_PARLIAMENT">Parliament (MPs)</option>
              <option value="HISTORICAL">With Historical Records</option>
            </select>
          </div>

          <div className="flex items-end gap-2">
            <button
              type="submit"
              className="flex-1 rounded-md bg-navy-900 py-2 px-4 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700 transition"
            >
              Filter Records
            </button>
            {(q || state || party || house || constituency || office || roleCategory) && (
              <Link
                href="/politicians"
                className="rounded-md border border-slate-300 bg-white py-2 px-3 text-sm font-medium text-slate-700 hover:bg-slate-50 transition"
              >
                Reset
              </Link>
            )}
          </div>
        </div>
      </form>

      {/* Directory Results */}
      <div className="mt-8">
        <div className="flex items-center justify-between text-xs text-slate-500 mb-4">
          <span>Showing {result.items.length} verified representatives</span>
          <span>Provenance Verified</span>
        </div>

        {result.items.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <User className="mx-auto h-12 w-12 text-slate-400" />
            <h3 className="mt-3 text-base font-bold text-navy-900">No representatives found</h3>
            <p className="mt-1 text-sm text-slate-500">
              Try adjusting your search terms or clearing state and party filters.
            </p>
            <Link
              href="/politicians"
              className="mt-4 inline-flex items-center text-xs font-semibold text-navy-800 hover:underline"
            >
              Reset all filters
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-2">
            {result.items.map((politician) => (
              <Link
                key={politician.id}
                href={`/politicians/${politician.slug}`}
                className="group relative flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:border-slate-300 hover:shadow-md transition"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <h2 className="text-xl font-bold text-navy-900 group-hover:text-navy-700 transition">
                        {politician.displayName}
                      </h2>
                      <p className="text-xs font-medium text-slate-500">
                        {politician.name !== politician.displayName && politician.name}
                      </p>
                      <p className="mt-1 text-sm font-medium text-navy-800">
                        {politician.currentOffice}
                      </p>
                    </div>

                    {/* Verification Badge */}
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        politician.verification.status === "VERIFIED"
                          ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                          : "bg-amber-50 text-amber-800 border border-amber-200"
                      }`}
                    >
                      <ShieldCheck className="h-3.5 w-3.5" />
                      {politician.verification.status === "VERIFIED" ? "Verified" : "Review Pending"}
                    </span>
                  </div>

                  <div className="mt-4 space-y-1.5 border-t border-slate-100 pt-4 text-xs text-slate-600">
                    <div className="flex items-center gap-2">
                      <Building2 className="h-3.5 w-3.5 text-slate-400" />
                      <span><strong>Party:</strong> {politician.party}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <MapPin className="h-3.5 w-3.5 text-slate-400" />
                      <span><strong>Constituency:</strong> {politician.constituency}, {politician.state}</span>
                    </div>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-400">
                  <div className="flex items-center gap-1">
                    <Clock className="h-3 w-3" />
                    <span>Verified: {new Date(politician.verification.lastVerifiedAt).toLocaleDateString()}</span>
                  </div>
                  <div className="flex items-center gap-1 font-semibold text-navy-800 group-hover:translate-x-0.5 transition">
                    <span>View Evidence Profile</span>
                    <ChevronRight className="h-3.5 w-3.5" />
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
