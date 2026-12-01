import Link from "next/link";
import { civicRepo } from "@/lib/db/repository";
import { ComparisonSelector } from "@/components/comparison/ComparisonSelector";
import { ComparisonView } from "@/components/comparison/ComparisonView";
import { GitCompare, AlertCircle } from "lucide-react";

export const dynamic = "force-dynamic";

interface ComparePageProps {
  searchParams: Promise<{
    left?: string;
    right?: string;
  }>;
}

export default async function ComparePage({ searchParams }: ComparePageProps) {
  const { left, right } = await searchParams;
  const directory = civicRepo.searchPoliticians({ limit: 100 });

  const leftProfile = left ? civicRepo.getProfile(left) : null;
  const rightProfile = right ? civicRepo.getProfile(right) : null;

  const isSame = Boolean(leftProfile && rightProfile && leftProfile.id === rightProfile.id);
  const comparison =
    leftProfile && rightProfile && !isSame
      ? civicRepo.comparePoliticians(leftProfile.id, rightProfile.id)
      : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Page Header */}
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
          <GitCompare className="h-4 w-4 text-emerald-600" />
          <span>Neutral Public-Record Comparison</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          Compare Public Representatives
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Examine verified offices, election outcomes, Form 26 affidavit disclosures, education,
          and parliamentary participation side by side. NetaLens never assigns scores or declares a winner.
        </p>
      </div>

      {/* Selector */}
      <div className="mt-6">
        <ComparisonSelector
          candidates={directory.items}
          initialLeft={leftProfile?.slug || ""}
          initialRight={rightProfile?.slug || ""}
        />
      </div>

      {/* Quick Presets */}
      <div className="mt-4 flex flex-wrap items-center gap-2 text-xs text-slate-500">
        <span className="font-semibold text-slate-600">Example comparisons:</span>
        <Link
          href="/compare?left=narendra-modi&right=rahul-gandhi"
          className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 hover:border-navy-700 hover:text-navy-900 transition"
        >
          Narendra Modi vs Rahul Gandhi
        </Link>
        <Link
          href="/compare?left=narendra-modi&right=arvind-kejriwal"
          className="rounded-full border border-slate-200 bg-white px-3 py-1 font-medium text-slate-700 hover:border-navy-700 hover:text-navy-900 transition"
        >
          Narendra Modi vs Arvind Kejriwal
        </Link>
      </div>

      {/* Results / Empty / Error States */}
      <div className="mt-8">
        {isSame ? (
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span>Please choose two distinct representatives to compare their public records.</span>
          </div>
        ) : (left && !leftProfile) || (right && !rightProfile) ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-sm text-rose-900 flex items-center gap-3">
            <AlertCircle className="h-5 w-5 flex-shrink-0" />
            <span>One or both requested representatives could not be found in verified sources.</span>
          </div>
        ) : comparison ? (
          <ComparisonView comparison={comparison} />
        ) : (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
            <GitCompare className="mx-auto h-12 w-12 text-slate-300" />
            <h2 className="mt-4 text-lg font-bold text-navy-900">Select Two Representatives Above</h2>
            <p className="mt-2 mx-auto max-w-md text-sm text-slate-500">
              Choose Representative A and Representative B to inspect verified records, financial disclosures,
              and primary citations side by side.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
