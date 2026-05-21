"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import UserNav from "../../components/UserNav";
import PageIntro from "../../components/PageIntro";
import { clearAuthCookies, updateAuthUser } from "../../services/cookies";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Badge from "../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../components/ui/Table";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

export default function UserProfile() {
  const user = useAuthGuard("resident");
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [message, setMessage] = useState("");
  const [passForm, setPassForm] = useState({ current_password: "", new_password: "" });
  const [passMsg, setPassMsg] = useState("");
  const [requestForm, setRequestForm] = useState({ request_type: "GENERAL", subject: "", description: "", priority: "NORMAL" });
  const [requestMsg, setRequestMsg] = useState("");
  const [classification, setClassification] = useState(null);
  const [classifying, setClassifying] = useState(false);
  const [requests, setRequests] = useState([]);
  const [statement, setStatement] = useState(null);

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", email: user.email || "", phone: user.phone || "" });
    }
  }, [user]);

  useEffect(() => {
    loadOperations();
  }, []);

  async function loadOperations() {
    try {
      const [requestData, statementData] = await Promise.all([
        apiRequestAuth("/api/user/requests"),
        apiRequestAuth("/api/user/statement")
      ]);
      setRequests(requestData);
      setStatement(statementData);
    } catch {
      // ignore
    }
  }

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setMessage("");
    try {
      const res = await apiRequestAuth("/api/user/profile", {
        method: "PUT",
        body: JSON.stringify(form)
      });
      updateAuthUser(res);
      setMessage("Profile updated");
    } catch (err) {
      setMessage("Update failed");
    }
  }

  async function onChangePassword(e) {
    e.preventDefault();
    setPassMsg("");
    try {
      await apiRequestAuth("/api/user/profile/password", {
        method: "PUT",
        body: JSON.stringify(passForm)
      });
      setPassMsg("Password updated");
      setPassForm({ current_password: "", new_password: "" });
    } catch (err) {
      setPassMsg("Password update failed");
    }
  }

  async function submitRequest(e) {
    e.preventDefault();
    setRequestMsg("");
    try {
      const created = await apiRequestAuth("/api/user/requests", {
        method: "POST",
        body: JSON.stringify(requestForm)
      });
      setRequests((current) => [created, ...current]);
      setRequestForm({ request_type: "GENERAL", subject: "", description: "", priority: "NORMAL" });
      setRequestMsg("Request submitted");
    } catch (err) {
      setRequestMsg(err.message || "Request failed");
    }
  }

  async function classifyRequest() {
    setClassifying(true);
    setRequestMsg("");
    try {
      const data = await apiRequestAuth("/api/user/requests/classify", {
        method: "POST",
        body: JSON.stringify({
          subject: requestForm.subject,
          description: requestForm.description
        })
      });
      setClassification(data.classification);
      setRequestForm((current) => ({
        ...current,
        request_type: data.classification.request_type,
        priority: data.classification.priority
      }));
      setRequestMsg(`AI suggestion applied: ${data.classification.request_type}, ${data.classification.priority}`);
    } catch (err) {
      setRequestMsg(err.message || "AI classification failed");
    } finally {
      setClassifying(false);
    }
  }

  return (
    <main className="dashboard-shell mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <UserNav />
      <PageIntro
        eyebrow="Account Settings"
        title="Update your resident profile, raise requests, and download your payment picture."
        description="This page now doubles as a self-service hub for disputes, profile changes, issues, and your payment statement."
        badge={user?.email || "Resident account"}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_1fr]">
        <div className="space-y-6">
          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Resident Details</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Edit your primary contact information.</p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
                <Input name="name" placeholder="Name" value={form.name} onChange={onChange} />
                <Input name="email" placeholder="Email" value={form.email} onChange={onChange} />
                <Input className="sm:col-span-2" name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
                <Button className="sm:col-span-2 sm:w-fit" type="submit" variant="success">Save Profile</Button>
              </form>
              {message ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{message}</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Password</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Change your password to keep the account secure.</p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={onChangePassword} className="grid gap-3">
                <Input
                  name="current_password"
                  type="password"
                  placeholder="Current Password"
                  value={passForm.current_password}
                  onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })}
                />
                <Input
                  name="new_password"
                  type="password"
                  placeholder="New Password"
                  value={passForm.new_password}
                  onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })}
                />
                <Button className="w-full sm:w-fit" type="submit" variant="success">Change Password</Button>
              </form>
              {passMsg ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{passMsg}</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Self-Service Request</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Raise payment disputes, profile corrections, or building issues without calling admin.</p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitRequest} className="grid gap-3">
                <div className="grid gap-3 sm:grid-cols-2">
                  <Select value={requestForm.request_type} onChange={(e) => setRequestForm({ ...requestForm, request_type: e.target.value })}>
                    <option value="GENERAL">General</option>
                    <option value="ISSUE">Issue</option>
                    <option value="PAYMENT_DISPUTE">Payment Dispute</option>
                    <option value="PROFILE_REQUEST">Profile Request</option>
                  </Select>
                  <Select value={requestForm.priority} onChange={(e) => setRequestForm({ ...requestForm, priority: e.target.value })}>
                    <option value="LOW">Low</option>
                    <option value="NORMAL">Normal</option>
                    <option value="HIGH">High</option>
                    <option value="URGENT">Urgent</option>
                  </Select>
                </div>
                <Input value={requestForm.subject} placeholder="Subject" onChange={(e) => setRequestForm({ ...requestForm, subject: e.target.value })} />
                <Input value={requestForm.description} placeholder="Describe your request" onChange={(e) => setRequestForm({ ...requestForm, description: e.target.value })} />
                <div className="flex flex-wrap gap-3">
                  <Button
                    className="w-full sm:w-fit"
                    type="button"
                    variant="outline"
                    disabled={classifying || !requestForm.subject.trim()}
                    onClick={classifyRequest}
                  >
                    {classifying ? "Classifying..." : "AI Suggest Classification"}
                  </Button>
                  <Button className="w-full sm:w-fit" type="submit" variant="success">Submit Request</Button>
                </div>
                {classification ? (
                  <div className="rounded-[1rem] bg-slate-900 p-4 text-white">
                    <div className="text-xs uppercase tracking-[0.18em] text-slate-300">
                      {classification.request_type} • {classification.priority}
                    </div>
                    <div className="mt-2 text-sm text-slate-200">{classification.summary}</div>
                    <div className="mt-2 text-xs text-slate-400">{classification.admin_note}</div>
                  </div>
                ) : null}
              </form>
              {requestMsg ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{requestMsg}</p> : null}
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Downloadable Statement</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Track total paid, pending cycles, and the payment timeline for your flat.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Total Paid</div>
                  <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{currency(statement?.summary?.total_paid)}</div>
                </div>
                <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-900/70">
                  <div className="text-xs font-semibold uppercase tracking-[0.18em] text-slate-500">Pending</div>
                  <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{currency(statement?.summary?.total_pending)}</div>
                  <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{statement?.summary?.pending_cycles || 0} cycles</div>
                </div>
              </div>
              <Table>
                <THead>
                  <tr>
                    <TH>Month</TH>
                    <TH>Amount</TH>
                    <TH>Mode</TH>
                  </tr>
                </THead>
                <TBody>
                  {(statement?.payments || []).slice(0, 6).map((item) => (
                    <TR key={item.id}>
                      <TD>{item.month}/{item.year}</TD>
                      <TD>{currency(item.amount)}</TD>
                      <TD>{item.payment_mode || "-"}</TD>
                    </TR>
                  ))}
                  {!(statement?.payments || []).length ? <TR><TD colSpan={3} className="py-8 text-center text-slate-500">No payment history yet.</TD></TR> : null}
                </TBody>
              </Table>
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Request History</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">See the status of your disputes and service requests.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {requests.map((item) => (
                <div key={item.id} className="rounded-[1.2rem] border border-slate-200/80 bg-white/75 p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">{item.subject}</div>
                      <div className="mt-1 text-sm text-slate-500 dark:text-slate-400">{item.request_type} • {item.priority}</div>
                      <div className="mt-2 text-sm text-slate-600 dark:text-slate-300">{item.description || "No description provided."}</div>
                    </div>
                    <Badge variant={item.status === "RESOLVED" ? "success" : "info"}>{item.status}</Badge>
                  </div>
                </div>
              ))}
              {requests.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No requests submitted yet.</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Session</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign out from this browser session.</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-300">Sign out from this device and return to the home page.</p>
              <Button
                variant="outline"
                onClick={() => {
                  clearAuthCookies();
                  router.push("/");
                }}
              >
                Logout
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </main>
  );
}
