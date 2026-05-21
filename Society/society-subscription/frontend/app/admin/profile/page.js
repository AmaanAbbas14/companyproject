"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import { clearAuthCookies, updateAuthUser } from "../../../services/cookies";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

const ROLE_OPTIONS = ["resident", "accountant", "manager", "admin", "super_admin"];
const PAGE_SIZE = 4;

function currency(value) {
  return `₹${Number(value || 0).toLocaleString("en-IN")}`;
}

function paginate(items, page, pageSize = PAGE_SIZE) {
  const total = items.length;
  const totalPages = Math.max(Math.ceil(total / pageSize), 1);
  const safePage = Math.min(Math.max(page, 1), totalPages);
  const start = (safePage - 1) * pageSize;

  return {
    items: items.slice(start, start + pageSize),
    page: safePage,
    total,
    totalPages
  };
}

function Pager({ page, totalPages, total, onPrev, onNext }) {
  if (total <= PAGE_SIZE) return null;

  return (
    <div className="mt-4 flex items-center justify-between gap-3 text-sm text-slate-500 dark:text-slate-400">
      <div>Page {page} of {totalPages}</div>
      <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={page <= 1} onClick={onPrev}>Prev</Button>
        <Button size="sm" variant="outline" disabled={page >= totalPages} onClick={onNext}>Next</Button>
      </div>
    </div>
  );
}

