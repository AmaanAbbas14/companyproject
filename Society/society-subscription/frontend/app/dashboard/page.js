"use client";

import { useEffect, useState } from "react";
import UserNav from "../../components/UserNav";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";
import FcmRegister from "../../components/FcmRegister";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../components/ui/Table";
import Badge from "../../components/ui/Badge";

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function shortDate(value) {
  if (!value) return "-";
  return new Date(value).toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

function statusVariant(status) {
  if (status === "PAID") return "success";
  if (status === "PENDING") return "warning";
  return "neutral";
}

function chatErrorMessage(err) {
  const message = String(err?.message || "").toLowerCase();

  if (err?.status === 429 || message.includes("quota")) {
    return "The assistant is temporarily unavailable because the AI quota has been exhausted. Please try again later or contact the admin.";
  }

  if (err?.status === 503 || message.includes("openai_api_key") || message.includes("not configured")) {
    return "The assistant is not configured yet. Please ask the admin to finish the AI setup.";
  }

  if (err?.status === 401 || err?.status === 403) {
    return "Your session expired while contacting the assistant. Please sign in again and retry.";
  }

  return "I could not answer that right now. Please try again in a moment.";
}

function HeroCard({ title, subtitle, action, children }) {
  return (
    <section className="relative overflow-hidden rounded-[2rem] border border-white/60 bg-slate-950 px-6 py-8 text-white shadow-[var(--shadow-strong)] sm:px-8">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.28),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(34,197,94,0.22),transparent_30%)]" />
      <div className="relative">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <div className="text-xs uppercase tracking-[0.28em] text-emerald-100/75">Resident Dashboard</div>
            <h1 className="mt-3 text-4xl font-semibold sm:text-5xl">{title}</h1>
            <p className="mt-4 text-sm leading-6 text-slate-200 sm:text-base">{subtitle}</p>
          </div>
          {action}
        </div>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

function SummaryCard({ label, value, hint, tone = "bg-white/80" }) {
  return (
    <div className={`glass-panel rounded-[1.6rem] ${tone} p-5`}>
      <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500">{label}</div>
      <div className="mt-3 text-3xl font-semibold text-slate-950">{value}</div>
      <div className="mt-2 text-sm text-slate-600">{hint}</div>
    </div>
  );
}

