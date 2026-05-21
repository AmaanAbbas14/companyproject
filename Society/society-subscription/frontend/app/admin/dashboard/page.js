"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import Badge from "../../../components/ui/Badge";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from "recharts";

const CHART_COLORS = ["#0f766e", "#2563eb", "#d97706", "#ef4444", "#7c3aed", "#0891b2"];

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function axisCurrency(value) {
  return `₹${Math.round(Number(value || 0) / 1000)}k`;
}

function shortDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function metricTone(index) {
  return [
    "from-emerald-500/20 via-white to-white",
    "from-blue-500/20 via-white to-white",
    "from-amber-500/20 via-white to-white",
    "from-rose-500/20 via-white to-white"
  ][index % 4];
}

function SectionIntro({ eyebrow, title, copy, badge }) {
  return (
    <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
      <div className="max-w-3xl">
        <div className="text-xs font-semibold uppercase tracking-[0.28em] text-emerald-200/90">{eyebrow}</div>
        <h1 className="mt-3 text-4xl font-semibold text-white sm:text-5xl">{title}</h1>
        <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">{copy}</p>
      </div>
      {badge ? (
        <div className="inline-flex w-fit rounded-full border border-white/15 bg-white/12 px-4 py-2 text-sm font-medium text-slate-100 backdrop-blur-md">
          {badge}
        </div>
      ) : null}
    </div>
  );
}

function MetricCard({ label, value, hint, index }) {
  return (
    <div className={`glass-panel rounded-[1.6rem] bg-gradient-to-br ${metricTone(index)} p-5`}>
      <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</div>
      <div className="mt-4 text-3xl font-semibold text-slate-950">{value}</div>
      <div className="mt-2 text-sm text-slate-600">{hint}</div>
    </div>
  );
}

