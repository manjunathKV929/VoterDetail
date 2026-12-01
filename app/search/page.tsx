import Link from "next/link";
import { civicRepo } from "@/lib/db/repository";
import {
  Search,
  User,
  Building2,
  MapPin,
  Landmark,
  FileText,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
  Sparkles,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface SearchPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
  }>;
}

export default async function SearchPage({ searchParams }: SearchPageProps) {
  const { q = "", category = "all" } = await searchParams;
  const searchResults = civicRepo.globalSearch(q);

  const { politicians, parties, constituencies, offices, sources } = searchResults.categories;
  const total = searchResults.totalMatches;

  const SUGGESTED_QUERIES = [
    "Narendra Modi",
    "Rahul Gandhi",
    "Droupadi Murmu",
    "Arvind Kejriwal",
    "Varanasi",
    "Rae Bareli",
    "BJP",
    "INC",
    "Lok Sabha",
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="border-b border-slate-200 pb-6">
        <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
          Universal Civic Search
        </h1>
        <p className="mt-2 text-sm text-slate-600 max-w-2xl">
          Search across verified Indian public representatives, political parties, constituencies,
          constitutional offices, and official primary source records.
        </p>
      </div>

      {/* Search Input Bar */}
      <form method="GET" className="mt-6">
        <div className="relative rounded-2xl border border-slate-300 bg-white shadow-sm focus-within:border-navy-800 focus-within:ring-2 focus-within:ring-navy-800/20 transition">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4">
            <Search className="h-5 w-5 text-slate-400" />
          </div>
          <input
            type="text"
            name="q"
            defaultValue={q}
            placeholder="Search by politician, nickname (e.g. NaMo), party, constituency, office, or source..."
            className="w-full rounded-2xl py-4 pl-12 pr-32 text-base text-slate-900 placeholder-slate-400 focus:outline-none bg-transparent"
            autoFocus={!q}
          />
          <div className="absolute inset-y-2 right-2 flex items-center">
            <button
              type="submit"
              className="rounded-xl bg-navy-900 px-5 py-2 text-sm font-semibold text-white shadow hover:bg-navy-800 transition focus:outline-none"
            >
              Search
            </button>
          </div>
        </div>
      </form>

      {/* Suggested Queries */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-600 flex items-center gap-1">
          <Sparkles className="h-3.5 w-3.5 text-navy-700" />
          Suggested:
        </span>
        {SUGGESTED_QUERIES.map((sq) => (
          <Link
            key={sq}
            href={`/search?q=${encodeURIComponent(sq)}`}
            className="rounded-full border border-slate-200 bg-white px-3 py-1 text-slate-700 hover:border-navy-700 hover:text-navy-900 hover:bg-slate-50 transition"
          >
            {sq}
          </Link>
        ))}
      </div>

      {/* Main Results View */}
      {q.trim() ? (
        <div className="mt-8">
          {/* Result summary banner */}
          <div className="flex flex-wrap items-center justify-between border-b border-slate-200 pb-4 gap-2">
            <p className="text-sm font-medium text-slate-600">
              Found <strong className="text-navy-900 font-bold">{total}</strong> verified public record
              {total === 1 ? "" : "s"} matching &ldquo;<span className="text-navy-900 font-semibold">{q}</span>&rdquo;
            </p>

            {/* Category tabs */}
            <div className="flex flex-wrap items-center gap-1 text-xs">
              <Link
                href={`/search?q=${encodeURIComponent(q)}&category=all`}
                className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                  category === "all"
                    ? "bg-navy-900 text-white"
                    : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                }`}
              >
                All ({total})
              </Link>
              {politicians.length > 0 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q)}&category=politicians`}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    category === "politicians"
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Politicians ({politicians.length})
                </Link>
              )}
              {parties.length > 0 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q)}&category=parties`}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    category === "parties"
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Parties ({parties.length})
                </Link>
              )}
              {constituencies.length > 0 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q)}&category=constituencies`}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    category === "constituencies"
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Constituencies ({constituencies.length})
                </Link>
              )}
              {offices.length > 0 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q)}&category=offices`}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    category === "offices"
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Offices ({offices.length})
                </Link>
              )}
              {sources.length > 0 && (
                <Link
                  href={`/search?q=${encodeURIComponent(q)}&category=sources`}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    category === "sources"
                      ? "bg-navy-900 text-white"
                      : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  Sources ({sources.length})
                </Link>
              )}
            </div>
          </div>

          {/* If total === 0 */}
          {total === 0 ? (
            <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
              <Search className="mx-auto h-12 w-12 text-slate-300" />
              <h3 className="mt-4 text-lg font-bold text-navy-900">
                No verified public records match your query
              </h3>
              <p className="mt-2 text-sm text-slate-500 max-w-md mx-auto">
                NetaLens enforces a strict &ldquo;No Source &rarr; No Fact&rdquo; standard. Unverified, informal, or
                speculative claims are never included.
              </p>
              <div className="mt-6 flex justify-center gap-3">
                <Link
                  href="/politicians"
                  className="rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white shadow hover:bg-navy-800 transition"
                >
                  Browse Full Directory
                </Link>
                <Link
                  href="/search"
                  className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
                >
                  Clear Search
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-6 space-y-10">
              {/* Category 1: Politicians */}
              {(category === "all" || category === "politicians") && politicians.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                    <User className="h-5 w-5 text-navy-900" />
                    <h2 className="text-lg font-bold text-navy-900">Public Representatives ({politicians.length})</h2>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    {politicians.map((pol) => (
                      <Link
                        key={pol.id}
                        href={`/politicians/${pol.slug}`}
                        className="group flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-sm transition hover:border-navy-700 hover:shadow-md"
                      >
                        <div>
                          <div className="flex items-start justify-between gap-3">
                            <h3 className="text-base font-bold text-navy-900 group-hover:text-navy-700 transition">
                              {pol.displayName}
                            </h3>
                            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-800 border border-emerald-200">
                              <ShieldCheck className="h-3 w-3" />
                              Verified
                            </span>
                          </div>
                          <p className="mt-1 text-xs font-semibold text-navy-800">{pol.currentOffice}</p>
                          <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-slate-600">
                            <span className="flex items-center gap-1">
                              <Building2 className="h-3.5 w-3.5 text-slate-400" />
                              {pol.party}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-slate-400" />
                              {pol.constituency}, {pol.state}
                            </span>
                          </div>
                        </div>
                        <div className="mt-4 border-t border-slate-100 pt-3 flex items-center justify-between text-xs font-semibold text-navy-900 group-hover:text-navy-700">
                          <span>View Verified Profile & Evidence</span>
                          <ChevronRight className="h-4 w-4" />
                        </div>
                      </Link>
                    ))}
                  </div>
                </section>
              )}

              {/* Category 2: Political Parties */}
              {(category === "all" || category === "parties") && parties.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                    <Building2 className="h-5 w-5 text-navy-900" />
                    <h2 className="text-lg font-bold text-navy-900">Political Parties ({parties.length})</h2>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {parties.map((pty) => (
                      <div
                        key={pty.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="text-sm font-bold text-navy-900">{pty.name}</h3>
                          {pty.abbreviation && (
                            <span className="rounded bg-slate-100 px-2 py-0.5 text-xs font-bold text-slate-700">
                              {pty.abbreviation}
                            </span>
                          )}
                        </div>
                        {pty.officialIdentifier && (
                          <p className="mt-1 text-[11px] text-slate-500">ECI ID: {pty.officialIdentifier}</p>
                        )}
                        <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                          <Link
                            href={`/politicians?party=${encodeURIComponent(pty.abbreviation || pty.name)}`}
                            className="font-semibold text-navy-800 hover:underline"
                          >
                            View Candidates &rarr;
                          </Link>
                          {pty.websiteUrl && (
                            <a
                              href={pty.websiteUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] text-slate-400 hover:text-slate-600"
                            >
                              <span>Official Site</span>
                              <ExternalLink className="h-3 w-3" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Category 3: Constituencies */}
              {(category === "all" || category === "constituencies") && constituencies.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                    <MapPin className="h-5 w-5 text-navy-900" />
                    <h2 className="text-lg font-bold text-navy-900">Constituencies ({constituencies.length})</h2>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {constituencies.map((con) => (
                      <div
                        key={con.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <h3 className="text-sm font-bold text-navy-900">{con.name}</h3>
                        <p className="mt-1 text-xs text-slate-600">
                          State: <strong>{con.stateName || "Central"}</strong>
                        </p>
                        <p className="text-[11px] text-slate-500">Legislative Body: {con.house}</p>
                        <div className="mt-4 border-t border-slate-100 pt-3">
                          <Link
                            href={`/politicians?state=${encodeURIComponent(con.stateName || "")}`}
                            className="text-xs font-semibold text-navy-800 hover:underline"
                          >
                            Explore Representatives from {con.stateName || "Region"} &rarr;
                          </Link>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Category 4: Offices */}
              {(category === "all" || category === "offices") && offices.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                    <Landmark className="h-5 w-5 text-navy-900" />
                    <h2 className="text-lg font-bold text-navy-900">Constitutional Offices ({offices.length})</h2>
                  </div>
                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {offices.map((off) => (
                      <div
                        key={off.id}
                        className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                      >
                        <h3 className="text-sm font-bold text-navy-900">{off.name}</h3>
                        <span className="mt-1 inline-block rounded bg-navy-50 px-2 py-0.5 text-[11px] font-semibold text-navy-800">
                          Level: {off.level}
                        </span>
                      </div>
                    ))}
                  </div>
                </section>
              )}

              {/* Category 5: Sources */}
              {(category === "all" || category === "sources") && sources.length > 0 && (
                <section>
                  <div className="flex items-center gap-2 border-b border-slate-200 pb-3">
                    <FileText className="h-5 w-5 text-navy-900" />
                    <h2 className="text-lg font-bold text-navy-900">Official Evidence Sources ({sources.length})</h2>
                  </div>
                  <div className="mt-4 divide-y divide-slate-100 rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
                    {sources.map((src) => (
                      <div key={src.id} className="py-3 first:pt-1 last:pb-1">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <a
                              href={src.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="group inline-flex items-center gap-1.5 text-sm font-bold text-navy-900 hover:text-navy-700"
                            >
                              <span>{src.name}</span>
                              <ExternalLink className="h-3.5 w-3.5 text-slate-400 group-hover:text-navy-700" />
                            </a>
                            <p className="mt-0.5 text-xs text-slate-500">
                              Publisher: {src.publisher || "Official Government"} • Type: {src.sourceType}
                            </p>
                          </div>
                          <span className="rounded bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-800 border border-emerald-200">
                            Tier 1 Primary
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </section>
              )}
            </div>
          )}
        </div>
      ) : (
        /* Empty State (Initial Visit Guide) */
        <div className="mt-12 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-navy-50 text-navy-900">
            <Search className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-xl font-bold text-navy-900">Instant Search Across All Civic Data</h2>
          <p className="mt-2 text-sm text-slate-600 max-w-lg mx-auto">
            Type any candidate name, party acronym, state, constituency, or constitutional office above to
            view source-backed verification records.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link
              href="/search?q=Narendra+Modi"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-700 transition"
            >
              Search &ldquo;Narendra Modi&rdquo;
            </Link>
            <Link
              href="/search?q=Rahul+Gandhi"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-700 transition"
            >
              Search &ldquo;Rahul Gandhi&rdquo;
            </Link>
            <Link
              href="/search?q=Lok+Sabha"
              className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2 text-xs font-semibold text-slate-700 hover:border-navy-700 transition"
            >
              Search &ldquo;Lok Sabha&rdquo;
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