export default function UserDashboard() {
  useAuthGuard("resident");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [chatLoading, setChatLoading] = useState(false);
  const [chatMessages, setChatMessages] = useState([
    {
      role: "assistant",
      text: "Ask about your dues, current bill, recent payments, or notifications."
    }
  ]);

  useEffect(() => {
    async function load() {
      try {
        const res = await apiRequestAuth("/api/user/dashboard");
        setData(res);
      } catch (err) {
        if (err.status === 401 || err.status === 403) return;
        setError("Failed to load dashboard");
      }
    }
    load();
  }, []);

  async function sendChat() {
    const question = chatInput.trim();
    if (!question) return;
    setChatLoading(true);
    setChatMessages((current) => [...current, { role: "user", text: question }]);
    setChatInput("");
    try {
      const data = await apiRequestAuth("/api/user/ai/chat", {
        method: "POST",
        body: JSON.stringify({ question })
      });
      setChatMessages((current) => [...current, { role: "assistant", text: data.reply.answer }]);
    } catch (err) {
      setChatMessages((current) => [...current, { role: "assistant", text: chatErrorMessage(err) }]);
    } finally {
      setChatLoading(false);
    }
  }

  const currentSociety = data?.societyTimeline?.[0] || null;
  const currentResidentAssignment = data?.residentTimeline?.[0] || null;
  const currentOwner = data?.ownershipTimeline?.[0] || null;
  const payHref = data?.recentBills?.[0]
    ? `/pay-now?month=${data.recentBills[0].month}&year=${data.recentBills[0].year}`
    : "/pay-now";

  return (
    <main className="dashboard-shell mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <UserNav />

      <HeroCard
        title={data?.flat ? `Flat ${data.flat.flat_number} at a glance` : "Resident dashboard"}
        subtitle={
          data?.flat
            ? `Track your current billing cycle, plan breakdown, society history, and payment readiness from one place.`
            : "Your account is active, but a flat is not linked yet. Once the admin maps your profile to a flat, billing and society details will show here."
        }
        action={
          data?.pending?.total > 0 ? (
            <a
              href={payHref}
              className="inline-flex items-center justify-center rounded-full bg-white px-5 py-3 text-sm font-semibold text-emerald-800 transition hover:bg-emerald-50"
            >
              Pay pending {currency(data.pending.total)}
            </a>
          ) : (
            <div className="glass-panel rounded-full px-4 py-2 text-sm text-slate-100">
              {data?.notificationTokenCount ? `${data.notificationTokenCount} notification device linked` : "Notifications not linked yet"}
            </div>
          )
        }
      >
        <div className="grid gap-4 md:grid-cols-3">
          <SummaryCard
            label="Pending amount"
            value={data ? currency(data.pending.total) : "--"}
            hint={data ? `${data.pending.count} pending bill(s)` : "Loading"}
            tone="bg-white/88"
          />
          <SummaryCard
            label="Paid till date"
            value={data ? currency(data.paid.total) : "--"}
            hint={data ? `${data.paid.count} bill(s) cleared` : "Loading"}
            tone="bg-emerald-50/95"
          />
          <SummaryCard
            label="Current plan"
            value={data?.activePlan ? currency(data.activePlan.monthly_amount) : "--"}
            hint={data?.activePlan ? `${data.activePlan.flat_type} • version ${data.activePlan.version_no || 1}` : "No active plan found"}
            tone="bg-cyan-50/95"
          />
        </div>
      </HeroCard>

      {error ? <p className="mt-4 text-sm text-red-600">{error}</p> : null}

      {!data?.flat ? (
        <div className="mt-6 rounded-[1.6rem] border border-amber-200 bg-amber-50 p-5 text-sm text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200">
          Your account is not linked to a flat yet. Ask admin to assign your resident profile to a flat so billing, payments, and plan details can appear here.
        </div>
      ) : null}

      <section className="mt-8 grid gap-4 xl:grid-cols-[1.35fr_0.65fr]">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Current Month Status</CardTitle>
              <Badge variant={statusVariant(data?.currentBill?.status)}>{data?.currentBill?.status || "NOT GENERATED"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {data?.currentBill ? (
              <div className="grid gap-3 md:grid-cols-4">
                <div className="rounded-[1.2rem] bg-slate-50 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Billing month</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950 dark:text-slate-100">{data.currentBill.month}/{data.currentBill.year}</div>
                </div>
                <div className="rounded-[1.2rem] bg-slate-50 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Amount</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950 dark:text-slate-100">{currency(data.currentBill.amount)}</div>
                </div>
                <div className="rounded-[1.2rem] bg-slate-50 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Payment mode</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950 dark:text-slate-100">{data.currentBill.payment_mode_paid || data.currentBill.payment_mode || "-"}</div>
                </div>
                <div className="rounded-[1.2rem] bg-slate-50 p-4">
                  <div className="text-xs uppercase tracking-[0.18em] text-slate-500 dark:text-slate-400">Payment date</div>
                  <div className="mt-2 text-lg font-semibold text-slate-950 dark:text-slate-100">{data.currentBill.payment_created_at ? shortDate(data.currentBill.payment_created_at) : "-"}</div>
                </div>
              </div>
            ) : (
              <div className="rounded-[1.3rem] border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No current month record has been generated yet for {data?.currentMonth}/{data?.currentYear}.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Linked Profile</CardTitle>
              <Badge variant="info">{data?.flat?.flat_type || "Resident"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3 text-sm">
              <div className="rounded-[1.2rem] bg-white/80 p-4">
                <div className="text-slate-500 dark:text-slate-400">Flat</div>
                <div className="mt-1 font-semibold text-slate-950 dark:text-slate-100">{data?.flat?.flat_number || "-"}</div>
              </div>
              <div className="rounded-[1.2rem] bg-white/80 p-4">
                <div className="text-slate-500 dark:text-slate-400">Society</div>
                <div className="mt-1 font-semibold text-slate-950 dark:text-slate-100">{currentSociety?.society_name || data?.flat?.society_name || "Not assigned"}</div>
              </div>
              <div className="rounded-[1.2rem] bg-white/80 p-4">
                <div className="text-slate-500 dark:text-slate-400">Owner on file</div>
                <div className="mt-1 font-semibold text-slate-950 dark:text-slate-100">{currentOwner?.owner_name || data?.flat?.owner_name || "-"}</div>
              </div>
              <div className="rounded-[1.2rem] bg-white/80 p-4">
                <div className="text-slate-500 dark:text-slate-400">Resident assignment</div>
                <div className="mt-1 font-semibold text-slate-950 dark:text-slate-100">{currentResidentAssignment?.assignment_type || "resident"}</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-[1fr_1fr]">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Current Subscription Breakdown</CardTitle>
              <Badge variant="success">{data?.activePlan ? "Active plan" : "Unavailable"}</Badge>
            </div>
          </CardHeader>
          <CardContent>
            {data?.activePlan ? (
              <div>
                <div className="rounded-[1.4rem] bg-slate-900 p-5 text-white">
                  <div className="text-xs uppercase tracking-[0.24em] text-slate-300">Plan snapshot</div>
                  <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
                    <div>
                      <div className="text-3xl font-semibold">{currency(data.activePlan.monthly_amount)}</div>
                      <div className="mt-1 text-sm text-slate-300">
                        Effective from {shortDate(data.activePlan.effective_from)}
                        {data.activePlan.effective_to ? ` to ${shortDate(data.activePlan.effective_to)}` : ""}
                      </div>
                    </div>
                    <Badge variant="info">Version {data.activePlan.version_no || 1}</Badge>
                  </div>
                </div>
                <div className="mt-4 space-y-3">
                  {(data.activePlan.breakdown || []).map((item, index) => (
                    <div key={`${item.label}-${index}`} className="flex items-center justify-between gap-3 rounded-[1.2rem] bg-slate-50 px-4 py-3">
                      <span className="text-sm text-slate-700 dark:text-slate-300">{item.label}</span>
                      <span className="font-semibold text-slate-950 dark:text-slate-100">{currency(item.amount)}</span>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="rounded-[1.3rem] border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                No active subscription plan found for your flat type.
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Recent Notifications</CardTitle>
              <Badge variant="info">{data?.notifications?.length || 0} shown</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(data?.notifications || []).map((note) => (
                <div key={note.id} className="rounded-[1.2rem] border border-slate-100 bg-white/85 p-4 dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="flex items-center justify-between gap-3">
                    <div className="font-semibold text-slate-950 dark:text-slate-100">{note.title}</div>
                    <Badge variant={note.audience_type === "selected" ? "warning" : "neutral"}>
                      {note.audience_type}
                    </Badge>
                  </div>
                  <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">{note.message}</div>
                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">{shortDate(note.created_at)}</div>
                </div>
              ))}
              {data && data.notifications?.length === 0 ? (
                <div className="rounded-[1.3rem] border border-dashed border-slate-200 p-5 text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
                  No notifications yet.
                </div>
              ) : null}
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Resident AI Assistant</CardTitle>
              <Badge variant="info">Account-aware</Badge>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              <div className="max-h-72 space-y-3 overflow-y-auto rounded-[1.2rem] bg-slate-50 p-4">
                {chatMessages.map((item, index) => (
                  <div
                    key={`${item.role}-${index}`}
                    className={item.role === "user"
                      ? "ml-auto max-w-[85%] rounded-[1rem] bg-emerald-600 px-4 py-3 text-sm text-white"
                      : "max-w-[85%] rounded-[1rem] bg-white px-4 py-3 text-sm text-slate-700"
                    }
                  >
                    {item.text}
                  </div>
                ))}
              </div>
              <div className="flex flex-col gap-3 sm:flex-row">
                <input
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white/95 px-3.5 text-sm text-slate-900 outline-none transition-all duration-150 placeholder:text-slate-400 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10"
                  placeholder="Example: What is my current due?"
                  value={chatInput}
                  onChange={(e) => setChatInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      sendChat();
                    }
                  }}
                />
                <button
                  type="button"
                  className="inline-flex h-11 items-center justify-center rounded-xl bg-emerald-600 px-4 text-sm font-medium text-white transition hover:bg-emerald-700 disabled:pointer-events-none disabled:opacity-60"
                  disabled={chatLoading || !chatInput.trim()}
                  onClick={sendChat}
                >
                  {chatLoading ? "Thinking..." : "Ask"}
                </button>
              </div>
            </div>
          </CardContent>
        </Card>
      </section>

      <section className="mt-8 grid gap-4 xl:grid-cols-3">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <CardTitle>Society Timeline</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(data?.societyTimeline || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                  <div className="font-semibold text-slate-950 dark:text-slate-100">{item.society_name}</div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.society_code || "No code"} {item.society_address ? `• ${item.society_address}` : ""}</div>
                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {shortDate(item.starts_on)} {item.ends_on ? `to ${shortDate(item.ends_on)}` : "active"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <CardTitle>Resident Assignment History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(data?.residentTimeline || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                  <div className="font-semibold text-slate-950 dark:text-slate-100">{item.name}</div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.assignment_type}</div>
                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {shortDate(item.starts_on)} {item.ends_on ? `to ${shortDate(item.ends_on)}` : "active"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <CardTitle>Ownership History</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {(data?.ownershipTimeline || []).map((item) => (
                <div key={item.id} className="rounded-[1.2rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                  <div className="font-semibold text-slate-950 dark:text-slate-100">{item.owner_name}</div>
                  <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">{item.owner_email || "No email on file"}</div>
                  <div className="mt-3 text-xs text-slate-400 dark:text-slate-500">
                    {shortDate(item.starts_on)} {item.ends_on ? `to ${shortDate(item.ends_on)}` : "active"}
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </section>

      <FcmRegister />

      <section className="mt-8">
        <Card className="glass-panel rounded-[1.75rem] border-white/50 bg-white/70">
          <CardHeader className="border-white/40 dark:border-slate-700/60">
            <div className="flex items-center justify-between gap-3">
              <CardTitle>Recent Bills</CardTitle>
              <Badge variant="neutral">Last 6</Badge>
            </div>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <THead>
                <tr>
                  <TH>Month</TH>
                  <TH>Amount</TH>
                  <TH>Status</TH>
                  <TH>Mode</TH>
                </tr>
              </THead>
              <TBody>
                {(data?.recentBills || []).map((r) => (
                  <TR key={r.id}>
                    <TD>{r.month}/{r.year}</TD>
                    <TD className="font-semibold">{currency(r.amount)}</TD>
                    <TD>
                      <Badge variant={statusVariant(r.status)}>{r.status}</Badge>
                    </TD>
                    <TD>{r.payment_mode_paid || r.payment_mode || "-"}</TD>
                  </TR>
                ))}
                {data && data.recentBills?.length === 0 ? (
                  <TR><TD className="text-slate-500 dark:text-slate-400" colSpan={4}>No bills yet</TD></TR>
                ) : null}
              </TBody>
            </Table>
          </CardContent>
        </Card>
      </section>
    </main>
  );
}
