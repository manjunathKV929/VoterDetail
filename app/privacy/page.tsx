import Link from "next/link";
import { ShieldCheck, Trash2, Lock, Scale, FileCheck } from "lucide-react";

export default function PrivacyAndSecurityPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
          <Lock className="h-4 w-4 text-emerald-600" />
          <span>Privacy, Security &amp; Civic Governance</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          Privacy Policy &amp; Data Handling Standards
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          How NetaLens protects user privacy during photo lookups, enforces strict public-record provenance,
          and maintains non-partisan neutrality.
        </p>
      </div>

      <div className="mt-8 space-y-6">
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900">
            <Trash2 className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-bold">1. Ephemeral Photo Retention Policy</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Photographs uploaded to the <Link href="/identify" className="font-semibold text-navy-800 hover:underline">Identify</Link> flow
            are held exclusively in temporary memory/storage with a maximum 5-minute TTL and are automatically deleted immediately after
            face feature extraction completes. NetaLens does not build a permanent database of user-uploaded photographs or private faces.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900">
            <ShieldCheck className="h-5 w-5 text-navy-800" />
            <h2 className="text-lg font-bold">2. Probabilistic Matching &amp; Non-Inference</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Visual similarity matching compares detected faces solely against an approved registry of official public portraits
            (such as Digital Sansad, PMO, President&apos;s Secretariat, and Assembly portals). Similarity scores are uncalibrated
            visual comparisons and never prove identity. NetaLens never infers religion, caste, political ideology, criminality,
            health, or protected traits from any photograph.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900">
            <FileCheck className="h-5 w-5 text-navy-800" />
            <h2 className="text-lg font-bold">3. Public-Record Provenance &amp; Neutrality</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            NetaLens operates strictly on a <strong>&ldquo;No Source &rarr; No Fact&rdquo;</strong> policy backed primarily by official
            Tier 1 sources (Election Commission of India, Parliament / Digital Sansad, and Government portals). Financial figures reflect
            candidate-sworn Form 26 declarations rather than audited wealth, and disclosed pending legal cases are sub judice matters rather
            than convictions.
          </p>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center gap-2 text-navy-900">
            <Scale className="h-5 w-5 text-navy-800" />
            <h2 className="text-lg font-bold">4. Data Collection &amp; Security Controls</h2>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            NetaLens collects no unrelated personal profiling data. Public API traffic is protected by transport encryption,
            HTTP security headers (`CSP`, `X-Frame-Options`, `nosniff`), rate limiting, SSRF domain allow-listing, and immutable audit logs for
            all editorial verification decisions.
          </p>
        </section>
      </div>
    </div>
  );
}
