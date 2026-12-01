import { civicRepo } from "@/lib/db/repository";
import { CivicAssistant } from "@/components/ai/CivicAssistant";
import { BookOpen } from "lucide-react";

export const dynamic = "force-dynamic";

export default function AskPage() {
  const candidates = civicRepo.searchPoliticians({ limit: 100 }).items;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
          <BookOpen className="h-4 w-4 text-emerald-600" />
          <span>Source-Grounded Civic Assistant</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          Ask Verified Public Records
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Query election results, sworn Form 26 asset and legal disclosures, education records, and
          parliamentary participation—grounded exclusively in indexed official records with mandatory citations.
        </p>
      </div>

      <div className="mt-8">
        <CivicAssistant candidates={candidates} />
      </div>
    </div>
  );
}
