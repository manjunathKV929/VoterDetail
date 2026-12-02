import Link from "next/link";
import { ShieldCheck, ExternalLink } from "lucide-react";

export function Footer() {
  return (
    <footer className="mt-auto border-t border-slate-200 bg-white text-slate-600">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
          <div className="md:col-span-2">
            <div className="flex items-center gap-2 text-navy-900">
              <ShieldCheck className="h-5 w-5 text-emerald-600" />
              <span className="text-lg font-bold">NetaLens</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-slate-600 max-w-md">
              A source-backed, non-partisan civic-information platform. Identify Indian political
              and public representatives, verify their public record across elections and affidavits,
              and understand public office data with strict source provenance.
            </p>
            <div className="mt-4 rounded-md border border-slate-200 bg-slate-50 p-3 text-xs text-slate-500">
              <strong className="font-semibold text-slate-700">Strict Neutrality Policy:</strong> NetaLens
              never endorses candidates, predicts elections, or declares which politician or party is &quot;better&quot;.
              Every fact is grounded in verified public disclosures.
            </div>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-navy-900">Platform</h4>
            <ul className="mt-3 space-y-2 text-sm">
              <li>
                <Link href="/identify" className="hover:text-navy-900 transition">
                  Photo Identification
                </Link>
              </li>
              <li>
                <Link href="/search" className="hover:text-navy-900 transition">
                  Search Politicians
                </Link>
              </li>
              <li>
                <Link href="/compare" className="hover:text-navy-900 transition">
                  Compare Leaders
                </Link>
              </li>
              <li>
                <Link href="/states" className="hover:text-navy-900 transition">
                  State Assemblies &amp; CMs
                </Link>
              </li>
              <li>
                <Link href="/ask" className="hover:text-navy-900 transition">
                  Ask Grounded AI
                </Link>
              </li>
              <li>
                <Link href="/sources" className="hover:text-navy-900 transition">
                  Data Sources & Hierarchy
                </Link>
              </li>
              <li>
                <Link href="/privacy" className="hover:text-navy-900 transition">
                  Privacy &amp; Governance
                </Link>
              </li>
            </ul>
          </div>

          <div>
            <h4 className="text-xs font-semibold uppercase tracking-wider text-navy-900">Authoritative Sources</h4>
            <ul className="mt-3 space-y-2 text-sm text-slate-500">
              <li className="flex items-center gap-1">
                <span>Election Commission of India</span>
              </li>
              <li className="flex items-center gap-1">
                <span>Digital Sansad (Parliament)</span>
              </li>
              <li className="flex items-center gap-1">
                <span>Official Gazettes & State Assemblies</span>
              </li>
              <li className="flex items-center gap-1">
                <span>data.gov.in Open Datasets</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 border-t border-slate-200 pt-6 flex flex-col sm:flex-row items-center justify-between text-xs text-slate-500 gap-4">
          <p>© {new Date().getFullYear()} NetaLens. Identify. Verify. Understand. Non-partisan civic tech.</p>
          <div className="flex items-center gap-6">
            <span>No Source → No Fact</span>
            <span>Probabilistic Image Matching</span>
            <span>Ephemeral Photo Retention</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
