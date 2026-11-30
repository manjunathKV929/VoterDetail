"use client";

import { useState, useEffect } from "react";
import { ShieldAlert, CheckCircle2, XCircle, AlertCircle, RefreshCw, Clock, History, ExternalLink } from "lucide-react";

interface ReviewItem {
  id: string;
  politicianId: string;
  politicianName: string;
  fieldName: string;
  valueJson: any;
  sourceId: string;
  sourceName: string;
  sourceUrl: string;
  verificationStatus: string;
}

interface AuditLogItem {
  id: string;
  action: string;
  entityType: string;
  entityId: string;
  actorId: string;
  createdAt: string;
  afterJson: any;
}

export default function AdminReviewPage() {
  const [queue, setQueue] = useState<ReviewItem[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [actionLoading, setActionLoading] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);

  const fetchData = async () => {
    setLoading(true);
    try {
      const qRes = await fetch("/api/v1/admin/review-queue");
      const qData = await qRes.json();
      if (qData.data) {
        setQueue(qData.data);
      }
    } catch (e) {
      console.error("Failed to load review queue:", e);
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
        setMessage(`Claim successfully updated to ${status}. Audit log recorded.`);
        fetchData();
      } else {
        setMessage("Failed to record decision.");
      }
    } catch (err) {
      setMessage("Error performing verification.");
    } finally {
      setActionLoading(null);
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
            Admin Verification & Provenance Queue
          </h1>
          <p className="mt-1 text-xs text-slate-500">
            Every decision creates an immutable audit event. Unverified information never enters public profiles.
          </p>
        </div>

        <button
          onClick={fetchData}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-lg border border-slate-300 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 shadow-sm hover:bg-slate-50 transition"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`} />
          <span>Refresh Queue</span>
        </button>
      </div>

      {message && (
        <div className="mt-6 rounded-lg bg-emerald-50 border border-emerald-200 p-4 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}

      {/* Review Queue Section */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold text-navy-900">Pending Claims Queue ({queue.length})</h2>
          <span className="text-xs text-slate-500">Requires Manual Attestation</span>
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
    </div>
  );
}
