"use client";

import { useEffect, useMemo, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth, buildApiUrl } from "../../../services/api";
import { getAuthToken } from "../../../services/cookies";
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
  const [query, setQuery] = useState("");
  const [sortBy, setSortBy] = useState("flat_number");
  const [page, setPage] = useState(1);
  const pageSize = 12;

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
      const token = getAuthToken();
      const response = await fetch(buildApiUrl(`/api/admin/monthly-records/${month}/${year}/pdf`), {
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
    const normalizedQuery = query.toLowerCase();
    return records
      .filter((record) => {
        if (statusFilter === "paid" && record.status !== "PAID") return false;
        if (statusFilter === "pending" && record.status !== "PENDING") return false;
        if (statusFilter === "issues" && ["PAID", "PENDING"].includes(record.status)) return false;
        if (!normalizedQuery) return true;
        return [
          record.flat_number,
          record.owner_name,
          record.resident_name,
          record.status,
          record.reason
        ].some((value) => String(value || "").toLowerCase().includes(normalizedQuery));
      })
      .sort((left, right) => {
        const a = String(left[sortBy] || "").toLowerCase();
        const b = String(right[sortBy] || "").toLowerCase();
        return a.localeCompare(b, undefined, { numeric: true, sensitivity: "base" });
      });
  }, [records, statusFilter, query, sortBy]);

  const paginatedRecords = useMemo(
    () => filteredRecords.slice((page - 1) * pageSize, page * pageSize),
    [filteredRecords, page]
  );

  useEffect(() => {
    setPage(1);
  }, [period, statusFilter, query, sortBy]);

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Billing Ledger"
        title="Track paid, pending, and missing monthly records in one review screen."
        description="Use this ledger to generate month-wise bills, close historical gaps, export PDFs, and manually clear pending flats when offline collections arrive."
        badge={period ? `Cycle ${period}` : "Select cycle"}
      />

      <section className="mt-6 flex flex-wrap gap-3 rounded-[1.5rem] border border-white/50 bg-white/75 p-4 shadow-[var(--shadow-soft)] backdrop-blur-sm">
        <input
          className="h-11 rounded-xl border border-slate-300/90 bg-white/95 px-3.5 text-sm outline-none transition duration-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          type="month"
          value={period}
          onChange={(e) => setPeriod(e.target.value)}
        />
        <Button variant="success" onClick={downloadPDF} disabled={!month || !year}>Download PDF</Button>
        <Button onClick={generatePending}>Generate Selected Month</Button>
        <Button variant="secondary" onClick={backfillAllGaps}>Backfill All Gaps</Button>
      </section>
      <section className="mt-4 grid gap-3 sm:grid-cols-4">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Paid Flats</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950">{summary.paid}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Pending Flats</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950">{summary.pending}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Paid Amount</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950">{currency(summary.paidAmount)}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Pending Amount</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950">{currency(summary.pendingAmount)}</div>
          </CardContent>
        </Card>
      </section>
      <div className="mt-4 flex flex-wrap gap-2">
        <button
          className={`rounded-xl px-3 py-2 text-sm ${statusFilter === "all" ? "bg-slate-900 text-white" : "bg-white/80 text-slate-700"}`}
          onClick={() => setStatusFilter("all")}
          type="button"
        >
          All ({records.length})
        </button>
        <button
          className={`rounded-xl px-3 py-2 text-sm ${statusFilter === "paid" ? "bg-emerald-600 text-white" : "bg-emerald-50 text-emerald-700"}`}
          onClick={() => setStatusFilter("paid")}
          type="button"
        >
          Paid ({summary.paid})
        </button>
        <button
          className={`rounded-xl px-3 py-2 text-sm ${statusFilter === "pending" ? "bg-amber-600 text-white" : "bg-amber-50 text-amber-800"}`}
          onClick={() => setStatusFilter("pending")}
          type="button"
        >
          Pending ({summary.pending})
        </button>
        <button
          className={`rounded-xl px-3 py-2 text-sm ${statusFilter === "issues" ? "bg-red-600 text-white" : "bg-red-50 text-red-700"}`}
          onClick={() => setStatusFilter("issues")}
          type="button"
        >
          Not Billable / Missing Plan ({summary.other})
        </button>
      </div>
      <div className="mt-4 flex flex-col gap-3 sm:flex-row">
        <input
          className="h-11 rounded-xl border border-slate-300/90 bg-white/95 px-3.5 text-sm outline-none transition duration-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          placeholder="Search flat, owner, resident, status"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          className="h-11 rounded-xl border border-slate-300/90 bg-white/95 px-3.5 text-sm outline-none transition duration-200 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
          value={sortBy}
          onChange={(e) => setSortBy(e.target.value)}
        >
          <option value="flat_number">Sort by Flat</option>
          <option value="owner_name">Sort by Owner</option>
          <option value="resident_name">Sort by Resident</option>
          <option value="status">Sort by Status</option>
        </select>
      </div>
      {message ? <p className="text-emerald-700 text-sm mt-2">{message}</p> : null}
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div>
            <CardTitle>Monthly Entries</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Review each flat, reason codes, and direct mark-paid actions.</p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
            <tr>
              <TH>Flat</TH>
              <TH>Owner</TH>
              <TH>Resident</TH>
              <TH>Amount</TH>
              <TH>Status</TH>
              <TH>Payment Mode</TH>
              <TH>Action</TH>
            </tr>
            </THead>
            <TBody>
            {paginatedRecords.map((r) => (
              <TR key={`${r.flat_id}-${r.id || "derived"}`}>
                <TD>{r.flat_number}</TD>
                <TD>{r.owner_name || "-"}</TD>
                <TD>{r.resident_name || "-"}</TD>
                <TD>{r.amount ? currency(r.amount) : "-"}</TD>
                <TD>
                  <Badge
                    variant={
                      r.status === "PAID" ? "success" : r.status === "PENDING" ? "warning" : "neutral"
                    }
                  >
                    {r.status}
                  </Badge>
                  {r.reason ? <div className="text-xs text-neutral-500 mt-1">{r.reason}</div> : null}
                </TD>
                <TD>{r.payment_mode || "-"}</TD>
                <TD>
                  {!r.can_mark_paid ? "-" : (
                    <Button size="sm" variant="ghost" onClick={() => markPaid(r)}>Mark Paid</Button>
                  )}
                </TD>
              </TR>
            ))}
            {filteredRecords.length === 0 ? (
              <TR><TD className="py-10 text-center text-slate-500" colSpan={7}>No records for this view yet.</TD></TR>
            ) : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
      <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500">
        <div>
          Showing {filteredRecords.length === 0 ? 0 : (page - 1) * pageSize + 1}-
          {Math.min(page * pageSize, filteredRecords.length)} of {filteredRecords.length}
        </div>
        <div className="flex gap-2">
          <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((current) => current - 1)}>Prev</Button>
          <Button size="sm" variant="outline" disabled={page * pageSize >= filteredRecords.length} onClick={() => setPage((current) => current + 1)}>Next</Button>
        </div>
      </div>
    </main>
  );
}
