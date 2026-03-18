"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

export default function AdminProfile() {
  const user = useAuthGuard("admin");
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [message, setMessage] = useState("");
  const [passForm, setPassForm] = useState({ new_password: "" });
  const [passMsg, setPassMsg] = useState("");
  const [users, setUsers] = useState([]);
  const [roleMsg, setRoleMsg] = useState("");

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", email: user.email || "", phone: user.phone || "" });
    }
  }, [user]);

  useEffect(() => {
    loadUsers();
  }, []);

  async function loadUsers() {
    try {
      const data = await apiRequestAuth("/api/admin/users");
      setUsers(data);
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
      localStorage.setItem("user", JSON.stringify(res));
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
      setPassForm({ new_password: "" });
    } catch (err) {
      setPassMsg("Password update failed");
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
        localStorage.setItem("user", JSON.stringify({ ...user, role: updated.role }));
      }
      setRoleMsg(`Updated ${updated.email} to ${updated.role}`);
    } catch (err) {
      setRoleMsg(err.message || "Role update failed");
    }
  }

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Admin Profile</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-3 sm:grid-cols-2">
        <input className="border rounded px-3 py-2" name="name" placeholder="Name" value={form.name} onChange={onChange} />
        <input className="border rounded px-3 py-2" name="email" placeholder="Email" value={form.email} onChange={onChange} />
        <input className="border rounded px-3 py-2" name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
        <button className="bg-blue-600 text-white rounded px-4 py-2">Save</button>
      </form>
      {message ? <p className="text-sm mt-2">{message}</p> : null}

      <form onSubmit={onChangePassword} className="mt-8 grid gap-3 sm:grid-cols-2">
        <input
          className="border rounded px-3 py-2 sm:col-span-2"
          name="new_password"
          placeholder="New Password"
          value={passForm.new_password}
          onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })}
        />
        <button className="bg-blue-600 text-white rounded px-4 py-2 sm:col-span-2">Change Password</button>
      </form>
      {passMsg ? <p className="text-sm mt-2">{passMsg}</p> : null}

      <div className="mt-10 border rounded p-4">
        <h2 className="text-lg font-semibold">User Roles</h2>
        <p className="mt-1 text-sm text-neutral-600">Promote or demote Google-linked users between resident and admin.</p>
        <div className="mt-4 space-y-3">
          {users.map((item) => (
            <div key={item.id} className="flex flex-wrap items-center justify-between gap-3 border rounded p-3">
              <div className="text-sm">
                <div className="font-medium">{item.name || "Unnamed user"}</div>
                <div className="text-neutral-600">{item.email || "No email"} {item.google_id ? "• Google linked" : ""}</div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-sm text-neutral-600">Current: {item.role}</span>
                <button
                  className="border rounded px-3 py-1 text-sm"
                  disabled={item.role === "resident"}
                  onClick={() => updateRole(item, "resident")}
                >
                  Make Resident
                </button>
                <button
                  className="bg-blue-600 text-white rounded px-3 py-1 text-sm"
                  disabled={item.role === "admin"}
                  onClick={() => updateRole(item, "admin")}
                >
                  Make Admin
                </button>
              </div>
            </div>
          ))}
          {users.length === 0 ? <p className="text-sm text-neutral-500">No users found.</p> : null}
        </div>
        {roleMsg ? <p className="text-sm mt-3">{roleMsg}</p> : null}
      </div>

      <div className="mt-6">
        <button className="border rounded px-4 py-2" onClick={() => { localStorage.clear(); window.location.href = "/"; }}>Logout</button>
      </div>
    </main>
  );
}