export default function AdminDashboard() {
  useAuthGuard("admin");
  const [stats, setStats] = useState(null);
  const [yearly, setYearly] = useState([]);
  const [aiInsights, setAiInsights] = useState(null);
  const [insightsLoading, setInsightsLoading] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    async function load() {
      try {
        const data = await apiRequestAuth("/api/admin/dashboard");
        setStats(data);
        const year = new Date().getFullYear();
        const y = await apiRequestAuth(`/api/admin/reports/yearly?year=${year}`);
        setYearly(y);
      } catch (err) {
        if (err.status === 401 || err.status === 403) return;
        setError("Failed to load dashboard");
      }
    }
    load();
  }, []);

  useEffect(() => {
    if (!stats) return;
    loadAiInsights();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stats?.currentMonth, stats?.currentYear]);

  async function loadAiInsights() {
    setInsightsLoading(true);
    try {
      const data = await apiRequestAuth("/api/admin/ai/dashboard-insights");
      setAiInsights(data.insights);
    } catch (err) {
      setError("Failed to load dashboard");
    } finally {
      setInsightsLoading(false);
    }
  }

  const metrics = stats ? [
    {
      label: "Total Flats",
      value: stats.totalFlats,
      hint: `${stats.assignmentHealth?.residentsWithFlats || 0} residents currently linked`
    },
    {
      label: "Collected",
      value: currency(stats.totalCollected),
      hint: `${currency(stats.thisMonthCollected)} recovered in the live cycle`
    },
    {
      label: "Pending",
      value: `${stats.pendingPayments} bills`,
      hint: `${currency(stats.pendingAmount)} still outstanding`
    },
    {
      label: "Reach",
      value: `${stats.tableHealth?.notificationTokens || 0} devices`,
      hint: `${stats.tableHealth?.notifications || 0} notices and ${stats.tableHealth?.targetedRecipients || 0} targeted recipients`
    }
  ] : [];

  return (
    <main className="dashboard-shell mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />

      <section className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-slate-950 px-6 py-8 text-white shadow-[var(--shadow-strong)] sm:px-8">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.32),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.32),transparent_32%)]" />
        <div className="relative">
          <SectionIntro
            eyebrow="Operations Hub"
            title="Admin dashboard rebuilt around real society activity."
            copy="Collections, societies, residents, assignments, notifications, plan versions, and flat history are now surfaced from the full schema so you can monitor the platform from one screen."
            badge={stats ? `Live cycle ${stats.currentMonth}/${stats.currentYear}` : "Loading live cycle"}
          />

          {error ? <p className="mt-4 text-sm text-rose-200">{error}</p> : null}

          <div className="mt-8 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {metrics.map((item, index) => (
              <MetricCard key={item.label} {...item} index={index} />
            ))}
          </div>
        </div>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-[1.5fr_1fr]">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Collection Momentum</CardTitle>
              <Badge variant="success">{stats ? `${stats.collectionRate}% collected` : "Loading"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-4 lg:grid-cols-[1.2fr_0.8fr]">
              <div className="h-80">
                {stats?.monthlyTrend?.length ? (
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={stats.monthlyTrend} margin={{ top: 10, right: 10, left: 0, bottom: 0 }}>
                      <defs>
                        <linearGradient id="collectionGradient" x1="0" x2="0" y1="0" y2="1">
                          <stop offset="5%" stopColor="#10b981" stopOpacity={0.45} />
                          <stop offset="95%" stopColor="#10b981" stopOpacity={0.05} />
                        </linearGradient>
                      </defs>
                      <CartesianGrid strokeDasharray="3 3" stroke="#dbe4ea" />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: "#475569" }} />
                      <YAxis width={56} tickFormatter={axisCurrency} tick={{ fontSize: 12, fill: "#475569" }} />
                      <Tooltip formatter={(value) => currency(value)} />
                      <Area type="monotone" dataKey="total_collected" stroke="#0f766e" strokeWidth={3} fill="url(#collectionGradient)" />
                    </AreaChart>
                  </ResponsiveContainer>
                ) : (
                  <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                    No trend data yet
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <div className="rounded-[1.4rem] bg-emerald-50 p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-emerald-700">Current collected</div>
                  <div className="mt-2 text-2xl font-semibold text-emerald-950">{stats ? currency(stats.thisMonthCollected) : "--"}</div>
                </div>
                <div className="rounded-[1.4rem] bg-amber-50 p-4">
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-amber-700">Current pending</div>
                  <div className="mt-2 text-2xl font-semibold text-amber-950">{stats ? currency(stats.thisMonthPendingAmount) : "--"}</div>
                  <div className="mt-1 text-sm text-amber-800">{stats ? `${stats.thisMonthBills} pending bills` : ""}</div>
                </div>
                <div className="rounded-[1.4rem] bg-slate-900 p-4 text-white">
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">Assignments health</div>
                  <div className="mt-3 grid gap-2 text-sm">
                    <div className="flex items-center justify-between gap-3">
                      <span>Active society links</span>
                      <span className="font-semibold">{stats?.assignmentHealth?.activeSocietyAssignments ?? "--"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Active ownership rows</span>
                      <span className="font-semibold">{stats?.assignmentHealth?.activeOwnerships ?? "--"}</span>
                    </div>
                    <div className="flex items-center justify-between gap-3">
                      <span>Unassigned residents</span>
                      <span className="font-semibold">{stats?.assignmentHealth?.unassignedResidents ?? "--"}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Payment Mix</CardTitle>
              <Badge variant="info">Mode share</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              {stats?.paymentModeBreakdown?.length ? (
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={stats.paymentModeBreakdown}
                      dataKey="total"
                      nameKey="payment_mode"
                      innerRadius={62}
                      outerRadius={98}
                      paddingAngle={4}
                    >
                      {stats.paymentModeBreakdown.map((entry, index) => (
                        <Cell key={entry.payment_mode} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => currency(value)} />
                  </PieChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                  No payment mix available
                </div>
              )}
            </div>
            <div className="mt-4 space-y-2">
              {(stats?.paymentModeBreakdown || []).slice(0, 4).map((item, index) => (
                <div key={item.payment_mode} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3 text-sm">
                  <div className="flex items-center gap-3">
                    <span
                      className="h-3 w-3 rounded-full"
                      style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                    />
                    <span className="font-medium text-slate-700">{item.payment_mode}</span>
                  </div>
                  <span className="font-semibold text-slate-950">{currency(item.total)}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-[1.2fr_0.8fr]">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Society Performance</CardTitle>
              <Badge variant="neutral">{stats?.tableHealth?.societies || 0} societies</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="h-80">
              {yearly.length > 0 ? (
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={yearly} margin={{ top: 10, right: 12, left: 0, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#dbe4ea" />
                    <XAxis dataKey="month" tick={{ fontSize: 12, fill: "#475569" }} />
                    <YAxis width={56} tickFormatter={axisCurrency} tick={{ fontSize: 12, fill: "#475569" }} />
                    <Tooltip formatter={(value) => currency(value)} />
                    <Bar dataKey="total_collected" radius={[10, 10, 0, 0]} fill="#2563eb" />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-full items-center justify-center rounded-2xl border border-dashed border-slate-200 text-sm text-slate-500">
                  No yearly collection data
                </div>
              )}
            </div>
            <div className="mt-5 space-y-3">
              {(stats?.societyOverview || []).slice(0, 4).map((society) => (
                <div key={society.id} className="rounded-[1.3rem] border border-slate-100 bg-white/80 p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-950">{society.name}</div>
                      <div className="text-sm text-slate-500">{society.code || "No code assigned"}</div>
                    </div>
                    <Badge variant={Number(society.pending_amount) > 0 ? "warning" : "success"}>
                      {Number(society.pending_amount) > 0 ? "Pending due" : "Healthy"}
                    </Badge>
                  </div>
                  <div className="mt-3 grid gap-2 text-sm text-slate-600 sm:grid-cols-3">
                    <div>{society.flat_count} flats</div>
                    <div>{society.resident_count} residents</div>
                    <div>{currency(society.collected_amount)} collected</div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Schema Coverage</CardTitle>
              <Badge variant="success">All key tables surfaced</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {[
                ["Users", stats?.tableHealth?.users],
                ["Residents", stats?.tableHealth?.residents],
                ["Plan versions", stats?.tableHealth?.planVersions],
                ["Society assignments", stats?.tableHealth?.societyAssignments],
                ["Ownership rows", stats?.tableHealth?.ownershipRows],
                ["Resident assignments", stats?.tableHealth?.residentAssignments],
                ["Push tokens", stats?.tableHealth?.notificationTokens],
                ["Targeted recipients", stats?.tableHealth?.targetedRecipients]
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between gap-3 rounded-2xl bg-slate-50 px-4 py-3">
                  <span className="text-sm text-slate-600">{label}</span>
                  <span className="text-lg font-semibold text-slate-950">{value ?? "--"}</span>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>AI Dashboard Insights</CardTitle>
              <div className="flex items-center gap-3">
                {aiInsights ? <Badge variant="info">{aiInsights.model}</Badge> : null}
                <Badge variant="success">{insightsLoading ? "Refreshing" : "Live summary"}</Badge>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            {aiInsights ? (
              <div className="grid gap-4 lg:grid-cols-[1.15fr_0.85fr]">
                <div className="rounded-[1.4rem] bg-slate-950 p-5 text-white">
                  <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-300">Headline</div>
                  <div className="mt-3 text-2xl font-semibold">{aiInsights.headline}</div>
                  <div className="mt-4 text-sm leading-6 text-slate-300">{aiInsights.recommended_action}</div>
                </div>
                <div className="space-y-3">
                  {(aiInsights.insights || []).map((item, index) => (
                    <div key={`${item}-${index}`} className="rounded-[1.2rem] bg-slate-50 px-4 py-3 text-sm text-slate-700">
                      {item}
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <p className="text-sm text-slate-500">Insights will appear once the dashboard data is loaded.</p>
            )}
          </CardContent>
        </Card>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-3">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70 xl:col-span-2">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Pending Payments</CardTitle>
              <Badge variant="warning">Latest 10</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <THead>
                <tr>
                  <TH>Flat</TH>
                  <TH>Owner</TH>
                  <TH>Month</TH>
                  <TH>Amount</TH>
                  <TH>Status</TH>
                </tr>
              </THead>
              <TBody>
                {(stats?.pendingList || []).map((row) => (
                  <TR key={row.id}>
                    <TD>{row.flat_number}</TD>
                    <TD>{row.owner_name || "-"}</TD>
                    <TD>{row.month}/{row.year}</TD>
                    <TD className="font-semibold">{currency(row.amount)}</TD>
                    <TD><Badge variant="warning">{row.status}</Badge></TD>
                  </TR>
                ))}
                {stats && stats.pendingList?.length === 0 ? (
                  <TR><TD className="text-slate-500" colSpan={5}>No pending bills right now</TD></TR>
                ) : null}
              </TBody>
            </Table>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Recent Payments</CardTitle>
              <Badge variant="success">Latest 10</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.recentPayments || []).map((payment) => (
                <div key={payment.id} className="rounded-[1.3rem] bg-slate-50 p-4">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="font-semibold text-slate-950">Flat {payment.flat_number}</div>
                      <div className="text-sm text-slate-500">{payment.month}/{payment.year} by {payment.payment_mode || "manual"}</div>
                    </div>
                    <div className="text-right">
                      <div className="font-semibold text-slate-950">{currency(payment.amount)}</div>
                      <div className="text-xs text-slate-400">{shortDate(payment.created_at)}</div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-3">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <CardTitle>Ownership Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.ownershipChanges || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] border border-slate-100 bg-white/80 p-4">
                  <div className="font-semibold text-slate-950">Flat {item.flat_number}</div>
                  <div className="mt-1 text-sm text-slate-600">{item.owner_name}</div>
                  <div className="mt-2 text-xs text-slate-400">
                    {shortDate(item.starts_on)} {item.ends_on ? `to ${shortDate(item.ends_on)}` : "onward"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <CardTitle>Society Move History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.societyMoves || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] border border-slate-100 bg-white/80 p-4">
                  <div className="font-semibold text-slate-950">Flat {item.flat_number}</div>
                  <div className="mt-1 text-sm text-slate-600">{item.society_name}</div>
                  <div className="mt-2 text-xs text-slate-400">
                    {shortDate(item.starts_on)} {item.ends_on ? `to ${shortDate(item.ends_on)}` : "active"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <CardTitle>Latest Notifications</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(stats?.latestNotifications || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] bg-slate-900 p-4 text-white">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold">{item.title}</div>
                    <Badge variant={item.audience_type === "selected" ? "warning" : "info"}>
                      {item.audience_type}
                    </Badge>
                  </div>
                  <div className="mt-2 text-sm text-slate-300">{item.message}</div>
                  <div className="mt-3 text-xs text-slate-400">
                    {shortDate(item.created_at)} • {item.targeted_users} targeted recipient(s)
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Subscription Plan Snapshots</CardTitle>
              <Badge variant="info">{stats?.tableHealth?.subscriptionPlans || 0} plan rows</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <THead>
                <tr>
                  <TH>Flat Type</TH>
                  <TH>Amount</TH>
                  <TH>Effective From</TH>
                  <TH>Effective To</TH>
                  <TH>Latest Version</TH>
                  <TH>Breakdown Items</TH>
                </tr>
              </THead>
              <TBody>
                {(stats?.planSnapshots || []).map((plan) => (
                  <TR key={`${plan.id}-${plan.effective_from}`}>
                    <TD>{plan.flat_type}</TD>
                    <TD className="font-semibold">{currency(plan.monthly_amount)}</TD>
                    <TD>{shortDate(plan.effective_from)}</TD>
                    <TD>{plan.effective_to ? shortDate(plan.effective_to) : "Active"}</TD>
                    <TD>{plan.latest_version}</TD>
                    <TD>{plan.latest_breakdown_items}</TD>
                  </TR>
                ))}
                {stats && stats.planSnapshots?.length === 0 ? (
                  <TR><TD className="text-slate-500" colSpan={6}>No subscription snapshots yet</TD></TR>
                ) : null}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
