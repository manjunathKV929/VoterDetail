"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  Camera,
  Upload,
  ShieldAlert,
  ShieldCheck,
  AlertTriangle,
  ExternalLink,
  Trash2,
  Loader2,
  UserCheck,
  HelpCircle,
  GitCompare,
  ArrowRight,
} from "lucide-react";
import { IdentificationJobResultPayload } from "@/lib/identify/types";

interface IdentifyFlowProps {
  states: Array<{ id: string; name: string; code: string }>;
}

/**
 * Generates a valid minimal 1x1 PNG binary with an embedded scenario suffix for controlled
 * UI evaluation of single-face, group-photo, low-quality, and no-face flows.
 */
function buildSamplePngFile(filename: string, marker: string): File {
  const minimalPngHeader = new Uint8Array([
    0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    0x00, 0x00, 0x00, 0x0d, 0x49, 0x48, 0x44, 0x52,
    0x00, 0x00, 0x00, 0x01, 0x00, 0x00, 0x00, 0x01,
    0x08, 0x06, 0x00, 0x00, 0x00, 0x1f, 0x15, 0xc4, 0x89,
    0x00, 0x00, 0x00, 0x0a, 0x49, 0x44, 0x41, 0x54,
    0x78, 0x9c, 0x63, 0x00, 0x01, 0x00, 0x00, 0x05, 0x00, 0x01,
    0x0d, 0x0a, 0x2d, 0xb4,
    0x00, 0x00, 0x00, 0x00, 0x49, 0x45, 0x4e, 0x44, 0xae, 0x42, 0x60, 0x82,
  ]);
  const markerBytes = new TextEncoder().encode(` ${marker}`);
  const combined = new Uint8Array(minimalPngHeader.length + markerBytes.length);
  combined.set(minimalPngHeader, 0);
  combined.set(markerBytes, minimalPngHeader.length);
  return new File([combined], filename, { type: "image/png" });
}

