"use client";

import { useEffect, useState } from "react";
import UserNav from "../../components/UserNav";
import Badge from "../../components/ui/Badge";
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
    <main className="max-w-5xl mx-auto p-8">
      <UserNav />
      <h1 className="text-2xl font-semibold">Subscriptions</h1>
      <p className="mt-2 text-sm text-neutral-600">
        Full monthly subscription history with amount, payment status, payment mode, and receipt access.
      </p>
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <div className="mt-6 grid gap-3 sm:grid-cols-3">
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Total Bills</div>
          <div className="mt-1 text-xl font-semibold">{records.length}</div>
        </div>
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Paid / Pending</div>
          <div className="mt-1 text-xl font-semibold">{totals.paid} / {totals.pending}</div>
        </div>
        <div className="rounded border bg-white p-4">
          <div className="text-xs text-neutral-500">Total Billed Amount</div>
          <div className="mt-1 text-xl font-semibold">{currency(totals.amount)}</div>
        </div>
      </div>

      <div className="mt-6 border rounded">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Month</th>
              <th className="text-left p-2">Amount</th>
              <th className="text-left p-2">Status</th>
              <th className="text-left p-2">Payment Mode</th>
              <th className="text-left p-2">Receipt</th>
              <th className="text-left p-2">Details</th>
            </tr>
          </thead>
          <tbody>
            {records.map((r) => (
              <tr key={r.id} className="border-t">
                <td className="p-2">
                  <a className="text-emerald-700" href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}>
                    {r.month}/{r.year}
                  </a>
                </td>
                <td className="p-2">{currency(r.amount)}</td>
                <td className="p-2">
                  <Badge variant={r.status === "PAID" ? "success" : "warning"}>{r.status}</Badge>
                </td>
                <td className="p-2">{r.payment_mode_paid || r.payment_mode || "-"}</td>
                <td className="p-2">
                  {r.payment_id ? (
                    <a
                      className="text-emerald-700 hover:underline"
                      href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}
                    >
                      View Receipt
                    </a>
                  ) : (
                    "-"
                  )}
                </td>
                <td className="p-2">
                  {r.status === "PENDING" ? (
                    <a
                      href={`/pay-now?month=${r.month}&year=${r.year}`}
                      className="text-emerald-700 hover:underline font-medium"
                    >
                      Pay Now
                    </a>
                  ) : (
                    <a className="text-emerald-700 hover:underline" href={`/subscriptions/${r.year}-${String(r.month).padStart(2, "0")}`}>
                      View Details
                    </a>
                  )}
                </td>
              </tr>
            ))}
            {records.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="6">No records</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
