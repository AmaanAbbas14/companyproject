"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth, buildApiUrl } from "../../../services/api";
import { getAuthToken } from "../../../services/cookies";
import { useAuthGuard } from "../../../services/useAuthGuard";

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function AdminReports() {
  useAuthGuard("admin");
  const [month, setMonth] = useState("");
  const [year, setYear] = useState("");
  const [yearOnly, setYearOnly] = useState("");
  const [monthly, setMonthly] = useState(null);
  const [yearly, setYearly] = useState([]);
  const [trend, setTrend] = useState(null);
  const [blockAnalytics, setBlockAnalytics] = useState([]);
  const [aiSummary, setAiSummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(false);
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
    loadBlockAnalytics();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [month, year]);

  useEffect(() => {
    if (!yearOnly) return;
    loadYearly();
    loadTrend();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [yearOnly]);

  async function download(path, filename) {
    try {
      const token = getAuthToken();
      const res = await fetch(buildApiUrl(path), {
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

  async function loadTrend() {
    try {
      const data = await apiRequestAuth(`/api/admin/reports/trends?year=${yearOnly}`);
      setTrend(data);
    } catch (err) {
      setError("Failed to load collection trend");
    }
  }

  async function loadBlockAnalytics() {
    try {
      const data = await apiRequestAuth(`/api/admin/reports/block-analytics?month=${month}&year=${year}`);
      setBlockAnalytics(data);
    } catch (err) {
      setError("Failed to load block analytics");
    }
  }

  async function loadAiSummary() {
    if (!month || !year) return;
    setSummaryLoading(true);
    setError("");
    try {
      const data = await apiRequestAuth("/api/admin/ai/report-summary", {
        method: "POST",
        body: JSON.stringify({ month, year })
      });
      setAiSummary(data.summary);
    } catch (err) {
      setError(err.message || "Failed to load AI summary");
    } finally {
      setSummaryLoading(false);
    }
  }

  return (
    <main className="mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Finance Reports"
        title="Generate monthly and yearly export-ready collection views."
        description="Compare collected totals, pending amounts, and payment mode splits before downloading CSV or PDF snapshots for finance review."
        badge={yearOnly ? `Year ${yearOnly}` : "Pick dates"}
      />

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <CardTitle>Monthly Report</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input className="w-36" placeholder="Month (1-12)" value={month} onChange={(e) => setMonth(e.target.value)} />
          <Input className="w-36" placeholder="Year (2026)" value={year} onChange={(e) => setYear(e.target.value)} />
          <Button onClick={loadMonthly}>Run Monthly</Button>
          <Button variant="secondary" onClick={() => download(`/api/admin/reports/monthly?month=${month}&year=${year}&format=csv`, `monthly-${month}-${year}.csv`)}>CSV</Button>
          <Button variant="secondary" onClick={() => download(`/api/admin/reports/monthly?month=${month}&year=${year}&format=pdf`, `monthly-${month}-${year}.pdf`)}>PDF</Button>
        </div>
        {monthly ? (
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Period</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{monthly.month}/{monthly.year}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Collected</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{currency(monthly.total_collected)}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Payments</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{monthly.payments_count || 0}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Pending</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{monthly.pending_count || 0}</div>
              <div className="mt-1 text-slate-500">{currency(monthly.pending_amount)}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Cash</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{currency(monthly.cash_total)}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">UPI</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{currency(monthly.upi_total)}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Bank</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{currency(monthly.bank_total)}</div>
            </div>
            <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
              <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Online</div>
              <div className="mt-2 text-xl font-semibold text-slate-950">{currency(monthly.online_total)}</div>
            </div>
          </div>
        ) : null}
        </CardContent>
      </Card>

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>AI Report Summary</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Turn the current finance dataset into a quick narrative for committee review.</p>
            </div>
            <Button onClick={loadAiSummary} disabled={summaryLoading || !month || !year}>
              {summaryLoading ? "Generating..." : "Generate AI Summary"}
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {aiSummary ? (
            <div className="space-y-4">
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Headline</div>
                <div className="mt-2 text-xl font-semibold text-slate-950">{aiSummary.headline}</div>
                <p className="mt-3 text-sm leading-6 text-slate-600">{aiSummary.summary}</p>
              </div>
              <div className="grid gap-3 md:grid-cols-3">
                {(aiSummary.risks || []).map((risk, index) => (
                  <div key={`${risk}-${index}`} className="rounded-[1.1rem] bg-amber-50 px-4 py-3 text-sm text-amber-900">
                    {risk}
                  </div>
                ))}
              </div>
              <p className="text-xs text-slate-400">Model: {aiSummary.model}</p>
            </div>
          ) : (
            <p className="text-sm text-slate-500">Generate a summary after choosing the month and year.</p>
          )}
        </CardContent>
      </Card>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardHeader className="border-white/50">
            <CardTitle>Month-on-Month Trend</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Current Month</div>
                <div className="mt-2 text-xl font-semibold text-slate-950">{currency(trend?.comparison?.current_total)}</div>
              </div>
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 text-sm">
                <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Previous Month</div>
                <div className="mt-2 text-xl font-semibold text-slate-950">{currency(trend?.comparison?.previous_total)}</div>
              </div>
            </div>
            <Table>
              <THead>
                <tr>
                  <TH>Month</TH>
                  <TH>Collected</TH>
                </tr>
              </THead>
              <TBody>
                {(trend?.monthly || []).map((item) => (
                  <TR key={item.month}>
                    <TD>{item.month}</TD>
                    <TD>{currency(item.total_collected)}</TD>
                  </TR>
                ))}
              </TBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/50 bg-white/80">
          <CardHeader className="border-white/50">
            <CardTitle>Block-wise Analytics</CardTitle>
          </CardHeader>
          <CardContent>
            <Table>
              <THead>
                <tr>
                  <TH>Block</TH>
                  <TH>Collected</TH>
                  <TH>Pending</TH>
                  <TH>Rate</TH>
                </tr>
              </THead>
              <TBody>
                {blockAnalytics.map((item) => (
                  <TR key={item.block}>
                    <TD>{item.block}</TD>
                    <TD>{currency(item.collected_amount)}</TD>
                    <TD>{item.pending_flats}</TD>
                    <TD>{item.collection_rate}%</TD>
                  </TR>
                ))}
                {blockAnalytics.length === 0 ? <TR><TD colSpan={4} className="py-8 text-center text-slate-500">No block analytics yet.</TD></TR> : null}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      <Card className="mt-6 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <CardTitle>Yearly Report</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
        <div className="flex flex-wrap gap-2">
          <Input className="w-40" placeholder="Year (2026)" value={yearOnly} onChange={(e) => setYearOnly(e.target.value)} />
          <Button variant="success" onClick={loadYearly}>Run Yearly</Button>
          <Button variant="secondary" onClick={() => download(`/api/admin/reports/yearly?year=${yearOnly}&format=csv`, `yearly-${yearOnly}.csv`)}>CSV</Button>
          <Button variant="secondary" onClick={() => download(`/api/admin/reports/yearly?year=${yearOnly}&format=pdf`, `yearly-${yearOnly}.pdf`)}>PDF</Button>
        </div>
        <Table>
          <THead>
            <tr>
              <TH>Month</TH>
              <TH>Total Collected</TH>
            </tr>
          </THead>
          <TBody>
            {yearly.map((r) => (
              <TR key={r.month}>
                <TD>{r.month}</TD>
                <TD>{currency(r.total_collected)}</TD>
              </TR>
            ))}
            {yearly.length === 0 ? (
              <TR><TD className="py-10 text-center text-slate-500" colSpan={2}>No yearly data yet.</TD></TR>
            ) : null}
          </TBody>
        </Table>
        </CardContent>
      </Card>

      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}
    </main>
  );
}
