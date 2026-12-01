import { civicRepo } from "@/lib/db/repository";
import { IdentifyFlow } from "@/components/identify/IdentifyFlow";
import { Camera } from "lucide-react";

export const dynamic = "force-dynamic";

export default function IdentifyPage() {
  const states = civicRepo.getAllStates();

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8">
      <div className="border-b border-slate-200 pb-6">
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-navy-800">
          <Camera className="h-4 w-4 text-emerald-600" />
          <span>Visual Candidate Lookup</span>
        </div>
        <h1 className="mt-2 text-3xl font-extrabold tracking-tight text-navy-900">
          Identify a Public Representative
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-slate-600">
          Upload a public photograph to surface possible matches against NetaLens&apos;s approved official
          portrait corpus and immediately inspect verified ECI, Sansad, and Assembly records.
        </p>
      </div>

      <div className="mt-8">
        <IdentifyFlow states={states} />
      </div>
    </div>
  );
}
