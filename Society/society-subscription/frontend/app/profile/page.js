"use client";

import { useEffect, useState } from "react";
import UserNav from "../../components/UserNav";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";

export default function UserProfile() {
  const user = useAuthGuard("resident");
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [message, setMessage] = useState("");
  const [passForm, setPassForm] = useState({ current_password: "", new_password: "" });
  const [passMsg, setPassMsg] = useState("");

  useEffect(() => {
    if (user) {
      setForm({ name: user.name || "", email: user.email || "", phone: user.phone || "" });
    }
  }, [user]);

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

  return (
    <main className="max-w-5xl mx-auto p-8">
      <UserNav />
      <h1 className="text-2xl font-semibold">Profile</h1>
      <form onSubmit={onSubmit} className="mt-6 grid gap-3 sm:grid-cols-2">
        <input className="border rounded px-3 py-2" name="name" placeholder="Name" value={form.name} onChange={onChange} />
        <input className="border rounded px-3 py-2" name="email" placeholder="Email" value={form.email} onChange={onChange} />
        <input className="border rounded px-3 py-2" name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
        <button className="bg-emerald-600 text-white rounded px-4 py-2">Save</button>
      </form>
      {message ? <p className="text-sm mt-2">{message}</p> : null}

      <form onSubmit={onChangePassword} className="mt-8 grid gap-3 sm:grid-cols-2">
        <input className="border rounded px-3 py-2" name="current_password" placeholder="Current Password" value={passForm.current_password} onChange={(e) => setPassForm({ ...passForm, current_password: e.target.value })} />
        <input className="border rounded px-3 py-2" name="new_password" placeholder="New Password" value={passForm.new_password} onChange={(e) => setPassForm({ ...passForm, new_password: e.target.value })} />
        <button className="bg-emerald-600 text-white rounded px-4 py-2">Change Password</button>
      </form>
      {passMsg ? <p className="text-sm mt-2">{passMsg}</p> : null}

      <div className="mt-6">
        <button className="border rounded px-4 py-2" onClick={() => { localStorage.clear(); window.location.href = "/"; }}>Logout</button>
      </div>
    </main>
  );
}
