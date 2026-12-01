"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { GitCompare, ArrowLeftRight } from "lucide-react";

export interface SelectorCandidate {
  id: string;
  slug: string;
  displayName: string;
  partyAbbreviation?: string;
  party: string;
  currentOffice: string;
}

interface ComparisonSelectorProps {
  candidates: SelectorCandidate[];
  initialLeft?: string;
  initialRight?: string;
}

export function ComparisonSelector({
  candidates,
  initialLeft = "",
  initialRight = "",
}: ComparisonSelectorProps) {
  const router = useRouter();
  const [left, setLeft] = useState(initialLeft);
  const [right, setRight] = useState(initialRight);
  const [validationError, setValidationError] = useState<string | null>(null);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!left || !right) {
      setValidationError("Please choose two public representatives to compare.");
      return;
    }
    if (left === right) {
      setValidationError("Please choose two distinct representatives.");
      return;
    }
    setValidationError(null);
    router.push(`/compare?left=${encodeURIComponent(left)}&right=${encodeURIComponent(right)}`);
  };

  const handleSwap = () => {
    setLeft(right);
    setRight(left);
    setValidationError(null);
    if (left && right && left !== right) {
      router.push(`/compare?left=${encodeURIComponent(right)}&right=${encodeURIComponent(left)}`);
    }
  };

  return (
    <form
      onSubmit={handleSubmit}
      className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
    >
      <div className="grid grid-cols-1 gap-4 md:grid-cols-11 md:items-end">
        <div className="md:col-span-4">
          <label htmlFor="compare-left" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Representative A
          </label>
          <select
            id="compare-left"
            value={left}
            onChange={(e) => {
              setLeft(e.target.value);
              setValidationError(null);
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700"
          >
            <option value="">Select first leader...</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.displayName} ({c.partyAbbreviation || c.party})
              </option>
            ))}
          </select>
        </div>

        <div className="flex justify-center md:col-span-1">
          <button
            type="button"
            onClick={handleSwap}
            title="Swap positions"
            aria-label="Swap left and right representatives"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-300 bg-slate-50 text-slate-700 hover:bg-slate-100 transition"
          >
            <ArrowLeftRight className="h-4 w-4" />
          </button>
        </div>

        <div className="md:col-span-4">
          <label htmlFor="compare-right" className="block text-xs font-bold uppercase tracking-wider text-slate-600">
            Representative B
          </label>
          <select
            id="compare-right"
            value={right}
            onChange={(e) => {
              setRight(e.target.value);
              setValidationError(null);
            }}
            className="mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2.5 text-sm text-slate-900 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700"
          >
            <option value="">Select second leader...</option>
            {candidates.map((c) => (
              <option key={c.id} value={c.slug}>
                {c.displayName} ({c.partyAbbreviation || c.party})
              </option>
            ))}
          </select>
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-navy-900 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 transition"
          >
            <GitCompare className="h-4 w-4 text-emerald-400" />
            <span>Compare</span>
          </button>
        </div>
      </div>

      {validationError && (
        <p className="mt-3 text-xs font-semibold text-rose-700" role="alert">
          {validationError}
        </p>
      )}
    </form>
  );
}
