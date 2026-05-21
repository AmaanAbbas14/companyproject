"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth, buildApiUrl } from "../../../services/api";
import { getAuthToken } from "../../../services/cookies";
import { useAuthGuard } from "../../../services/useAuthGuard";

const ROLE_OPTIONS = ["resident", "accountant", "manager", "admin", "super_admin"];
const DEFAULT_PASSWORD = "pass123";
const initialForm = {
  id: null,
  name: "",
  email: "",
  phone: "",
  role: "resident",
  flat_id: "",
  resident_start_date: "",
  assignment_reason: "",
  password: DEFAULT_PASSWORD
};

export default function AdminUsersPage() {
  useAuthGuard("admin");
  const [users, setUsers] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [flats, setFlats] = useState([]);
  const [form, setForm] = useState(initialForm);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [query, setQuery] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [flatFilter, setFlatFilter] = useState("all");
  const [sortBy, setSortBy] = useState("name");
  const [page, setPage] = useState(1);
  const [importing, setImporting] = useState(false);
  const [exporting, setExporting] = useState(false);
  const fileInputRef = useRef(null);

  useEffect(() => {
    loadData();
  }, [query, roleFilter, flatFilter, sortBy, page]);

  async function loadData() {
    try {
      const params = new URLSearchParams({
        paginated: "true",
        page: String(page),
        pageSize: "10",
        q: query,
        sortBy,
        sortDir: "asc",
        flatState: flatFilter
      });
      if (roleFilter !== "all") {
        params.set("role", roleFilter);
      }
      const [userData, flatData] = await Promise.all([
        apiRequestAuth(`/api/admin/users?${params.toString()}`),
        apiRequestAuth("/api/admin/flats")
      ]);
      setUsers(userData.items || []);
      setPagination(userData.pagination || { page, pageSize: 10, total: userData.items?.length || 0, totalPages: 1 });
      setFlats(flatData);
    } catch {
      setError("Failed to load users");
    }
  }

  function onChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value,
      ...(name === "role" && value !== "resident"
        ? { flat_id: "", resident_start_date: "", assignment_reason: "" }
        : {})
    }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setLoading(true);
    setMessage("");
    setError("");
    try {
      const payload = {
        ...form,
        flat_id: form.role === "resident" && form.flat_id ? Number(form.flat_id) : null,
        password: form.password || undefined
      };
      const endpoint = form.id ? `/api/admin/users/${form.id}` : "/api/admin/users";
      const method = form.id ? "PUT" : "POST";
      const saved = await apiRequestAuth(endpoint, {
        method,
        body: JSON.stringify(payload)
      });
      setForm(initialForm);
      setMessage(
        form.id
          ? `${saved.role} updated successfully.`
          : `${saved.role} created successfully. Password: ${form.password || DEFAULT_PASSWORD}`
      );
      await loadData();
    } catch (err) {
      setError(err.message || "User save failed");
    } finally {
      setLoading(false);
    }
  }

  async function onDelete(user) {
    if (!confirm(`Delete ${user.email}?`)) return;
    try {
      await apiRequestAuth(`/api/admin/users/${user.id}`, { method: "DELETE" });
      setMessage("User deleted successfully.");
      await loadData();
    } catch (err) {
      setError(err.message || "Delete failed");
    }
  }

  function onEdit(user) {
    setForm({
      id: user.id,
      name: user.name || "",
      email: user.email || "",
      phone: user.phone || "",
      role: user.role || "resident",
      flat_id: user.flat_id ? String(user.flat_id) : "",
      resident_start_date: "",
      assignment_reason: "",
      password: ""
    });
    setMessage("");
    setError("");
  }

  async function onExportCsv() {
    setExporting(true);
    setMessage("");
    setError("");
    try {
      const token = getAuthToken();
      const response = await fetch(buildApiUrl("/api/admin/users/export"), {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
        cache: "no-store"
      });
      if (!response.ok) {
        throw new Error("CSV export failed");
      }
      const csvText = await response.text();
      const blob = new Blob([csvText], { type: "text/csv;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "users-import-template.csv";
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setMessage("Users CSV downloaded successfully.");
    } catch (err) {
      setError(err.message || "CSV export failed");
    } finally {
      setExporting(false);
    }
  }

  async function onImportCsv(event) {
    const file = event.target.files?.[0];
    if (!file) return;

    setImporting(true);
    setMessage("");
    setError("");

    try {
      const csvContent = await file.text();
      const result = await apiRequestAuth("/api/admin/users/import", {
        method: "POST",
        body: JSON.stringify({ csv_content: csvContent })
      });
      const parts = [`Import complete: ${result.created} created`, `${result.updated} updated`];
      if (result.failed) {
        parts.push(`${result.failed} failed`);
      }
      setMessage(parts.join(", "));
      if (result.errors?.length) {
        setError(result.errors.slice(0, 5).join(" | "));
      }
      await loadData();
    } catch (err) {
      setError(err.message || "CSV import failed");
    } finally {
      setImporting(false);
      event.target.value = "";
    }
  }

  const availableFlats = useMemo(
    () => flats.filter((flat) => !flat.user_id || String(flat.user_id) === String(form.id)),
    [flats, form.id]
  );

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Manual User Creation"
        title="Add, edit, and manage admins or residents from one page."
        description="Create staff access for operations teams, onboard residents manually, and manage passwords or flat assignments without leaving this screen."
        badge={`${pagination.total} total users`}
      />

      <div className="mt-6 grid gap-6 xl:grid-cols-[0.92fr_1.08fr]">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardHeader className="border-white/40">
            <div>
              <CardTitle>{form.id ? "Edit User" : "Create User"}</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Choose whether this account should be an admin-side role or a resident login.</p>
            </div>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
              <Input name="name" placeholder="Full Name" value={form.name} onChange={onChange} />
              <Input name="email" placeholder="Email" value={form.email} onChange={onChange} />
              <Input name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
              <Select name="role" value={form.role} onChange={onChange}>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </Select>
              {form.role === "resident" ? (
                <>
                  <Select name="flat_id" value={form.flat_id} onChange={onChange}>
                    <option value="">Assign Flat (optional)</option>
                    {availableFlats.map((flat) => (
                      <option key={flat.id} value={flat.id}>
                        {flat.flat_number} {flat.flat_type ? `• ${flat.flat_type}` : ""}
                      </option>
                    ))}
                  </Select>
                  <Input name="resident_start_date" type="date" value={form.resident_start_date} onChange={onChange} />
                  <Input
                    className="sm:col-span-2"
                    name="assignment_reason"
                    placeholder="Assignment Reason (optional)"
                    value={form.assignment_reason}
                    onChange={onChange}
                  />
                </>
              ) : null}
              <div className="sm:col-span-2 rounded-[1rem] border border-blue-200 bg-blue-50/80 p-3 text-sm text-blue-900">
                {form.id
                  ? "Leave password blank to keep the current password."
                  : <>Default password for new users: <span className="font-semibold">{DEFAULT_PASSWORD}</span></>}
              </div>
              <Input
                className="sm:col-span-2"
                name="password"
                type="password"
                placeholder={form.id ? "New password (optional)" : "Password"}
                value={form.password}
                onChange={onChange}
              />
              <div className="sm:col-span-2 flex flex-wrap gap-2">
                <Button type="submit" disabled={loading}>
                  {loading ? (form.id ? "Saving..." : "Creating...") : (form.id ? "Save Changes" : `Create ${form.role}`)}
                </Button>
                {form.id ? (
                  <Button type="button" variant="outline" onClick={() => setForm(initialForm)}>
                    Cancel Edit
                  </Button>
                ) : null}
              </div>
            </form>
            {message ? <p className="mt-3 text-sm text-emerald-700">{message}</p> : null}
            {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          </CardContent>
        </Card>

        <Card className="glass-panel border-white/50 bg-white/80">
          <CardHeader className="border-white/40">
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div>
                <CardTitle>Existing Users</CardTitle>
                <p className="mt-1 text-sm text-slate-500">Quick view, bulk CSV import, and export actions for every manually managed account.</p>
              </div>
              <div className="flex w-full flex-col gap-3 lg:w-auto lg:flex-row">
                <Input
                  className="w-full lg:w-72"
                  placeholder="Search name, email, role"
                  value={query}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setPage(1);
                  }}
                />
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={onImportCsv}
                />
                <Button variant="outline" onClick={onExportCsv} disabled={exporting}>
                  {exporting ? "Exporting..." : "Export CSV"}
                </Button>
                <Button variant="outline" onClick={() => fileInputRef.current?.click()} disabled={importing}>
                  {importing ? "Importing..." : "Import CSV"}
                </Button>
              </div>
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <Select className="w-full lg:w-48" value={roleFilter} onChange={(event) => {
                setRoleFilter(event.target.value);
                setPage(1);
              }}>
                <option value="all">All Roles</option>
                {ROLE_OPTIONS.map((role) => (
                  <option key={role} value={role}>{role}</option>
                ))}
              </Select>
              <Select className="w-full lg:w-48" value={flatFilter} onChange={(event) => {
                setFlatFilter(event.target.value);
                setPage(1);
              }}>
                <option value="all">All Flat States</option>
                <option value="assigned">Assigned Flat</option>
                <option value="unassigned">No Flat</option>
              </Select>
              <Select className="w-full lg:w-48" value={sortBy} onChange={(event) => {
                setSortBy(event.target.value);
                setPage(1);
              }}>
                <option value="name">Sort by Name</option>
                <option value="email">Sort by Email</option>
                <option value="role">Sort by Role</option>
                <option value="flat_id">Sort by Flat</option>
              </Select>
            </div>
            <p className="mt-3 text-xs text-slate-500">
              CSV columns: <span className="font-medium">name, email, phone, role, flat_number, password, resident_start_date, assignment_reason</span>
            </p>
          </CardHeader>
          <CardContent>
            <Table>
              <THead>
                <tr>
                  <TH>User</TH>
                  <TH>Role</TH>
                  <TH>Flat</TH>
                  <TH>Actions</TH>
                </tr>
              </THead>
              <TBody>
                {users.map((user) => (
                  <TR key={user.id}>
                    <TD>
                      <div className="font-medium text-slate-950">{user.name || "Unnamed user"}</div>
                      <div className="text-xs text-slate-500">{user.email}</div>
                    </TD>
                    <TD>
                      <Badge variant={user.role === "resident" ? "neutral" : "info"}>{user.role}</Badge>
                    </TD>
                    <TD>{user.flat_id || "-"}</TD>
                    <TD>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => onEdit(user)}>Edit</Button>
                        <Button size="sm" variant="outline" onClick={() => onDelete(user)}>Delete</Button>
                      </div>
                    </TD>
                  </TR>
                ))}
                {users.length === 0 ? (
                  <TR>
                    <TD colSpan={4} className="py-10 text-center text-slate-500">No users found.</TD>
                  </TR>
                ) : null}
              </TBody>
            </Table>
            <div className="flex items-center justify-between gap-3 px-6 py-4 text-sm text-slate-500">
              <div>
                Showing {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}-
                {Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total}
              </div>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" disabled={pagination.page <= 1} onClick={() => setPage((current) => current - 1)}>Prev</Button>
                <Button size="sm" variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </main>
  );
}
