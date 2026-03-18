"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";
import { FLAT_TYPE_OPTIONS } from "../../../constants/flatTypes";

const DEFAULT_RESIDENT_PASSWORD = "pass123";

const emptyForm = {
  id: null,
  flat_number: "",
  flat_type: "",
  user_id: ""
};

export default function AdminFlats() {
  useAuthGuard("admin");
  const [flats, setFlats] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [showModal, setShowModal] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [residents, setResidents] = useState([]);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  const [sortBy, setSortBy] = useState("flat_number");
  const pageSize = 10;

  async function loadFlats() {
    try {
      const data = await apiRequestAuth("/api/admin/flats");
      setFlats(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load flats");
    }
  }

  useEffect(() => {
    loadFlats();
    loadResidents();
  }, []);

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
    setResidentForm({ ...residentForm, [e.target.name]: e.target.value });
  }

  async function createResident(e) {
    e.preventDefault();
    setResidentMsg("");
    try {
      await apiRequestAuth("/api/admin/users", {
        method: "POST",
        body: JSON.stringify({
          name: residentForm.name,
          email: residentForm.email,
          phone: residentForm.phone,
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

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Flats</h1>

      <button
        className="mt-6 bg-blue-600 text-white rounded px-4 py-2"
        onClick={() => {
          setForm(emptyForm);
          setError("");
          setShowModal(true);
        }}
      >
        Add Flat
      </button>

      {showModal ? (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center p-4">
          <div className="bg-white rounded p-4 w-full max-w-xl">
            <h2 className="text-lg font-semibold mb-3">{form.id ? "Edit Flat" : "Add Flat"}</h2>
            <form onSubmit={onSubmit} className="grid gap-3 sm:grid-cols-2">
              <input className="border rounded px-3 py-2" name="flat_number" placeholder="Flat Number" value={form.flat_number} onChange={onChange} />
              <select className="border rounded px-3 py-2" name="flat_type" value={form.flat_type} onChange={onChange}>
                <option value="">Select Flat Type</option>
                {FLAT_TYPE_OPTIONS.map((option) => (
                  <option key={option} value={option}>{option}</option>
                ))}
              </select>
              <select className="border rounded px-3 py-2" name="user_id" value={form.user_id || ""} onChange={onChange}>
                <option value="">Assign Resident (optional)</option>
                {residents
                  .filter((r) => !r.flat_id || String(r.flat_id) === String(form.id))
                  .map((r) => (
                    <option key={r.id} value={r.id}>{r.name} ({r.email})</option>
                  ))}
              </select>
              <p className="sm:col-span-2 text-xs text-neutral-500">
                You can add the flat first and assign a resident later. Duplicate flat numbers are blocked.
              </p>
              <div className="sm:col-span-2 flex gap-2 justify-end">
                <button type="button" className="border rounded px-4 py-2" onClick={() => { setShowModal(false); setForm(emptyForm); }}>Cancel</button>
                <button className="bg-blue-600 text-white rounded px-4 py-2" disabled={loading}>
                  {form.id ? "Update Flat" : "Add Flat"}
                </button>
              </div>
            </form>
          </div>
        </div>
      ) : null}
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <div className="mt-8 flex items-center gap-3">
        <input className="border rounded px-3 py-2" placeholder="Search flat or owner" value={query} onChange={(e) => { setQuery(e.target.value); setPage(1); }} />
        <select className="border rounded px-3 py-2" value={sortBy} onChange={(e) => setSortBy(e.target.value)}>
          <option value="flat_number">Sort by Flat</option>
          <option value="owner_name">Sort by Owner</option>
        </select>
      </div>

      <div className="mt-4 border rounded">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Flat</th>
              <th className="text-left p-2">Owner</th>
              <th className="text-left p-2">Email</th>
              <th className="text-left p-2">Phone</th>
              <th className="text-left p-2">Type</th>
              <th className="text-left p-2">Assigned Resident</th>
              <th className="text-left p-2">Actions</th>
            </tr>
          </thead>
          <tbody>
            {flats
              .filter((f) => {
                const q = query.toLowerCase();
                return !q || String(f.flat_number || "").toLowerCase().includes(q) || String(f.owner_name || f.user_name || "").toLowerCase().includes(q);
              })
              .sort((a, b) => {
                const av = String(a[sortBy] || "").toLowerCase();
                const bv = String(b[sortBy] || "").toLowerCase();
                return av.localeCompare(bv);
              })
              .slice((page - 1) * pageSize, page * pageSize)
              .map((f) => (
              <tr key={f.id} className="border-t">
                <td className="p-2">{f.flat_number}</td>
                <td className="p-2">{f.owner_name || f.user_name || "-"}</td>
                <td className="p-2">{f.email || f.user_email || "-"}</td>
                <td className="p-2">{f.phone || "-"}</td>
                <td className="p-2">{f.flat_type}</td>
                <td className="p-2">{f.user_name || "-"}</td>
                <td className="p-2 space-x-2">
                  <button className="text-blue-700" onClick={() => onEdit(f)}>Edit</button>
                  <button className="text-red-600" onClick={() => onDelete(f.id)}>Deactivate</button>
                </td>
              </tr>
            ))}
            {flats.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="6">No flats found</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>

      <div className="mt-3 flex gap-2">
        <button className="border rounded px-3 py-1" disabled={page === 1} onClick={() => setPage(page - 1)}>Prev</button>
        <button className="border rounded px-3 py-1" disabled={page * pageSize >= flats.length} onClick={() => setPage(page + 1)}>Next</button>
      </div>

      <div className="mt-10 border rounded p-4">
        <h2 className="text-lg font-semibold">Create Resident User</h2>
        <form onSubmit={createResident} className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className="border rounded px-3 py-2" name="name" placeholder="Name" value={residentForm.name} onChange={onResidentChange} />
          <input className="border rounded px-3 py-2" name="email" placeholder="Email" value={residentForm.email} onChange={onResidentChange} />
          <input className="border rounded px-3 py-2" name="phone" placeholder="Phone" value={residentForm.phone} onChange={onResidentChange} />
          <div className="sm:col-span-2 text-sm text-neutral-600">
            Default password: <span className="font-mono">{DEFAULT_RESIDENT_PASSWORD}</span>
          </div>
          <button className="bg-emerald-600 text-white rounded px-4 py-2 sm:col-span-2">Create Resident</button>
        </form>
        {residentMsg ? <p className="text-sm mt-2">{residentMsg}</p> : null}
      </div>
    </main>
  );
}
