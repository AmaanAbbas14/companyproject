"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import UserNav from "../../components/UserNav";
import PageIntro from "../../components/PageIntro";
import Badge from "../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../components/ui/Table";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function UserSubscriptions() {
  useAuthGuard("resident");
  const [records, setRecords] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequestAuth("/api/user/subscriptions");
        setRecords(data);
      } catch (err) {
        if (err.status === 401 || err.status === 403) return;
        setError("Failed to load subscriptions");
      }
    }
    load();
  }, []);

  const totals = records.reduce((acc, record) => {
    if (record.status === "PAID") {
      acc.paid += 1;
    } else if (record.status === "PENDING") {
      acc.pending += 1;
    }
    acc.amount += Number(record.amount || 0);
    return acc;
  }, { paid: 0, pending: 0, amount: 0 });

  return (
    <main className="dashboard-shell mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <UserNav />
      <PageIntro
        eyebrow="Billing History"
        title="Review every bill, payment status, and receipt in one timeline."
        description="Track paid and pending months, open bill details, and jump straight into payment when a month is still outstanding."
        badge={`${records.length} total records`}
      />
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Total Bills</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{records.length}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Paid / Pending</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{totals.paid} / {totals.pending}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
          <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Total Billed Amount</div>
          <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{currency(totals.amount)}</div>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
        <CardHeader className="border-white/40 dark:border-slate-700/60">
          <div>
            <CardTitle>Subscription Records</CardTitle>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Month-wise view of amount, status, mode, and next action.</p>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
            <tr>
              <TH>Month</TH>
              <TH>Amount</TH>
              <TH>Status</TH>
              <TH>Payment Mode</TH>
              <TH>Receipt</TH>
              <TH>Details</TH>
            </tr>
            </THead>
            <TBody>
            {records.map((r) => (
              <TR key={r.id}>
                <TD>
                  <Link className="text-emerald-700 hover:underline" href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}>
                    {r.month}/{r.year}
                  </Link>
                </TD>
                <TD>{currency(r.amount)}</TD>
                <TD>
                  <Badge variant={r.status === "PAID" ? "success" : "warning"}>{r.status}</Badge>
                </TD>
                <TD>{r.payment_mode_paid || r.payment_mode || "-"}</TD>
                <TD>
                  {r.payment_id ? (
                    <Link
                      className="text-emerald-700 hover:underline"
                      href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}
                    >
                      View Receipt
                    </Link>
                  ) : (
                    "-"
                  )}
                </TD>
                <TD>
                  {r.status === "PENDING" ? (
                    <Link
                      href={`/pay-now?month=${r.month}&year=${r.year}`}
                      className="text-emerald-700 hover:underline font-medium"
                    >
                      Pay Now
                    </Link>
                  ) : (
                    <Link className="text-emerald-700 hover:underline" href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}>
                      View Details
                    </Link>
                  )}
                </TD>
              </TR>
            ))}
            {records.length === 0 ? (
              <TR><TD className="py-10 text-center text-slate-500 dark:text-slate-400" colSpan={6}>No records yet.</TD></TR>
            ) : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>
    </main>
  );
}
