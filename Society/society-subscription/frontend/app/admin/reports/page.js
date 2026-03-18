"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

export default function AdminReports() {
  useAuthGuard("admin");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [yearOnly, setYearOnly] = useState("");
  const [monthly, setMonthly] = useState(null);
  const [yearly, setYearly] = useState([]);
  const [error, setError] = useState("");

  useEffect(() => {
    const now = new Date();
    const m = String(now.getMonth() + 1);
    const y = String(now.getFullYear());
    setMonth(m);
    setYear(y);
    setYearOnly(y);
  }, []);

  useEffect(() => {
    if (!month || !year) return;
    loadMonthly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  useEffect(() => {
    if (!yearOnly) return;
    loadYearly();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearOnly]);

  async function download(path, filename) {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || "http://localhost:4000"}${path}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = filename;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setError("Download failed");
    }
  }

  async function loadMonthly() {
    setError("");
    try {
      const data = await apiRequestAuth(`/api/admin/reports/monthly?month=${month}&year=${year}`);
      setMonthly(data);
    } catch (err) {
      setError("Failed to load monthly report");
    }
  }

  async function loadYearly() {
    setError("");
    try {
      const data = await apiRequestAuth(`/api/admin/reports/yearly?year=${yearOnly}`);
      setYearly(data);
    } catch (err) {
      setError("Failed to load yearly report");
    }
  }

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Reports</h1>

      <div className="mt-6 border rounded p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <input className="border rounded px-3 py-2" placeholder="Month (1-12)" value={month} onChange={(e) => setMonth(e.target.value)} />
          <input className="border rounded px-3 py-2" placeholder="Year (2026)" value={year} onChange={(e) => setYear(e.target.value)} />
          <button className="bg-blue-600 text-white rounded px-4 py-2" onClick={loadMonthly}>Run Monthly</button>
          <button className="bg-neutral-800 text-white rounded px-4 py-2" onClick={() => download(`/api/admin/reports/monthly?month=${month}&year=${year}&format=csv`, `monthly-${month}-${year}.csv`)}>CSV</button>
          <button className="bg-neutral-800 text-white rounded px-4 py-2" onClick={() => download(`/api/admin/reports/monthly?month=${month}&year=${year}&format=pdf`, `monthly-${month}-${year}.pdf`)}>PDF</button>
        </div>
        {monthly ? (
          <div className="text-sm">
            <p>Month: {monthly.month}/{monthly.year}</p>
            <p>Total Collected: ₹{monthly.total_collected || 0}</p>
            <p>Payments Count: {monthly.payments_count || 0}</p>
            <p>Pending: {monthly.pending_count || 0} (₹{monthly.pending_amount || 0})</p>
            <p>Cash: ₹{monthly.cash_total || 0}</p>
            <p>UPI: ₹{monthly.upi_total || 0}</p>
            <p>Bank: ₹{monthly.bank_total || 0}</p>
            <p>Online: ₹{monthly.online_total || 0}</p>
          </div>
        ) : null}
      </div>

      <div className="mt-6 border rounded p-4 space-y-4">
        <div className="flex flex-wrap gap-2">
          <input className="border rounded px-3 py-2" placeholder="Year (2026)" value={yearOnly} onChange={(e) => setYearOnly(e.target.value)} />
          <button className="bg-emerald-600 text-white rounded px-4 py-2" onClick={loadYearly}>Run Yearly</button>
          <button className="bg-neutral-800 text-white rounded px-4 py-2" onClick={() => download(`/api/admin/reports/yearly?year=${yearOnly}&format=csv`, `yearly-${yearOnly}.csv`)}>CSV</button>
          <button className="bg-neutral-800 text-white rounded px-4 py-2" onClick={() => download(`/api/admin/reports/yearly?year=${yearOnly}&format=pdf`, `yearly-${yearOnly}.pdf`)}>PDF</button>
        </div>
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Month</th>
              <th className="text-left p-2">Total Collected</th>
            </tr>
          </thead>
          <tbody>
            {yearly.map((r) => (
              <tr key={r.month} className="border-t">
                <td className="p-2">{r.month}</td>
                <td className="p-2">₹{r.total_collected}</td>
              </tr>
            ))}
            {yearly.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="2">No data</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}
    </main>
  );
}
