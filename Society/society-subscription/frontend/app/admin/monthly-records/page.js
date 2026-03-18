"use client";

import { useEffect, useMemo, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function AdminMonthlyRecords() {
  useAuthGuard("admin");
  const [period, setPeriod] = useState("");
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const { month, year } = useMemo(() => {
    if (!period || !period.includes("-")) return { month: "", year: "" };
    const [y, m] = period.split("-");
    return { month: String(Number(m)), year: String(Number(y)) };
  }, [period]);

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    setPeriod(`${y}-${m}`);
  }, []);

  useEffect(() => {
    if (!month || !year) return;
    loadRecords();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  async function loadRecords() {
    try {
      setError("");
      const data = await apiRequestAuth(`/api/admin/monthly-records?month=${month}&year=${year}`);
      setRecords(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load records");
    }
  }

  async function downloadPDF() {
    if (!month || !year) return;
    try {
      const token = localStorage.getItem("token");
      const base = process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000";
      const response = await fetch(`${base}/api/admin/monthly-records/${month}/${year}/pdf`, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });
      if (!response.ok) throw new Error("Download failed");
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `monthly-records-${month}-${year}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError(`PDF download failed: ${err.message}`);
    }
  }

  async function generatePending() {
    try {
      setError("");
      setMessage("");
      await apiRequestAuth("/api/admin/monthly-records/generate", {
        method: "POST",
        body: JSON.stringify({ month: Number(month), year: Number(year) })
      });
      setMessage(`Pending bills generated for ${month}/${year}`);
      await loadRecords();
    } catch (err) {
      setError(err?.message || "Failed to generate selected month");
    }
  }

  async function backfillAllGaps() {
    try {
      setError("");
      setMessage("");
      await apiRequestAuth("/api/admin/monthly-records/pending", {
        method: "POST"
      });
      setMessage("Pending bills generated for historical gaps");
      await loadRecords();
    } catch (err) {
      setError(err?.message || "Failed to generate pending");
    }
  }

  async function markPaid(record) {
    try {
      setError("");
      setMessage("");
      await apiRequestAuth("/api/admin/payment-entry", {
        method: "POST",
        body: JSON.stringify({
          flat_id: record.flat_id,
          month: Number(month),
          year: Number(year),
          payment_mode: "CASH"
        })
      });
      setMessage(`Marked ${record.flat_number} as paid for ${month}/${year}`);
      await loadRecords();
    } catch (err) {
      setError(err?.message || "Failed to mark paid");
    }
  }

  const summary = useMemo(() => {
    return records.reduce((acc, record) => {
      if (record.status === "PAID") {
        acc.paid += 1;
        acc.paidAmount += Number(record.amount || 0);
      } else if (record.status === "PENDING") {
        acc.pending += 1;
        acc.pendingAmount += Number(record.amount || 0);
      } else {
        acc.other += 1;
      }
      return acc;
    }, { paid: 0, pending: 0, other: 0, paidAmount: 0, pendingAmount: 0 });
  }, [records]);

  const filteredRecords = useMemo(() => {
    if (statusFilter === "all") return records;
    if (statusFilter === "paid") {
      return records.filter((record) => record.status === "PAID");
    }
    if (statusFilter === "pending") {
      return records.filter((record) => record.status === "PENDING");
    }
    if (statusFilter === "issues") {
      return records.filter((record) => !["PAID", "PENDING"].includes(record.status));
    }
    return records;
  }, [records, statusFilter]);

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Monthly Records</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Shows every active flat for the selected month with paid or pending status. Admin can manually mark pending subscriptions as paid.
      </p>

      <div className="mt-6 flex flex-wrap gap-2">
        <input
          className="border rounded px-3 py-2"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
        <button className="bg-emerald-600 text-white rounded px-4 py-2" onClick={downloadPDF} disabled={!month || !year}>
          Download PDF
        </button>
        <button className="bg-blue-600 text-white rounded px-4 py-2" onClick={generatePending}>
          Generate Selected Month
        </button>
        <button className="bg-neutral-800 text-white rounded px-4 py-2" onClick={backfillAllGaps}>
          Backfill All Gaps
        </button>
      </div>
      <div className="mt-4 grid gap-3 sm:grid-cols-4">
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Paid Flats</div>
          <div className="mt-1 text-xl font-semibold">{summary.paid}</div>
        </div>
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Pending Flats</div>
          <div className="mt-1 text-xl font-semibold">{summary.pending}</div>
        </div>
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Paid Amount</div>
          <div className="mt-1 text-xl font-semibold">{currency(summary.paidAmount)}</div>
        </div>
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Pending Amount</div>
          <div className="mt-1 text-xl font-semibold">{currency(summary.pendingAmount)}</div>
        </div>
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className={`rounded px-3 py-2 text-sm ${statusFilter === "all" ? "bg-neutral-900 text-white" : "bg-neutral-100 text-neutral-700"}`}
          onClick={() => setStatusFilter("all")}
          type="button"
        >
          All ({records.length})
        </button>
        <button
          className={`rounded px-3 py-2 text-sm ${statusFilter === "paid" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"}`}
          onClick={() => setStatusFilter("paid")}
          type="button"
        >
          Paid ({summary.paid})
        </button>
        <button
          className={`rounded px-3 py-2 text-sm ${statusFilter === "pending" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-800"}`}
          onClick={() => setStatusFilter("pending")}
          type="button"
        >
          Pending ({summary.pending})
        </button>
        <button
          className={`rounded px-3 py-2 text-sm ${statusFilter === "issues" ? "bg-red-600 text-white" : "bg-red-50 text-red-700"}`}
          onClick={() => setStatusFilter("issues")}
          type="button"
        >
          Not Billable / Missing Plan ({summary.other})
        </button>
      </div>
      {message ? <p className="text-emerald-700 text-sm mt-2">{message}</p> : null}
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <div className="mt-6 border rounded">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Flat</th>
              <th className="text-left p-2">Owner</th>
              <th className="text-left p-2">Resident</th>
              <th className="text-left p-2">Amount</th>
              <th className="text-left p-2">Status</th>
              <th className="text-left p-2">Payment Mode</th>
              <th className="text-left p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {filteredRecords.map((r) => (
              <tr key={`${r.flat_id}-${r.id || "derived"}`} className="border-t">
                <td className="p-2">{r.flat_number}</td>
                <td className="p-2">{r.owner_name || "-"}</td>
                <td className="p-2">{r.resident_name || "-"}</td>
                <td className="p-2">{r.amount ? currency(r.amount) : "-"}</td>
                <td className="p-2">
                  <span className={
                    r.status === "PAID"
                      ? "text-emerald-700 font-medium"
                      : r.status === "PENDING"
                        ? "text-amber-700 font-medium"
                        : "text-neutral-500"
                  }>
                    {r.status}
                  </span>
                  {r.reason ? <div className="text-xs text-neutral-500 mt-1">{r.reason}</div> : null}
                </td>
                <td className="p-2">{r.payment_mode || "-"}</td>
                <td className="p-2">
                  {!r.can_mark_paid ? "-" : (
                    <button className="text-blue-700" onClick={() => markPaid(r)}>Mark Paid</button>
                  )}
                </td>
              </tr>
            ))}
            {filteredRecords.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="7">No records</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
