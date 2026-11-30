import Link from "next/link";
import {
  Camera,
  Search,
  GitCompare,
  ShieldCheck,
  FileCheck,
  Scale,
  ExternalLink,
  CheckCircle2,
  AlertCircle,
  HelpCircle,
} from "lucide-react";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative border-b border-slate-200 bg-white py-16 sm:py-24">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50 px-3.5 py-1 text-xs font-medium text-navy-800 mb-6">
              <span className="flex h-2 w-2 rounded-full bg-emerald-600"></span>
              Non-Partisan Civic Information Platform
            </div>

            <h1 className="text-4xl font-extrabold tracking-tight text-navy-900 sm:text-5xl lg:text-6xl">
              Know Who You&apos;re Looking At.
            </h1>

            <p className="mt-4 text-xl font-medium tracking-tight text-slate-700 sm:text-2xl">
              Identify. Verify. Understand.
            </p>

            <p className="mt-6 text-base leading-relaxed text-slate-600 sm:text-lg">
              Explore Indian political and public representatives through verified public records.
              Examine election outcomes, sworn affidavits, declared assets, and disclosed cases—grounded
              strictly in official government sources with complete provenance.
            </p>

            {/* Primary Action Buttons */}
            <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
              <Link
                href="/identify"
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-3.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 focus:outline-none focus:ring-2 focus:ring-navy-700 focus:ring-offset-2 transition"
              >
                <Camera className="h-5 w-5 text-emerald-400" />
                Identify a Leader
              </Link>

              <Link
                href="/search"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy-700 focus:ring-offset-2 transition"
              >
                <Search className="h-5 w-5 text-slate-600" />
                Search Politicians
              </Link>

              <Link
                href="/compare"
                className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-6 py-3.5 text-sm font-semibold text-slate-800 shadow-sm hover:bg-slate-50 focus:outline-none focus:ring-2 focus:ring-navy-700 focus:ring-offset-2 transition"
              >
                <GitCompare className="h-5 w-5 text-slate-600" />
                Compare Leaders
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Core Principles: Evidence Before Inference */}
      <section className="py-16 sm:py-20 bg-slate-50">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto mb-12">
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Public Records + Source Verification + Evidence
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              NetaLens is not an AI-generated encyclopedia. Every important factual record requires
              verifiable provenance.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {/* Card 1 */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700 mb-4">
                <FileCheck className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900">Source Provenance First</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Golden Rule: <strong>No Source → No Fact</strong>. Each disclosure links to the official ECI affidavit,
                Digital Sansad portal, or state gazette from which it was extracted, including retrieval timestamps.
              </p>
            </div>

            {/* Card 2 */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-navy-50 text-navy-800 mb-4">
                <Scale className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900">Strict Non-Partisanship</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                NetaLens never generates politician rankings, vote endorsements, or &quot;winner&quot; declarations.
                Comparisons show neutral, structured metrics side-by-side so citizens make their own judgments.
              </p>
            </div>

            {/* Card 3 */}
            <div className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-amber-50 text-amber-700 mb-4">
                <Camera className="h-6 w-6" />
              </div>
              <h3 className="text-lg font-bold text-navy-900">Probabilistic Identification</h3>
              <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                Photo matching searches approved public reference corpora and reports <em>&quot;Possible Match&quot;</em> with
                transparent confidence indicators. User uploads are processed ephemerally and never permanently stored.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Authoritative Source Hierarchy */}
      <section className="py-16 bg-white border-t border-slate-200">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl">
            <h2 className="text-2xl font-bold tracking-tight text-navy-900 sm:text-3xl">
              Data Source Authority Hierarchy
            </h2>
            <p className="mt-3 text-slate-600 text-sm sm:text-base">
              Information reliability depends on origin. We apply strict priority tiers to resolve conflicting records:
            </p>
          </div>

          <div className="mt-8 space-y-4">
            <div className="flex items-start gap-4 rounded-lg border border-emerald-200 bg-emerald-50/50 p-4">
              <div className="rounded-full bg-emerald-100 p-2 text-emerald-700 mt-0.5">
                <CheckCircle2 className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">Tier 1 — Authoritative Official Sources</span>
                <p className="mt-1 text-sm text-slate-700">
                  Election Commission of India (ECI), Digital Sansad (Parliament of India), Prime Minister&apos;s Office (PMO),
                  State Legislatures, Official Gazettes, and data.gov.in. Primary authority for all official records.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="rounded-full bg-slate-100 p-2 text-slate-700 mt-0.5">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-slate-800">Tier 2 — Established Civic & Election Research Datasets</span>
                <p className="mt-1 text-sm text-slate-700">
                  Recognized election research organizations and statistical databases used strictly for cross-validation and enrichment.
                  Never overrides Tier 1 without explicit manual review.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-4 rounded-lg border border-slate-200 bg-white p-4">
              <div className="rounded-full bg-amber-100 p-2 text-amber-700 mt-0.5">
                <AlertCircle className="h-5 w-5" />
              </div>
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-amber-800">Tier 3 — Reputable Journalistic Reporting</span>
                <p className="mt-1 text-sm text-slate-700">
                  Established media for contextual timeline and historical background. Always cited with publication dates.
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
