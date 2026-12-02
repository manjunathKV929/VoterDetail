"use client";

import { useState, useEffect } from "react";
import {
  ShieldAlert,
  CheckCircle2,
  XCircle,
  AlertCircle,
  RefreshCw,
  Clock,
  History,
  ExternalLink,
  UploadCloud,
  Database,
} from "lucide-react";

interface ReviewItem {
  id: string;
  politicianId: string;
  politicianName: string;
  fieldName: string;
  valueJson: unknown;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
}

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string | null;
  actorId: string | null;
  createdAt: string;
  afterJson: unknown;
}

interface SnapshotSummary {
  id: string;
  adapterId: string;
  sourceName: string;
  sourceUrl: string;
  payloadHash: string;
  recordCount: number;
  capturedAt: string;
}

const DEFAULT_SAMPLE_PAYLOAD = JSON.stringify(
  {
    records: [
      {
        candidate_name: "Shri Mallikarjun Kharge",
        state_code: "KA",
        state_name: "Karnataka",
        constituency: "Gulbarga",
        house: "Rajya Sabha",
        party: "Indian National Congress",
        party_abbr: "INC",
        election_year: 2024,
        education: "B.A., LL.B., Gulbarga University",
        declared_assets: 205000000,
        declared_liabilities: 0,
        pending_cases: 0,
        convictions: 0,
        notes: "No pending criminal cases disclosed in official affidavit.",
      },
    ],
  },
  null,
  2
);