export function IdentifyFlow({ states }: IdentifyFlowProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [stateHint, setStateHint] = useState("");
  const [houseHint, setHouseHint] = useState("");
  const [step, setStep] = useState<"upload" | "processing" | "results">("upload");
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [jobResult, setJobResult] = useState<IdentificationJobResultPayload | null>(null);

  const runIdentification = async (fileToUpload: File) => {
    setErrorMsg(null);
    setStep("processing");
    setJobResult(null);

    try {
      const formData = new FormData();
      formData.append("image", fileToUpload);
      if (stateHint) formData.append("state", stateHint);
      if (houseHint) formData.append("house", houseHint);

      const postRes = await fetch("/api/v1/identify", {
        method: "POST",
        body: formData,
      });
      const postJson = await postRes.json();

      if (!postRes.ok || !postJson.data?.jobId) {
        setErrorMsg(postJson.error?.message || "Failed to accept uploaded photo.");
        setStep("upload");
        return;
      }

      const jobId = postJson.data.jobId;
      const getRes = await fetch(`/api/v1/identify/${encodeURIComponent(jobId)}`);
      const getJson = await getRes.json();

      if (!getRes.ok || !getJson.data) {
        setErrorMsg(getJson.error?.message || "Identification processing failed.");
        setStep("upload");
        return;
      }

      setJobResult(getJson.data);
      setStep("results");
    } catch {
      setErrorMsg("Network or server error while processing photograph.");
      setStep("upload");
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedFile) {
      setErrorMsg("Please select a JPEG, PNG, or WebP photograph first.");
      return;
    }
    await runIdentification(selectedFile);
  };

  const handleSampleScenario = async (filename: string, marker: string) => {
    const sample = buildSamplePngFile(filename, marker);
    setSelectedFile(sample);
    await runIdentification(sample);
  };

  return (
    <div className="space-y-8">
      {/* Three-Step Stepper Indicator (DESIGN.md §9) */}
      <div className="grid grid-cols-3 gap-3 rounded-xl border border-slate-200 bg-white p-4 text-xs shadow-sm">
        <div className={`flex items-center gap-2 font-semibold ${step === "upload" ? "text-navy-900" : "text-slate-500"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${step === "upload" ? "bg-navy-900 text-white" : "bg-emerald-100 text-emerald-800"}`}>
            1
          </span>
          <span>Upload Public Photo</span>
        </div>
        <div className={`flex items-center gap-2 font-semibold ${step === "processing" ? "text-navy-900" : "text-slate-500"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${step === "processing" ? "bg-navy-900 text-white" : step === "results" ? "bg-emerald-100 text-emerald-800" : "bg-slate-100 text-slate-600"}`}>
            2
          </span>
          <span>Detect Faces &amp; Match</span>
        </div>
        <div className={`flex items-center gap-2 font-semibold ${step === "results" ? "text-navy-900" : "text-slate-500"}`}>
          <span className={`flex h-6 w-6 items-center justify-center rounded-full text-[11px] font-bold ${step === "results" ? "bg-navy-900 text-white" : "bg-slate-100 text-slate-600"}`}>
            3
          </span>
          <span>Possible Matches &amp; Evidence</span>
        </div>
      </div>

      {/* Mandatory Probabilistic & Privacy Notice */}
      <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 flex items-start gap-3">
        <ShieldAlert className="h-5 w-5 text-amber-700 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p>
            <strong>Probabilistic Matching Only:</strong> Automated facial matching surfaces <em>possible matches</em> against
            approved official reference portraits. Similarity scores are not proof of identity and are never represented as
            certainty. NetaLens never infers religion, caste, ideology, health, or personal traits from photographs.
          </p>
          <p className="text-amber-800 flex items-center gap-1.5">
            <Trash2 className="h-3.5 w-3.5" />
            <span>
              <strong>Ephemeral Privacy Policy:</strong> Uploaded photos are deleted automatically immediately after matching.
            </span>
          </p>
        </div>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-semibold text-rose-800 flex items-center gap-2.5" role="alert">
          <AlertTriangle className="h-4 w-4 flex-shrink-0" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Upload Form */}
      {step === "upload" && (
        <div className="space-y-6">
          <form onSubmit={handleSubmit} className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8 shadow-sm space-y-6">
            <div>
              <label htmlFor="photo-upload" className="block text-sm font-bold text-navy-900">
                Select a Public Photograph (JPEG, PNG, or WebP, max 5 MB)
              </label>
              <div className="mt-3 flex flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-8 text-center hover:border-navy-700 transition">
                <Camera className="h-10 w-10 text-slate-400" />
                <p className="mt-2 text-sm font-semibold text-slate-700">
                  {selectedFile ? selectedFile.name : "Choose a photograph of a public event or leader"}
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Magic-byte validated • Path-safe • Automatically purged after matching
                </p>
                <input
                  id="photo-upload"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={(e) => {
                    setSelectedFile(e.target.files?.[0] || null);
                    setErrorMsg(null);
                  }}
                  className="mt-4 text-xs text-slate-600 file:mr-4 file:rounded-lg file:border-0 file:bg-navy-900 file:px-4 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-navy-800"
                />
              </div>
            </div>

            {/* Optional Metadata Cross-check Hints */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 border-t border-slate-100 pt-5">
              <div>
                <label htmlFor="state-hint" className="block text-xs font-semibold text-slate-600">
                  Optional State Context (for metadata cross-check)
                </label>
                <select
                  id="state-hint"
                  value={stateHint}
                  onChange={(e) => setStateHint(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
                >
                  <option value="">No state hint</option>
                  {states.map((s) => (
                    <option key={s.id} value={s.name}>
                      {s.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="house-hint" className="block text-xs font-semibold text-slate-600">
                  Optional Legislative Body Hint
                </label>
                <select
                  id="house-hint"
                  value={houseHint}
                  onChange={(e) => setHouseHint(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
                >
                  <option value="">No legislative body hint</option>
                  <option value="Lok Sabha">Lok Sabha</option>
                  <option value="Delhi Legislative Assembly">Delhi Legislative Assembly</option>
                </select>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-6 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-navy-800 transition"
              >
                <Upload className="h-4 w-4 text-emerald-400" />
                <span>Analyze Photo &amp; Find Possible Matches</span>
              </button>
            </div>
          </form>

          {/* Controlled Sample Scenarios for Demonstration & QA */}
          <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Controlled Evaluation Samples (Demonstrates All Identification &amp; Abstention States)
            </h2>
            <div className="mt-3 flex flex-wrap gap-2.5">
              <button
                type="button"
                onClick={() => handleSampleScenario("sample-portrait.png", "nl_subject:narendra-modi")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition"
              >
                Single Portrait (Possible Match)
              </button>
              <button
                type="button"
                onClick={() => handleSampleScenario("group-event.png", "nl_scenario:group_parliament")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-navy-900 hover:bg-slate-100 transition"
              >
                Group Photo (Multi-Face + Bystander Abstention)
              </button>
              <button
                type="button"
                onClick={() => handleSampleScenario("blurry-image.png", "nl_scenario:low_quality")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                Low-Quality Image
              </button>
              <button
                type="button"
                onClick={() => handleSampleScenario("landscape-no-face.png", "nl_scenario:no_face")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 transition"
              >
                No Face Detected
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Processing Step */}
      {step === "processing" && (
        <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center shadow-sm">
          <Loader2 className="mx-auto h-10 w-10 animate-spin text-navy-900" />
          <h2 className="mt-4 text-lg font-bold text-navy-900">Detecting Faces &amp; Checking Official Registry...</h2>
          <p className="mt-2 text-xs text-slate-500">
            Comparing extracted features only against approved public reference portraits. Temporary upload will be deleted immediately.
          </p>
        </div>
      )}

      {/* Results Step */}
      {step === "results" && jobResult && (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-sm font-bold text-navy-900">
                  Identification Job Complete
                </span>
                {jobResult.imageDeleted && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-800">
                    <Trash2 className="h-3 w-3" />
                    Uploaded Photo Deleted
                  </span>
                )}
              </div>
              <p className="mt-1 text-xs text-slate-500">
                Job ID: <code className="bg-slate-100 px-1 py-0.5 rounded">{jobResult.jobId}</code> • Detected {jobResult.faces.length} face(s)
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setStep("upload");
                setSelectedFile(null);
                setJobResult(null);
              }}
              className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition"
            >
              Upload Another Photo
            </button>
          </div>

          {jobResult.faces.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center shadow-sm">
              <HelpCircle className="mx-auto h-10 w-10 text-slate-400" />
              <h3 className="mt-3 text-base font-bold text-navy-900">
                No Faces Detected in Photograph
              </h3>
              <p className="mt-1 text-xs text-slate-500 max-w-md mx-auto">
                No human faces met detection requirements in this upload. Please try a clearer front-facing public photograph.
              </p>
            </div>
          ) : (
            <div className="space-y-5">
              {jobResult.faces.map((face, idx) => (
                <div
                  key={face.faceId}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-navy-900 px-2.5 py-0.5 text-xs font-bold text-white">
                        Person {idx + 1} ({face.faceId})
                      </span>
                      <span className="text-xs text-slate-500">
                        Quality: <strong className="text-slate-700">{face.quality === "clear" ? "Clear" : "Low Quality"}</strong>
                      </span>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                        face.status === "possible_match"
                          ? "bg-amber-50 text-amber-800 border border-amber-200"
                          : "bg-slate-100 text-slate-700 border border-slate-200"
                      }`}
                    >
                      {face.status === "possible_match" ? (
                        <>
                          <UserCheck className="h-3.5 w-3.5" />
                          Possible Match
                        </>
                      ) : face.status === "low_quality" ? (
                        "Low Quality Image — Abstained"
                      ) : (
                        "No Confident Match Found"
                      )}
                    </span>
                  </div>

                  <p className="mt-3 text-xs text-slate-600">{face.notice}</p>

                  {face.matches.length > 0 && (
                    <div className="mt-4 space-y-4">
                      {face.matches.map((match) => (
                        <div
                          key={match.politicianId}
                          className="rounded-xl border border-slate-200 bg-slate-50/70 p-4"
                        >
                          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold uppercase text-amber-900">
                                  Possible Match
                                </span>
                                <h4 className="text-base font-extrabold text-navy-900">
                                  {match.displayName}
                                </h4>
                              </div>
                              <p className="mt-1 text-xs font-semibold text-navy-800">
                                {match.currentOffice} • {match.party}
                              </p>
                              <p className="mt-0.5 text-xs text-slate-600">
                                {match.constituency}, {match.state}
                              </p>
                              <p className="mt-1 text-[11px] text-slate-500">
                                <strong>Metadata Cross-Check:</strong> {match.metadataCrossCheck}
                              </p>
                            </div>

                            <div className="sm:text-right flex-shrink-0">
                              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                                Visual Similarity Index
                              </div>
                              <div className="text-lg font-black text-navy-900">
                                {match.similarity.toFixed(2)} <span className="text-xs font-normal text-slate-500">/ 1.00</span>
                              </div>
                              <div className="text-[10px] text-slate-400">Uncalibrated cosine score (not probability)</div>
                            </div>
                          </div>

                          <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200/80 pt-3 text-xs">
                            <div className="flex items-center gap-3">
                              <Link
                                href={`/politicians/${match.slug}`}
                                className="inline-flex items-center gap-1 font-bold text-navy-900 hover:underline"
                              >
                                <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                                <span>Verify Evidence &amp; Public Records</span>
                                <ArrowRight className="h-3.5 w-3.5" />
                              </Link>
                              <Link
                                href={`/compare?left=${match.slug}`}
                                className="inline-flex items-center gap-1 font-semibold text-slate-600 hover:text-navy-900"
                              >
                                <GitCompare className="h-3.5 w-3.5" />
                                <span>Compare</span>
                              </Link>
                            </div>

                            {match.referenceSourceUrl && (
                              <a
                                href={match.referenceSourceUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex items-center gap-1 text-[11px] text-slate-500 hover:text-navy-900"
                              >
                                <span>Ref Portrait: {match.referenceSourceName}</span>
                                <ExternalLink className="h-3 w-3" />
                              </a>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