export default function AdminProfile() {
  const user = useAuthGuard("admin");
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [message, setMessage] = useState("");
  const [passForm, setPassForm] = useState({ current_password: "", new_password: "" });
  const [passMsg, setPassMsg] = useState("");
  const [users, setUsers] = useState([]);
  const [roleMsg, setRoleMsg] = useState("");
  const [auditLogs, setAuditLogs] = useState([]);
  const [requests, setRequests] = useState([]);
  const [defaulters, setDefaulters] = useState([]);
  const [paymentLogs, setPaymentLogs] = useState([]);
  const [noteDrafts, setNoteDrafts] = useState({});
  const [reminderDrafts, setReminderDrafts] = useState({});
  const [reminderLoadingId, setReminderLoadingId] = useState(null);
  const [listPages, setListPages] = useState({
    users: 1,
    requests: 1,
    defaulters: 1,
    paymentLogs: 1,
    auditLogs: 1
  });

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", email: user.email || "", phone: user.phone || "" });
    }
  }, [user]);

  useEffect(() => {
    loadOperationalData();
  }, []);

  async function loadOperationalData() {
    try {
      const [userData, auditData, requestData, defaulterData, paymentData] = await Promise.all([
        apiRequestAuth("/api/admin/users"),
        apiRequestAuth("/api/admin/audit-logs?limit=50"),
        apiRequestAuth("/api/admin/resident-requests"),
        apiRequestAuth("/api/admin/defaulters"),
        apiRequestAuth("/api/admin/payment-event-logs?limit=50")
      ]);
      setUsers(userData);
      setAuditLogs(auditData);
      setRequests(requestData);
      setDefaulters(defaulterData);
      setPaymentLogs(paymentData);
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
      const res = await apiRequestAuth("/api/admin/profile", {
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
      await apiRequestAuth("/api/admin/profile/password", {
        method: "PUT",
        body: JSON.stringify(passForm)
      });
      setPassMsg("Password updated");
      setPassForm({ current_password: "", new_password: "" });
    } catch (err) {
      setPassMsg(err.message || "Password update failed");
    }
  }

  async function updateRole(targetUser, nextRole) {
    setRoleMsg("");
    try {
      const updated = await apiRequestAuth(`/api/admin/users/${targetUser.id}/role`, {
        method: "PUT",
        body: JSON.stringify({ role: nextRole })
      });
      setUsers((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      if (user && user.id === updated.id) {
        updateAuthUser({ ...user, role: updated.role });
      }
      setRoleMsg(`Updated ${updated.email} to ${updated.role}`);
    } catch (err) {
      setRoleMsg(err.message || "Role update failed");
    }
  }

  async function updateRequestStatus(requestId, status) {
    try {
      const updated = await apiRequestAuth(`/api/admin/resident-requests/${requestId}`, {
        method: "PUT",
        body: JSON.stringify({ status })
      });
      setRequests((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setRoleMsg(err.message || "Request update failed");
    }
  }

  async function addRecoveryNote(defaulter) {
    const note = noteDrafts[defaulter.monthly_record_id];
    if (!note) return;
    try {
      const created = await apiRequestAuth("/api/admin/defaulters/notes", {
        method: "POST",
        body: JSON.stringify({
          flat_id: defaulter.flat_id,
          monthly_record_id: defaulter.monthly_record_id,
          note,
          recovery_status: "FOLLOW_UP"
        })
      });
      setDefaulters((current) =>
        current.map((item) =>
          item.monthly_record_id === defaulter.monthly_record_id
            ? { ...item, recovery_notes: [created, ...(item.recovery_notes || [])] }
            : item
        )
      );
      setNoteDrafts((current) => ({ ...current, [defaulter.monthly_record_id]: "" }));
    } catch (err) {
      setRoleMsg(err.message || "Recovery note failed");
    }
  }

  async function generateReminder(defaulter) {
    setReminderLoadingId(defaulter.monthly_record_id);
    try {
      const data = await apiRequestAuth("/api/admin/ai/payment-reminder", {
        method: "POST",
        body: JSON.stringify({
          monthly_record_id: defaulter.monthly_record_id,
          tone: "firm",
          language: "english"
        })
      });
      setReminderDrafts((current) => ({
        ...current,
        [defaulter.monthly_record_id]: data.reminder
      }));
    } catch (err) {
      setRoleMsg(err.message || "Reminder generation failed");
    } finally {
      setReminderLoadingId(null);
    }
  }

  function setListPage(key, updater) {
    setListPages((current) => ({
      ...current,
      [key]: typeof updater === "function" ? updater(current[key]) : updater
    }));
  }

  const pagedUsers = paginate(users, listPages.users);
  const pagedRequests = paginate(requests, listPages.requests);
  const pagedDefaulters = paginate(defaulters, listPages.defaulters);
  const pagedPaymentLogs = paginate(paymentLogs, listPages.paymentLogs);
  const pagedAuditLogs = paginate(auditLogs, listPages.auditLogs);

  return (
    <main className="dashboard-shell mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Admin Settings"
        title="Manage your profile, security, roles, escalations, and finance operations from one screen."
        description="Use this control center to handle staff roles, resident requests, recovery follow-ups, payment events, and the admin audit trail."
        badge={user?.email || "Admin account"}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.86fr_1.14fr]">
        <div className="space-y-6">
          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Admin Details</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Keep your name, email, and phone updated.</p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
                <Input name="name" placeholder="Name" value={form.name} onChange={onChange} />
                <Input name="email" placeholder="Email" value={form.email} onChange={onChange} />
                <Input className="sm:col-span-2" name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
                <Button className="sm:col-span-2 sm:w-fit" type="submit">Save Profile</Button>
              </form>
              {message ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{message}</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Password</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Reset the admin password for this account.</p>
              </div>
            </CardHeader>
            <CardContent>
              <form onSubmit={onChangePassword} className="grid gap-3">
                <Input
                  name="current_password"
                  type="password"
                  placeholder="Old Password"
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
                <Button className="w-full sm:w-fit" type="submit">Change Password</Button>
              </form>
              {passMsg ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{passMsg}</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Session</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Sign out from the admin portal on this device.</p>
              </div>
            </CardHeader>
            <CardContent className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-slate-600 dark:text-slate-300">Log out of the admin portal on this device.</p>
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

        <div className="space-y-6">
          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Role System</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Assign super admin, admin, manager, accountant, or resident access per account.</p>
              </div>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {pagedUsers.items.map((item) => (
                  <div
                    key={item.id}
                    className="grid gap-4 rounded-[1.2rem] border border-slate-200/80 bg-white/75 p-4 dark:border-slate-700/70 dark:bg-slate-900/60 lg:grid-cols-[1fr_auto]"
                  >
                    <div className="min-w-0 text-sm">
                      <div className="font-semibold text-slate-950 dark:text-slate-100">{item.name || "Unnamed user"}</div>
                      <div className="break-all text-slate-600 dark:text-slate-300">
                        {item.email || "No email"} {item.google_id ? "• Google linked" : ""}
                      </div>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Badge variant={item.role === "resident" ? "neutral" : "info"}>Current: {item.role}</Badge>
                      <Select
                        className="min-w-[170px]"
                        value={item.role}
                        onChange={(e) => updateRole(item, e.target.value)}
                      >
                        {ROLE_OPTIONS.map((role) => (
                          <option key={role} value={role}>{role}</option>
                        ))}
                      </Select>
                    </div>
                  </div>
                ))}
                {users.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No users found.</p> : null}
              </div>
              <Pager
                page={pagedUsers.page}
                totalPages={pagedUsers.totalPages}
                total={pagedUsers.total}
                onPrev={() => setListPage("users", (current) => current - 1)}
                onNext={() => setListPage("users", (current) => current + 1)}
              />
              {roleMsg ? <p className="mt-3 text-sm text-slate-700 dark:text-slate-300">{roleMsg}</p> : null}
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Resident Requests</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Review profile requests, disputes, and service issues raised by residents.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-3">
              {pagedRequests.items.map((item) => (
                <div key={item.id} className="rounded-[1.2rem] border border-slate-200/80 bg-white/75 p-4 dark:border-slate-700/70 dark:bg-slate-900/60">
                  <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <div className="space-y-1">
                      <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">{item.subject}</div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        {item.name} • {item.request_type} • {item.flat_number || "Unassigned flat"}
                      </div>
                      <div className="text-sm text-slate-600 dark:text-slate-300">{item.description || "No description provided."}</div>
                    </div>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                      <Badge variant={item.status === "RESOLVED" ? "success" : "info"}>{item.status}</Badge>
                      <Select value={item.status} onChange={(e) => updateRequestStatus(item.id, e.target.value)}>
                        <option value="OPEN">OPEN</option>
                        <option value="IN_REVIEW">IN_REVIEW</option>
                        <option value="RESOLVED">RESOLVED</option>
                        <option value="REJECTED">REJECTED</option>
                      </Select>
                    </div>
                  </div>
                </div>
              ))}
              {requests.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No resident requests yet.</p> : null}
              <Pager
                page={pagedRequests.page}
                totalPages={pagedRequests.totalPages}
                total={pagedRequests.total}
                onPrev={() => setListPage("requests", (current) => current - 1)}
                onNext={() => setListPage("requests", (current) => current + 1)}
              />
            </CardContent>
          </Card>

          <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
            <CardHeader className="border-white/40 dark:border-slate-700/60">
              <div>
                <CardTitle>Defaulter Management</CardTitle>
                <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Track overdue flats, repeat late patterns, and recovery notes.</p>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {pagedDefaulters.items.map((item) => (
                <div key={item.monthly_record_id} className="rounded-[1.2rem] border border-amber-200/70 bg-white/80 p-4 dark:border-amber-900/50 dark:bg-slate-900/60">
                  <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                    <div>
                      <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">
                        {item.flat_number} • {currency(item.amount)} pending for {item.month}/{item.year}
                      </div>
                      <div className="text-sm text-slate-500 dark:text-slate-400">
                        {item.resident_name || "No resident linked"} • repeat late cycles {item.repeat_late_cycles}
                      </div>
                    </div>
                    <Badge variant="warning">Pending cycles: {item.pending_cycles}</Badge>
                  </div>
                  <div className="mt-3 flex flex-col gap-2 lg:flex-row">
                    <Input
                      value={noteDrafts[item.monthly_record_id] || ""}
                      placeholder="Add recovery note"
                      onChange={(e) => setNoteDrafts((current) => ({ ...current, [item.monthly_record_id]: e.target.value }))}
                    />
                    <Button className="lg:w-auto" onClick={() => addRecoveryNote(item)}>Save Note</Button>
                    <Button
                      className="lg:w-auto"
                      variant="outline"
                      onClick={() => generateReminder(item)}
                    >
                      {reminderLoadingId === item.monthly_record_id ? "Generating..." : "AI Reminder"}
                    </Button>
                  </div>
                  {reminderDrafts[item.monthly_record_id] ? (
                    <div className="mt-3 rounded-[1rem] bg-slate-900 p-4 text-white">
                      <div className="text-xs uppercase tracking-[0.18em] text-slate-300">
                        {reminderDrafts[item.monthly_record_id].title}
                      </div>
                      <div className="mt-2 text-sm text-slate-200">
                        {reminderDrafts[item.monthly_record_id].message}
                      </div>
                    </div>
                  ) : null}
                  {item.recovery_notes?.length ? (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {item.recovery_notes.slice(0, 3).map((note) => (
                        <div key={note.id} className="rounded-full bg-slate-100 px-3 py-1 text-xs text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {note.recovery_status}: {note.note}
                        </div>
                      ))}
                    </div>
                  ) : null}
                </div>
              ))}
              {defaulters.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No active defaulters right now.</p> : null}
              <Pager
                page={pagedDefaulters.page}
                totalPages={pagedDefaulters.totalPages}
                total={pagedDefaulters.total}
                onPrev={() => setListPage("defaulters", (current) => current - 1)}
                onNext={() => setListPage("defaulters", (current) => current + 1)}
              />
            </CardContent>
          </Card>

          <div className="grid gap-6 xl:grid-cols-2">
            <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
              <CardHeader className="border-white/40 dark:border-slate-700/60">
                <div>
                  <CardTitle>Payment Event Log</CardTitle>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">Manual payments, Razorpay verification, and webhook traces.</p>
                </div>
              </CardHeader>
              <CardContent>
                <Table>
                  <THead>
                    <tr>
                      <TH>Event</TH>
                      <TH>Status</TH>
                      <TH>Txn</TH>
                    </tr>
                  </THead>
                  <TBody>
                    {pagedPaymentLogs.items.map((item) => (
                      <TR key={item.id}>
                        <TD>{item.event_type}</TD>
                        <TD>{item.status}</TD>
                        <TD>{item.transaction_id || item.flat_number || "-"}</TD>
                      </TR>
                    ))}
                    {paymentLogs.length === 0 ? <TR><TD colSpan={3} className="py-8 text-center text-slate-500">No payment log entries.</TD></TR> : null}
                  </TBody>
                </Table>
                <Pager
                  page={pagedPaymentLogs.page}
                  totalPages={pagedPaymentLogs.totalPages}
                  total={pagedPaymentLogs.total}
                  onPrev={() => setListPage("paymentLogs", (current) => current - 1)}
                  onNext={() => setListPage("paymentLogs", (current) => current + 1)}
                />
              </CardContent>
            </Card>

            <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
              <CardHeader className="border-white/40 dark:border-slate-700/60">
                <div>
                  <CardTitle>Audit Trail</CardTitle>
                  <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">See who changed what across role and finance operations.</p>
                </div>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {pagedAuditLogs.items.map((item) => (
                    <div key={item.id} className="rounded-[1rem] border border-slate-200/80 bg-white/75 p-3 dark:border-slate-700/70 dark:bg-slate-900/60">
                      <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">{item.summary || item.action}</div>
                      <div className="mt-1 text-xs text-slate-500 dark:text-slate-400">
                        {(item.actor_name || item.actor_email || "System")} • {item.entity_type} • {new Date(item.created_at).toLocaleString()}
                      </div>
                    </div>
                  ))}
                  {auditLogs.length === 0 ? <p className="text-sm text-slate-500 dark:text-slate-400">No audit entries yet.</p> : null}
                </div>
                <Pager
                  page={pagedAuditLogs.page}
                  totalPages={pagedAuditLogs.totalPages}
                  total={pagedAuditLogs.total}
                  onPrev={() => setListPage("auditLogs", (current) => current - 1)}
                  onNext={() => setListPage("auditLogs", (current) => current + 1)}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </main>
  );
}
