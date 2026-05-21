"use client";

import { useEffect, useMemo, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

export default function AdminPaymentEntry() {
  useAuthGuard("admin");
  const [period, setPeriod] = useState("");
  const [records, setRecords] = useState([]);
  const [flats, setFlats] = useState([]);
  const [form, setForm] = useState({ flat_id: "", payment_mode: "CASH", amount: "" });
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const { month, year } = useMemo(() => {
    if (!period || !period.includes("-")) return { month: "", year: "" };
    const [y, m] = period.split("-");
    return { month: Number(m), year: Number(y) };
  }, [period]);

  const pending = useMemo(() => {
    return records.filter((r) => {
      if (r.status !== "PENDING") return false;
      const paid = Number(r.paid_amount || 0);
      return paid <= 0;
    });
  }, [records]);
  const selectedRecord = useMemo(
    () => pending.find((r) => String(r.flat_id) === String(form.flat_id)) || null,
    [pending, form.flat_id]
  );
  const selectedFlat = useMemo(
    () => flats.find((flat) => String(flat.id) === String(form.flat_id)) || null,
    [flats, form.flat_id]
  );

  useEffect(() => {
    const now = new Date();
    const y = now.getFullYear();
    const m = String(now.getMonth() + 1).padStart(2, "0");
    setPeriod(`${y}-${m}`);
  }, []);

  useEffect(() => {
    if (!month || !year) return;
    loadPending();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function loadPending() {
    setError("");
    setMessage("");
    try {
      const data = await apiRequestAuth(`/api/admin/monthly-records?month=${month}&year=${year}`);
      setRecords(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load pending payments");
    }
  }

  async function loadFlats() {
    try {
      const data = await apiRequestAuth("/api/admin/flats");
      setFlats(data);
      setForm((current) => ({
        ...current,
        flat_id: current.flat_id || (data[0]?.id ? String(data[0].id) : "")
      }));
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load flats");
    }
  }

  useEffect(() => {
    loadFlats();
  }, []);

  async function generateBills() {
    setError("");
    setMessage("");
    try {
      const res = await apiRequestAuth("/api/admin/monthly-records/generate", {
        method: "POST",
        body: JSON.stringify({ month: Number(month), year: Number(year) })
      });
      const count = res.created ?? 0;
      setMessage(
        count > 0
          ? `Generated ${count} missing bill(s) for ${month}/${year}.`
          : `No new bills needed for ${month}/${year}.`
      );
      await loadPending();
    } catch (err) {
      setError(err?.message || "Failed to generate bills");
    }
  }

  async function onSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    if (!form.flat_id) {
      setError("Select a flat");
      return;
    }
    try {
      const resolvedAmount = form.amount !== "" ? Number(form.amount) : undefined;
      await apiRequestAuth("/api/admin/payment-entry", {
        method: "POST",
        body: JSON.stringify({
          flat_id: Number(form.flat_id),
          month: Number(month),
          year: Number(year),
          amount: resolvedAmount,
          payment_mode: form.payment_mode
        })
      });
      setMessage("Payment recorded");
      setForm((current) => ({ ...current, payment_mode: "CASH", amount: "" }));
      await loadPending();
    } catch (err) {
      setError(err?.message || "Failed to record payment");
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Collections Desk"
        title="Record offline payments with better context and fewer misses."
        description="Refresh the selected cycle, generate missing bills where needed, and submit cash, UPI, or bank entries against pending flats."
        badge={period ? `Active cycle ${period}` : "Choose a cycle"}
      />

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Pending Bills</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950">{pending.length}</div>
            <p className="mt-1 text-sm text-slate-500">Bills for this period still waiting on payment.</p>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Flat Coverage</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950">{flats.length}</div>
            <p className="mt-1 text-sm text-slate-500">Selectable flats available for manual collection entry.</p>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500">Selected Flat</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950">{selectedFlat?.flat_number || "--"}</div>
            <p className="mt-1 text-sm text-slate-500">Current target for payment posting in this cycle.</p>
          </CardContent>
        </Card>
      </section>

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Record Payment</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Keep the billing cycle synced before you submit a manual payment.</p>
            </div>
            <Badge variant="info">Offline collection flow</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3 rounded-[1.25rem] border border-slate-200 bg-slate-50/80 p-3">
              <Input className="w-auto min-w-[11rem]" type="month" value={period} onChange={(e) => setPeriod(e.target.value)} />
              <Button type="button" variant="outline" onClick={loadPending} disabled={!month || !year}>Refresh</Button>
              <Button type="button" variant="success" onClick={generateBills}>Generate missing bills</Button>
            </div>
            <p className="text-sm text-slate-500 sm:col-span-2">
              Choose any flat. If the monthly bill is missing, the system will create that month&apos;s pending bill first when possible.
            </p>

            <Select className="sm:col-span-2" name="flat_id" value={form.flat_id} onChange={onChange}>
              {flats.map((flat) => {
                const displayName = flat.owner_name || flat.user_name || "—";
                return (
                  <option key={flat.id} value={String(flat.id)}>
                    {flat.flat_number} — {displayName}
                  </option>
                );
              })}
              {flats.length === 0 ? <option value="">No flats found</option> : null}
            </Select>

            <div className="sm:col-span-2 rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm text-slate-600">
              {selectedFlat ? (
                <span>
                  {selectedRecord
                    ? `Pending bill found for ${selectedFlat.flat_number} — full amount ₹${selectedRecord.amount}`
                    : `No pending bill found for ${selectedFlat.flat_number}. A bill will be created automatically for ${month}/${year} if the flat has a valid plan and is billable.`}
                </span>
              ) : (
                <span>Select a flat above.</span>
              )}
            </div>

            <Input
              name="amount"
              placeholder={selectedRecord ? `Default ₹${selectedRecord.amount}` : "Leave blank for full bill amount"}
              value={form.amount}
              onChange={onChange}
            />
            <Select name="payment_mode" value={form.payment_mode} onChange={onChange}>
              <option value="CASH">CASH</option>
              <option value="UPI">UPI</option>
              <option value="BANK">BANK</option>
            </Select>
            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!form.flat_id || !month || !year}>Submit Payment</Button>
              {message ? <span className="text-sm text-emerald-700">{message}</span> : null}
            </div>
          </form>
        </CardContent>
      </Card>
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
    </main>
  );
}