export default function AdminReviewPage() {
  const [queue, setQueue] = useState<ReviewItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [snapshots, setSnapshots] = useState<SnapshotSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Source ingestion form state
  const [adapterId, setAdapterId] = useState<"eci-affidavit" | "digital-sansad" | "state-legislature">(
    "eci-affidavit"
  );
  const [sourceUrl, setSourceUrl] = useState("https://affidavit.eci.gov.in/candidate-batch-2024");
  const [sourceName, setSourceName] = useState("ECI Candidate Affidavit Batch");
  const [payloadText, setPayloadText] = useState(DEFAULT_SAMPLE_PAYLOAD);
  const [importing, setImporting] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const qRes = await fetch("/api/v1/admin/review-queue");
      const qData = await qRes.json();
      if (qData.data) {
        setQueue(qData.data);
      }
      if (qData.meta?.auditEvents) {
        setAuditLogs(qData.meta.auditEvents);
      }
      if (qData.meta?.snapshots) {
        setSnapshots(qData.meta.snapshots);
      }
    } catch {
      setMessage({ type: "error", text: "Failed to load verification queue and audit logs." });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleVerify = async (claimId: string, status: "VERIFIED" | "REJECTED" | "DISPUTED") => {
    setActionLoading(claimId);
    try {
      const res = await fetch(`/api/v1/admin/claims/${claimId}/verify`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          status,
          notes: `Decision by Admin Reviewer at ${new Date().toISOString()}`,
        }),
      });

      if (res.ok) {
        setMessage({ type: "success", text: `Claim updated to ${status}. Immutable audit event recorded.` });
        await fetchData();
      } else {
        const err = await res.json();
        setMessage({ type: "error", text: err.error?.message || "Failed to record decision." });
      }
    } catch {
      setMessage({ type: "error", text: "Network error performing claim verification." });
    } finally {
      setActionLoading(null);
    }
  };

  const handleSourceImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setImporting(true);
    setMessage(null);

    try {
      let parsedPayload: unknown;
      try {
        parsedPayload = JSON.parse(payloadText);
      } catch {
        setMessage({ type: "error", text: "Invalid JSON syntax in payload editor." });
        setImporting(false);
        return;
      }

      const res = await fetch("/api/v1/admin/sources/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          adapterId,
          sourceUrl,
          sourceName,
          payload: parsedPayload,
        }),
      });

      const json = await res.json();
      if (res.ok && json.data) {
        const { summary, payloadHash } = json.data;
        setMessage({
          type: "success",
          text: `Snapshot ${payloadHash.slice(0, 18)}... captured. Parsed ${summary.recordsParsed}, valid ${summary.recordsValid}, queued ${summary.claimsCreated} claim(s).`,
        });
        await fetchData();
      } else {
        setMessage({
          type: "error",
          text: json.error?.message || "Source import rejected by validation or SSRF policy.",
        });
      }
    } catch {
      setMessage({ type: "error", text: "Failed to execute official source ingestion." });
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Admin Header */}
      <div className="border-b border-slate-200 pb-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-1.5 rounded-full bg-navy-100 px-3 py-1 text-xs font-bold text-navy-900 mb-2">
            <ShieldAlert className="h-3.5 w-3.5 text-navy-800" />
            <span>Authenticated Civic Editor Workspace</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-navy-900">
            Official Data Pipeline & Verification Queue
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Allow-listed Tier 1 ingestion with immutable raw snapshots, entity resolution, validation gates, and audit history.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Console</span>
        </button>
      </div>

      {message && (
        <div
          className={`mt-6 rounded-lg border p-4 text-xs font-semibold ${
            message.type === "success"
              ? "bg-emerald-50 border-emerald-200 text-emerald-800"
              : "bg-rose-50 border-rose-200 text-rose-800"
          }`}
        >
          {message.text}
        </div>
      )}

      {/* Official Source Import Pipeline Console */}
      <section className="mt-8 rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
        <div className="flex items-center justify-between border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2">
            <UploadCloud className="h-5 w-5 text-navy-900" />
            <h2 className="text-lg font-bold text-navy-900">Official Source Ingestion Console</h2>
          </div>
          <span className="text-[11px] font-semibold text-slate-500">SSRF Allow-List Enforced (HTTPS Only)</span>
        </div>

        <form onSubmit={handleSourceImport} className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
            <div>
              <label htmlFor="adapterId" className="block text-xs font-semibold text-slate-700">
                Source Adapter
              </label>
              <select
                id="adapterId"
                value={adapterId}
                onChange={(e) =>
                  setAdapterId(e.target.value as "eci-affidavit" | "digital-sansad" | "state-legislature")
                }
                className="mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
              >
                <option value="eci-affidavit">ECI Candidate Affidavit (Form 26)</option>
                <option value="digital-sansad">Digital Sansad (Parliament of India)</option>
                <option value="state-legislature">State Legislature / Gazette</option>
              </select>
            </div>

            <div>
              <label htmlFor="sourceUrl" className="block text-xs font-semibold text-slate-700">
                Official Source URL (HTTPS Allow-listed)
              </label>
              <input
                id="sourceUrl"
                type="url"
                value={sourceUrl}
                onChange={(e) => setSourceUrl(e.target.value)}
                required
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="sourceName" className="block text-xs font-semibold text-slate-700">
                Source Attribution Label
              </label>
              <input
                id="sourceName"
                type="text"
                value={sourceName}
                onChange={(e) => setSourceName(e.target.value)}
                className="mt-1 w-full rounded-md border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:border-navy-700 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="payloadText" className="block text-xs font-semibold text-slate-700">
              Raw Source Payload (JSON)
            </label>
            <textarea
              id="payloadText"
              rows={6}
              value={payloadText}
              onChange={(e) => setPayloadText(e.target.value)}
              className="mt-1 w-full rounded-md border border-slate-300 bg-slate-50 p-3 font-mono text-xs text-slate-800 focus:border-navy-700 focus:outline-none"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={importing}
              className="inline-flex items-center gap-2 rounded-lg bg-navy-900 px-4 py-2 text-xs font-semibold text-white shadow-sm hover:bg-navy-800 disabled:opacity-50 transition"
            >
              <UploadCloud className="h-4 w-4" />
              <span>{importing ? "Running Pipeline..." : "Capture Snapshot & Queue Records"}</span>
            </button>
          </div>
        </form>
      </section>

      {/* Review Queue Section */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-navy-900">Pending Claims Queue ({queue.length})</h2>
          <span className="text-xs text-slate-500">Requires Manual Attestation Before Promotion</span>
        </div>

        {loading ? (
          <div className="p-12 text-center text-xs text-slate-400">Loading pending queue...</div>
        ) : queue.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
            <CheckCircle2 className="mx-auto h-10 w-10 text-emerald-500" />
            <h3 className="mt-3 text-base font-bold text-navy-900">Queue is Clear</h3>
            <p className="mt-1 text-xs text-slate-500">
              All submitted claims have been verified against authoritative public records.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {queue.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm hover:border-slate-300 transition"
              >
                <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800 uppercase tracking-wider">
                        {item.verificationStatus}
                      </span>
                      <h3 className="text-base font-bold text-navy-900">{item.politicianName}</h3>
                    </div>

                    <div className="text-xs text-slate-700">
                      <strong>Field:</strong> <code className="bg-slate-100 px-1 py-0.5 rounded">{item.fieldName}</code>
                    </div>

                    <div className="text-xs text-slate-700">
                      <strong>Proposed Value:</strong>{" "}
                      <span className="font-semibold text-navy-900">
                        {typeof item.valueJson === "object"
                          ? JSON.stringify(item.valueJson)
                          : String(item.valueJson)}
                      </span>
                    </div>

                    <div className="text-xs text-slate-500 flex items-center gap-1.5">
                      <span><strong>Source:</strong> {item.sourceName}</span>
                      {item.sourceUrl && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center text-navy-800 hover:underline"
                        >
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>
                  </div>

                  {/* Verification Actions */}
                  <div className="flex flex-wrap items-center gap-2 sm:flex-col sm:items-end">
                    <button
                      onClick={() => handleVerify(item.id, "VERIFIED")}
                      disabled={actionLoading === item.id}
                      className="inline-flex items-center gap-1.5 rounded-md bg-emerald-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm hover:bg-emerald-700 disabled:opacity-50 transition"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>Approve Claim</span>
                    </button>

                    <button
                      onClick={() => handleVerify(item.id, "DISPUTED")}
                      disabled={actionLoading === item.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50 transition"
                    >
                      <AlertCircle className="h-3.5 w-3.5" />
                      <span>Mark Disputed</span>
                    </button>

                    <button
                      onClick={() => handleVerify(item.id, "REJECTED")}
                      disabled={actionLoading === item.id}
                      className="inline-flex items-center gap-1.5 rounded-md border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-800 hover:bg-rose-100 disabled:opacity-50 transition"
                    >
                      <XCircle className="h-3.5 w-3.5" />
                      <span>Reject</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Immutable Raw Snapshots & Audit Log Split */}
      <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-2">
        {/* Raw Snapshots */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <Database className="h-5 w-5 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Immutable Source Snapshots ({snapshots.length})</h2>
            </div>
          </div>
          {snapshots.length === 0 ? (
            <p className="mt-4 text-xs text-slate-500">No source ingestion snapshots captured in this session yet.</p>
          ) : (
            <div className="mt-4 space-y-3">
              {snapshots.map((snap) => (
                <div key={snap.id} className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-navy-900">
                    <span>{snap.sourceName}</span>
                    <span className="rounded bg-navy-100 px-2 py-0.5 text-[10px] text-navy-800">{snap.adapterId}</span>
                  </div>
                  <p className="mt-1 font-mono text-[10px] text-slate-500 truncate">{snap.payloadHash}</p>
                  <div className="mt-1 flex items-center justify-between text-[11px] text-slate-500">
                    <span>{snap.recordCount} record(s)</span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {new Date(snap.capturedAt).toLocaleString()}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Audit Trail */}
        <section className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-navy-900" />
              <h2 className="text-base font-bold text-navy-900">Immutable Audit Log ({auditLogs.length})</h2>
            </div>
          </div>
          <div className="mt-4 max-h-80 overflow-y-auto divide-y divide-slate-100">
            {auditLogs.map((evt) => (
              <div key={evt.id} className="py-2.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-navy-900">{evt.action}</span>
                  <span className="text-[10px] text-slate-400">
                    {new Date(evt.createdAt).toLocaleString()}
                  </span>
                </div>
                <p className="text-[11px] text-slate-600 mt-0.5">
                  Entity: {evt.entityType} {evt.entityId ? `(${evt.entityId.slice(0, 8)}...)` : ""}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
