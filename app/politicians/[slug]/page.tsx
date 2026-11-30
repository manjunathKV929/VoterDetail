import Link from "next/link";
import { notFound } from "next/navigation";
import { civicRepo } from "@/lib/db/repository";
import {
  ShieldCheck,
  Building2,
  MapPin,
  Calendar,
  FileText,
  ExternalLink,
  Award,
  Vote,
  GraduationCap,
  Scale,
  Clock,
  ArrowLeft,
  AlertCircle,
} from "lucide-react";

export const dynamic = "force-dynamic";

interface ProfilePageProps {
  params: Promise<{
    slug: string;
  }>;
}

export default async function PoliticianProfilePage({ params }: ProfilePageProps) {
  const { slug } = await params;
  const profile = civicRepo.getProfile(slug);

  if (!profile) {
    notFound();
  }

  // Formatting currency in Indian numbering system (Lakhs / Crores)
  const formatINR = (val?: number | string | null) => {
    if (val === undefined || val === null || val === "") return "Not disclosed in records";
    const num = typeof val === "string" ? parseFloat(val) : val;
    if (isNaN(num)) return "Not disclosed in records";
    if (num >= 10000000) {
      return `₹${(num / 10000000).toFixed(2)} Crore`;
    }
    if (num >= 100000) {
      return `₹${(num / 100000).toFixed(2)} Lakh`;
    }
    return `₹${num.toLocaleString("en-IN")}`;
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Back button */}
      <div className="mb-6">
        <Link
          href="/politicians"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-navy-900 transition"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to Directory</span>
        </Link>
      </div>

      {/* Profile Header Card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-6">
          <div className="flex items-start gap-5">
            {/* Avatar / Portrait placeholder */}
            <div className="flex h-20 w-20 flex-shrink-0 items-center justify-center rounded-xl bg-navy-900 text-2xl font-bold text-white shadow-md">
              {profile.displayName
                .split(" ")
                .map((n) => n[0])
                .slice(0, 2)
                .join("")}
            </div>

            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-navy-900">
                  {profile.displayName}
                </h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                    profile.verification.status === "VERIFIED"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-amber-50 text-amber-800 border border-amber-200"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {profile.verification.status === "VERIFIED" ? "Verified Records" : "Review Pending"}
                </span>
              </div>

              {profile.name !== profile.displayName && (
                <p className="text-xs font-medium text-slate-500 mt-0.5">
                  Official Record Name: {profile.name}
                </p>
              )}

              <p className="mt-2 text-base font-semibold text-navy-800">
                {profile.currentOffice}
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-600">
                <div className="flex items-center gap-1.5">
                  <Building2 className="h-4 w-4 text-slate-400" />
                  <span><strong>Party:</strong> {profile.party}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <MapPin className="h-4 w-4 text-slate-400" />
                  <span><strong>Constituency:</strong> {profile.constituency}, {profile.state}</span>
                </div>
                {profile.house && (
                  <div className="flex items-center gap-1.5">
                    <Award className="h-4 w-4 text-slate-400" />
                    <span><strong>House:</strong> {profile.house}</span>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:items-end justify-between border-t border-slate-100 pt-4 sm:border-0 sm:pt-0">
            <div className="flex items-center gap-1.5 text-xs text-slate-500">
              <Clock className="h-3.5 w-3.5" />
              <span>Last Verified: {new Date(profile.verification.lastVerifiedAt).toLocaleDateString()}</span>
            </div>
            <div className="mt-3 inline-flex items-center gap-2">
              <Link
                href={`/compare?left=${profile.id}`}
                className="rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
              >
                Compare with Another Leader
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content Grid */}
      <div className="mt-8 grid grid-cols-1 gap-8 lg:grid-cols-3">
        {/* Left Column: Disclosures & Elections */}
        <div className="space-y-8 lg:col-span-2">
          {/* Public Disclosures / Affidavit Section */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Scale className="h-5 w-5 text-navy-900" />
                <h2 className="text-lg font-bold text-navy-900">Sworn Public Disclosures</h2>
              </div>
              <span className="text-xs text-slate-500">Source: Official ECI Affidavits</span>
            </div>

            <div className="mt-4 rounded-md border border-slate-100 bg-slate-50 p-3 text-xs text-slate-600">
              <strong>Context Note:</strong> Assets and liabilities represent values sworn in candidate nomination affidavits
              under the Representation of the People Act, 1951. Declared assets are not independent audited evaluations of net worth.
            </div>

            {profile.affidavits.length > 0 ? (
              <div className="mt-6 space-y-6">
                {profile.affidavits.map((affidavit) => (
                  <div key={affidavit.id} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                      <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Declared Assets
                        </span>
                        <div className="mt-1 text-2xl font-bold text-navy-900">
                          {formatINR(affidavit.declaredAssets)}
                        </div>
                        <span className="text-[11px] text-slate-400">Election Year {affidavit.electionYear || 2024}</span>
                      </div>

                      <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Declared Liabilities
                        </span>
                        <div className="mt-1 text-2xl font-bold text-navy-900">
                          {formatINR(affidavit.declaredLiabilities)}
                        </div>
                        <span className="text-[11px] text-slate-400">Election Year {affidavit.electionYear || 2024}</span>
                      </div>
                    </div>

                    {/* Education disclosure */}
                    {affidavit.education && (
                      <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
                          <GraduationCap className="h-4 w-4 text-slate-400" />
                          <span>Disclosed Educational Qualification</span>
                        </div>
                        <p className="mt-1.5 text-sm font-medium text-slate-800">{affidavit.education}</p>
                      </div>
                    )}

                    {/* Legal Disclosures (Neutral terminology) */}
                    {affidavit.disclosures && affidavit.disclosures.length > 0 && (
                      <div className="rounded-lg border border-slate-200 bg-white p-4">
                        <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                          Judicial & Criminal Case Disclosures (Affidavit Item 5)
                        </span>

                        <div className="mt-3 grid grid-cols-2 gap-4">
                          <div className="rounded-md bg-slate-50 p-3">
                            <span className="text-xs text-slate-500">Pending Cases Disclosed</span>
                            <div className="text-xl font-bold text-navy-900">
                              {affidavit.disclosures[0].pendingCases ?? 0}
                            </div>
                            <span className="text-[10px] text-slate-400">Matter pending trial/inquiry</span>
                          </div>
                          <div className="rounded-md bg-slate-50 p-3">
                            <span className="text-xs text-slate-500">Convictions Disclosed</span>
                            <div className="text-xl font-bold text-navy-900">
                              {affidavit.disclosures[0].convictions ?? 0}
                            </div>
                            <span className="text-[10px] text-slate-400">Court convictions</span>
                          </div>
                        </div>

                        {affidavit.disclosures[0].notes && (
                          <p className="mt-3 text-xs leading-relaxed text-slate-600 bg-slate-50 p-2.5 rounded border border-slate-100">
                            <strong>Affidavit Notes:</strong> {affidavit.disclosures[0].notes}
                          </p>
                        )}
                      </div>
                    )}

                    {affidavit.sourceUrl && (
                      <div className="text-right">
                        <a
                          href={affidavit.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs font-medium text-navy-800 hover:underline"
                        >
                          <span>View Official Affidavit Source ({affidavit.sourceName})</span>
                          <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">No affidavit disclosures available in verified sources.</p>
            )}
          </section>

          {/* Election History Section */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <Vote className="h-5 w-5 text-navy-900" />
                <h2 className="text-lg font-bold text-navy-900">Election Outcomes & Results</h2>
              </div>
              <span className="text-xs text-slate-500">Official ECI Return of Election</span>
            </div>

            {profile.elections.length > 0 ? (
              <div className="mt-6 space-y-4">
                {profile.elections.map((result) => (
                  <div key={result.id} className="rounded-lg border border-slate-200 p-4">
                    <div className="flex items-center justify-between">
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
                        {result.result}
                      </span>
                    </div>

                    <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-3 text-xs text-slate-600">
                      <div>
                        <span className="text-slate-400">Total Votes:</span>
                        <div className="font-semibold text-slate-800">
                          {result.votes ? Number(result.votes).toLocaleString("en-IN") : "N/A"}
                        </div>
                      </div>
                      <div>
                        <span className="text-slate-400">Vote Percentage:</span>
                        <div className="font-semibold text-slate-800">{result.votePercentage}%</div>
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
                          className="inline-flex items-center gap-1 text-[11px] text-navy-800 hover:underline"
                        >
                          <span>ECI Source Document</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="mt-4 text-xs text-slate-500">No verified election results recorded.</p>
            )}
          </section>
        </div>

        {/* Right Column: Timeline & Sources */}
        <div className="space-y-8">
          {/* Political Timeline */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-4">
              <Calendar className="h-5 w-5 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Political Timeline</h2>
            </div>

            <div className="mt-6 flow-root">
              <ul className="-mb-8">
                {profile.terms.map((term, idx) => (
                  <li key={term.id}>
                    <div className="relative pb-8">
                      {idx !== profile.terms.length - 1 && (
                        <span
                          className="absolute left-3 top-3 -ml-px h-full w-0.5 bg-slate-200"
                          aria-hidden="true"
                        />
                      )}
                      <div className="relative flex items-start space-x-3">
                        <div className="flex h-6 w-6 items-center justify-center rounded-full bg-navy-900 text-white">
                          <span className="h-2 w-2 rounded-full bg-emerald-400" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-bold text-navy-900">{term.officeName}</p>
                          <p className="text-xs text-slate-500 mt-0.5">
                            {term.startDate} – {term.endDate || "Present"}
                          </p>
                          {term.partyName && (
                            <p className="text-xs text-slate-600 mt-0.5">
                              Representing: {term.partyName}
                            </p>
                          )}
                          {term.sourceUrl && (
                            <a
                              href={term.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="mt-1.5 inline-flex items-center gap-1 text-[10px] text-slate-500 hover:text-navy-900"
                            >
                              <span>{term.sourceName}</span>
                              <ExternalLink className="h-2.5 w-2.5" />
                            </a>
                          )}
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Source Provenance Registry */}
          <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="h-5 w-5 text-navy-900" />
                <h2 className="text-base font-bold text-navy-900">Verified Evidence Sources</h2>
              </div>
              <span className="text-xs font-semibold text-emerald-700">{profile.sources.length} Sources</span>
            </div>

            <div className="mt-4 divide-y divide-slate-100">
              {profile.sources.map((src) => (
                <div key={src.id} className="py-3 text-xs">
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="group flex items-start justify-between font-semibold text-navy-900 hover:text-navy-700"
                  >
                    <span>{src.name}</span>
                    <ExternalLink className="h-3 w-3 text-slate-400 group-hover:text-navy-700 flex-shrink-0 mt-0.5" />
                  </a>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Publisher: {src.publisher || "Government of India"}
                  </p>
                  <p className="text-[10px] text-slate-400">
                    Retrieved: {new Date(src.retrievedAt).toLocaleDateString()}
                  </p>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <Link
                href={`/api/v1/politicians/${profile.id}/sources`}
                target="_blank"
                className="text-[11px] font-semibold text-navy-800 hover:underline"
              >
                Inspect Provenance JSON
              </Link>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
