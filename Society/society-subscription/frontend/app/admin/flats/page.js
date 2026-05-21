"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import PageIntro from "../../../components/PageIntro";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import Select from "../../../components/ui/Select";
import Badge from "../../../components/ui/Badge";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";
import { Table, TBody, TD, TH, THead, TR } from "../../../components/ui/Table";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";
import { FLAT_TYPE_OPTIONS } from "../../../constants/flatTypes";

const DEFAULT_RESIDENT_PASSWORD = "pass123";
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const NAME_REGEX = /^[A-Za-z ]+$/;

const emptyForm = {
  id: null,
  flat_number: "",
  flat_type: "",
  user_id: ""
};

export default function AdminFlats() {
  useAuthGuard("admin");
  const [flats, setFlats] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pageSize: 10, total: 0, totalPages: 1 });
  const [form, setForm] = useState(emptyForm);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [residents, setResidents] = useState([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("flat_number");
  const [occupancyFilter, setOccupancyFilter] = useState("all");
  const pageSize = 10;

  async function loadFlats() {
    try {
      const params = new URLSearchParams({
        paginated: "true",
        page: String(page),
        pageSize: String(pageSize),
        q: query,
        sortBy,
        sortDir: "asc",
        occupancy: occupancyFilter
      });
      const data = await apiRequestAuth(`/api/admin/flats?${params.toString()}`);
      setFlats(data.items || []);
      setPagination(data.pagination || { page, pageSize, total: data.items?.length || 0, totalPages: 1 });
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load flats");
    }
  }

  useEffect(() => {
    loadResidents();
  }, []);

  useEffect(() => {
    loadFlats();
  }, [page, query, sortBy, occupancyFilter]);

  async function loadResidents() {
    try {
      const data = await apiRequestAuth("/api/admin/users?role=resident");
      setResidents(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
    }
  }

  function onChange(e) {
    setForm({ ...form, [e.target.name]: e.target.value });
  }

  async function onSubmit(e) {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      if (form.id) {
        await apiRequestAuth(`/api/admin/flats/${form.id}`, {
          method: "PUT",
          body: JSON.stringify(form)
        });
      } else {
        await apiRequestAuth("/api/admin/flats", {
          method: "POST",
          body: JSON.stringify(form)
        });
      }
      setForm(emptyForm);
      setShowModal(false);
      await loadResidents();
      await loadFlats();
    } catch (err) {
      setError(err?.message || "Save failed");
    } finally {
      setLoading(false);
    }
  }

  function onEdit(flat) {
    setForm({
      id: flat.id,
      flat_number: flat.flat_number || "",
      flat_type: flat.flat_type || "",
      user_id: flat.user_id || ""
    });
    setShowModal(true);
  }

  async function onDelete(id) {
    if (!confirm("Deactivate this flat? Existing payments and bills will remain in history, and the flat number can be reused for a new active flat later.")) return;
    try {
      await apiRequestAuth(`/api/admin/flats/${id}`, { method: "DELETE" });
      await loadResidents();
      await loadFlats();
    } catch (err) {
      setError(err?.message || "Delete failed");
    }
  }

  const [residentForm, setResidentForm] = useState({
    name: "",
    email: "",
    phone: ""
  });
  const [residentMsg, setResidentMsg] = useState("");

  function onResidentChange(e) {
    const { name, value } = e.target;

    if (name === "phone") {
      setResidentForm({ ...residentForm, phone: value.replace(/\D/g, "").slice(0, 10) });
      return;
    }

    setResidentForm({ ...residentForm, [name]: value });
  }

  async function createResident(e) {
    e.preventDefault();
    setResidentMsg("");

    const trimmedName = residentForm.name.trim().replace(/\s+/g, " ");
    const normalizedEmail = residentForm.email.trim().toLowerCase();
    const normalizedPhone = residentForm.phone.replace(/\D/g, "").slice(0, 10);

    if (!NAME_REGEX.test(trimmedName)) {
      setResidentMsg("Name must contain letters only");
      return;
    }

    if (!EMAIL_REGEX.test(normalizedEmail)) {
      setResidentMsg("Enter a valid email address");
      return;
    }

    if (normalizedPhone.length !== 10) {
      setResidentMsg("Phone must be exactly 10 digits");
      return;
    }

    try {
      await apiRequestAuth("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: trimmedName,
          email: normalizedEmail,
          phone: normalizedPhone,
          password: DEFAULT_RESIDENT_PASSWORD
        })
      });
      setResidentMsg(`Resident created. Default password: ${DEFAULT_RESIDENT_PASSWORD}`);
      setResidentForm({ name: "", email: "", phone: "" });
      await loadResidents();
    } catch (err) {
      setResidentMsg(err?.message || "Failed to create resident");
    }
  }

  const linkedFlats = flats.filter((flat) => flat.user_id || flat.user_name).length;
  const vacantFlats = Math.max(flats.length - linkedFlats, 0);

  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 lg:px-8">
      <AdminNav />
      <PageIntro
        eyebrow="Housing Directory"
        title="Manage flats, occupancy, and resident access from one place."
        description="Keep your unit directory clean, link residents quickly, and handle vacant vs assigned flats without jumping across pages."
        badge={`${pagination.total} total flats`}
        actions={(
          <Button
            onClick={() => {
              setForm(emptyForm);
              setError("");
              setShowModal(true);
            }}
          >
            Add Flat
          </Button>
        )}
      />

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Assigned</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950 dark:text-slate-50">{linkedFlats}</div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">Flats linked with an active resident account.</p>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Vacant</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950 dark:text-slate-50">{vacantFlats}</div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">Units available for new assignments or onboarding.</p>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/80">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.22em] text-slate-500 dark:text-slate-400">Resident Pool</div>
            <div className="mt-3 text-3xl font-semibold text-slate-950 dark:text-slate-50">{residents.length}</div>
            <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">Residents available for assignment and account access.</p>
          </CardContent>
        </Card>
      </section>

      {showModal ? (
        <div className="fixed inset-0 z-30 flex items-center justify-center bg-black/40 p-4">
          <div className="w-full max-w-xl rounded-[1.5rem] border border-white/60 bg-white p-5 shadow-2xl">
            <h2 className="mb-3 text-lg font-semibold">{form.id ? "Edit Flat" : "Add Flat"}</h2>
            <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
              <Input name="flat_number" placeholder="Flat Number" value={form.flat_number} onChange={onChange} />
              <Select name="flat_type" value={form.flat_type} onChange={onChange}>
                <option value="">Select Flat Type</option>
                {FLAT_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </Select>
              <Select name="user_id" value={form.user_id || ""} onChange={onChange}>
                <option value="">Assign Resident (optional)</option>
                {residents
                  .filter((r) => !r.flat_id || String(r.flat_id) === String(form.id))
                  .map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({r.email})</option>
                  ))}
              </Select>
              <p className="sm:col-span-2 text-xs text-neutral-500">
                You can add the flat first and assign a resident later. Duplicate flat numbers are blocked.
              </p>
              <div className="sm:col-span-2 flex gap-2 justify-end">
                <Button type="button" variant="outline" onClick={() => { setShowModal(false); setForm(emptyForm); }}>Cancel</Button>
                <Button type="submit" disabled={loading}>
                  {form.id ? "Update Flat" : "Add Flat"}
                </Button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}

      <Card className="mt-8 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <CardTitle>Flat Directory</CardTitle>
              <p className="mt-1 text-sm text-slate-500 dark:text-slate-300">Search, sort, and maintain assigned or vacant units.</p>
            </div>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                className="w-full sm:w-72"
                placeholder="Search flat or owner"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  setPage(1);
                }}
              />
              <Select className="w-full sm:w-48" value={occupancyFilter} onChange={(e) => {
                setOccupancyFilter(e.target.value);
                setPage(1);
              }}>
                <option value="all">All Occupancy</option>
                <option value="assigned">Assigned</option>
                <option value="vacant">Vacant</option>
              </Select>
              <Select className="w-full sm:w-48" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
                <option value="flat_number">Sort by Flat</option>
                <option value="owner_name">Sort by Owner</option>
                <option value="flat_type">Sort by Type</option>
                <option value="user_name">Sort by Resident</option>
              </Select>
            </div>
          </div>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <THead>
              <tr>
                <TH>Flat</TH>
                <TH>Owner</TH>
                <TH>Email</TH>
                <TH>Phone</TH>
                <TH>Type</TH>
                <TH>Assigned Resident</TH>
                <TH className="text-right">Actions</TH>
              </tr>
            </THead>
            <TBody>
              {flats.map((f) => (
                <TR key={f.id}>
                  <TD className="font-semibold text-slate-950 dark:text-slate-50">{f.flat_number}</TD>
                  <TD>{f.owner_name || f.user_name || "-"}</TD>
                  <TD>{f.email || f.user_email || "-"}</TD>
                  <TD>{f.phone || "-"}</TD>
                  <TD>
                    <Badge variant="info">{f.flat_type || "Unknown"}</Badge>
                  </TD>
                  <TD>
                    {f.user_name ? <Badge variant="success">{f.user_name}</Badge> : <Badge variant="warning">Unassigned</Badge>}
                  </TD>
                  <TD className="text-right">
                    <div className="flex justify-end gap-2">
                      <Button size="sm" variant="ghost" onClick={() => onEdit(f)}>Edit</Button>
                      <Button size="sm" variant="danger" onClick={() => onDelete(f.id)}>Deactivate</Button>
                    </div>
                  </TD>
                </TR>
              ))}
              {flats.length === 0 ? (
                <TR>
                  <TD className="py-10 text-center text-slate-500" colSpan={7}>
                    No flats matched your search yet.
                  </TD>
                </TR>
              ) : null}
            </TBody>
          </Table>
        </CardContent>
      </Card>

      <div className="mt-4 flex items-center justify-between gap-3">
        <p className="text-sm text-slate-500">
          Showing {pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.pageSize + 1}-
          {Math.min(pagination.page * pagination.pageSize, pagination.total)} of {pagination.total}
        </p>
        <div className="flex gap-2">
        <Button size="sm" variant="outline" disabled={pagination.page <= 1} onClick={() => setPage((current) => current - 1)}>Prev</Button>
        <Button size="sm" variant="outline" disabled={pagination.page >= pagination.totalPages} onClick={() => setPage((current) => current + 1)}>Next</Button>
        </div>
      </div>

      <Card className="mt-10 glass-panel border-white/50 bg-white/80">
        <CardHeader className="border-white/50">
          <div className="flex items-center justify-between gap-3">
            <div>
              <CardTitle>Create Resident User</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Add a resident profile first, then assign it to any vacant flat.</p>
            </div>
            <Badge variant="neutral">Default password flow</Badge>
          </div>
        </CardHeader>
        <CardContent>
        <form onSubmit={createResident} className="grid gap-3 sm:grid-cols-2">
          <Input name="name" placeholder="Name" value={residentForm.name} onChange={onResidentChange} />
          <Input name="email" type="email" placeholder="Email" value={residentForm.email} onChange={onResidentChange} />
          <Input name="phone" inputMode="numeric" maxLength={10} placeholder="Phone" value={residentForm.phone} onChange={onResidentChange} />
          <div className="sm:col-span-2 text-sm text-slate-600">
            Default password: <span className="font-mono">{DEFAULT_RESIDENT_PASSWORD}</span>
          </div>
          <Button className="sm:col-span-2 sm:w-fit" variant="success" type="submit">Create Resident</Button>
        </form>
        {residentMsg ? <p className="mt-3 text-sm text-slate-600">{residentMsg}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}
