"use client";

import React, { useState } from "react";
import {
  HelpCircle,
  Send,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Clock,
  Loader2,
  BookOpen,
} from "lucide-react";
import { AskAnswerPayload } from "@/lib/ai/types";

interface CivicAssistantProps {
  politicianId?: string;
  politicianName?: string;
  candidates?: Array<{ id: string; slug: string; displayName: string }>;
}

const SAMPLE_QUESTIONS = [
  "What assets and liabilities were declared in the 2024 affidavit?",
  "What pending legal cases were disclosed?",
  "What is their disclosed educational qualification?",
  "What is their latest election result and vote percentage?",
  "What is their parliamentary attendance record?",
];

export function CivicAssistant({
  politicianId,
  politicianName,
  candidates = [],
}: CivicAssistantProps) {
  const [selectedId, setSelectedId] = useState(politicianId || "");
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [response, setResponse] = useState<AskAnswerPayload | null>(null);

  const askQuestion = async (qText: string) => {
    const trimmed = qText.trim();
    if (trimmed.length < 3) {
      setErrorMsg("Please enter a question of at least 3 characters.");
      return;
    }

    setLoading(true);
    setErrorMsg(null);
    try {
      const res = await fetch("/api/v1/ask", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          politicianId: selectedId || undefined,
          question: trimmed,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.data) {
        setErrorMsg(json.error?.message || "Unable to verify question at this time.");
      } else {
        setResponse(json.data);
      }
    } catch {
      setErrorMsg("Network error querying verified public records.");
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await askQuestion(question);
  };

  return (
    <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between border-b border-slate-100 pb-4 gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="h-5 w-5 text-navy-900" />
          <h2 className="text-lg font-bold text-navy-900">
            Ask Verified Public Records
            {politicianName ? `: ${politicianName}` : ""}
          </h2>
        </div>
        <span className="text-[11px] font-semibold text-slate-500">
          Retrieval-Grounded • Citations Required
        </span>
      </div>

      <p className="mt-3 text-xs text-slate-600">
        Questions are answered strictly from verified ECI, Digital Sansad, and official government records
        stored in NetaLens. Unsupported claims are refused explicitly.
      </p>

      <form onSubmit={handleSubmit} className="mt-4 space-y-3">
        {!politicianId && candidates.length > 0 && (
          <div>
            <label htmlFor="ask-politician" className="block text-xs font-semibold text-slate-600">
              Select Representative (or name them directly in your question)
            </label>
            <select
              id="ask-politician"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
            >
              <option value="">Detect from question text...</option>
              {candidates.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.displayName}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={question}
            onChange={(e) => setQuestion(e.target.value)}
            placeholder={
              politicianName
                ? `Ask about ${politicianName}'s declared assets, cases, education, or elections...`
                : "e.g. What assets were declared by Rahul Gandhi in 2024?"
            }
            className="flex-1 rounded-lg border border-slate-300 px-3.5 py-2.5 text-xs text-slate-900 placeholder-slate-400 focus:border-navy-700 focus:outline-none focus:ring-1 focus:ring-navy-700"
          />
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-navy-900 px-4 py-2.5 text-xs font-semibold text-white shadow-sm hover:bg-navy-800 disabled:opacity-50 transition"
          >
            {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Send className="h-3.5 w-3.5" />}
            <span>Ask Sources</span>
          </button>
        </div>
      </form>

      {/* Sample Question Chips */}
      <div className="mt-3 flex flex-wrap gap-1.5">
        {SAMPLE_QUESTIONS.map((sq) => (
          <button
            key={sq}
            type="button"
            onClick={() => {
              setQuestion(sq);
              void askQuestion(sq);
            }}
            className="rounded-full border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] text-slate-700 hover:border-navy-700 hover:text-navy-900 transition"
          >
            {sq}
          </button>
        ))}
      </div>

      {errorMsg && (
        <div className="mt-4 rounded-lg border border-rose-200 bg-rose-50 p-3 text-xs font-semibold text-rose-800">
          {errorMsg}
        </div>
      )}

      {/* Grounded Response Display */}
      {response && (
        <div className="mt-5 rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                response.confidence === "supported"
                  ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                  : response.confidence === "conflicting_sources"
                  ? "bg-amber-50 text-amber-800 border border-amber-200"
                  : "bg-slate-200/70 text-slate-700 border border-slate-300"
              }`}
            >
              {response.confidence === "supported" ? (
                <>
                  <ShieldCheck className="h-3 w-3 text-emerald-600" />
                  Supported by Verified Sources
                </>
              ) : response.confidence === "conflicting_sources" ? (
                <>
                  <AlertTriangle className="h-3 w-3 text-amber-600" />
                  Conflicting / Pending Records Found
                </>
              ) : response.confidence === "refused_policy" ? (
                <>
                  <AlertTriangle className="h-3 w-3 text-slate-600" />
                  Non-Partisan &amp; Safety Guardrail
                </>
              ) : (
                <>
                  <HelpCircle className="h-3 w-3 text-slate-600" />
                  Insufficient Evidence / Clarification Needed
                </>
              )}
            </span>

            {response.freshnessNote && (
              <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                <Clock className="h-3 w-3" />
                {response.freshnessNote}
              </span>
            )}
          </div>

          <p className="text-sm leading-relaxed text-navy-900 font-medium">{response.answer}</p>

          {response.uncertaintyNote && (
            <p className="text-[11px] text-slate-600 bg-white rounded border border-slate-200 p-2.5">
              <strong>Uncertainty Note:</strong> {response.uncertaintyNote}
            </p>
          )}

          {response.conflicts && response.conflicts.length > 0 && (
            <div className="space-y-2 rounded-lg border border-amber-200 bg-amber-50/60 p-3 text-xs">
              <strong className="text-amber-900">Disputed / Conflicting Source Records:</strong>
              {response.conflicts.map((c) => (
                <div key={c.fieldName} className="space-y-1">
                  {c.entries.map((entry, idx) => (
                    <div key={idx} className="rounded bg-white p-2 border border-amber-100 text-[11px]">
                      <span className="font-bold text-navy-900">{entry.verificationStatus}:</span> {entry.value}{" "}
                      <span className="text-slate-500">({entry.sourceName}, {entry.sourceType})</span>
                    </div>
                  ))}
                </div>
              ))}
            </div>
          )}

          {response.citations.length > 0 && (
            <div className="border-t border-slate-200 pt-2.5">
              <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Evidence Citations
              </div>
              <div className="flex flex-wrap gap-2">
                {response.citations.map((cit) => (
                  <a
                    key={cit.sourceId}
                    href={cit.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-navy-800 hover:border-navy-700 hover:underline transition"
                  >
                    <span>{cit.label}</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </section>
  );
}
