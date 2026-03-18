"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";

export default function AdminNotifications() {
  useAuthGuard("admin");
  const [title, setTitle] = useState("");
  const [message, setMessage] = useState("");
  const [list, setList] = useState([]);
  const [residents, setResidents] = useState([]);
  const [audienceType, setAudienceType] = useState("all");
  const [selectedResidents, setSelectedResidents] = useState([]);
  const [error, setError] = useState("");
  const [info, setInfo] = useState("");

  async function load() {
    try {
      const [notifications, residentList] = await Promise.all([
        apiRequestAuth("/api/admin/notifications"),
        apiRequestAuth("/api/admin/users?role=resident")
      ]);
      setList(notifications);
      setResidents(residentList);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load notifications");
    }
  }

  useEffect(() => {
    load();
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    setInfo("");
    try {
      const res = await apiRequestAuth("/api/admin/notifications", {
        method: "POST",
        body: JSON.stringify({
          title,
          message,
          audience_type: audienceType,
          recipient_user_ids: audienceType === "selected" ? selectedResidents : []
        })
      });
      setTitle("");
      setMessage("");
      setAudienceType("all");
      setSelectedResidents([]);
      if (res.push || res.email) {
        const pushText = res.push
          ? `Push ${res.push.success} success, ${res.push.failure} failed${res.push.skipped ? " (skipped)" : ""}`
          : "Push unavailable";
        const emailText = res.email
          ? `Email ${res.email.success} success, ${res.email.failure} failed${res.email.skipped ? " (skipped)" : ""}`
          : "Email unavailable";
        setInfo(`${pushText}. ${emailText}.`);
      }
      await load();
    } catch (err) {
      setError(err.message || "Failed to send notification");
    }
  }

  function toggleResident(id) {
    setSelectedResidents((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id]
    );
  }

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Notifications</h1>

      <form onSubmit={onSubmit} className="mt-6 space-y-3">
        <input className="border rounded px-3 py-2 w-full" placeholder="Title" value={title} onChange={(e) => setTitle(e.target.value)} />
        <textarea className="border rounded px-3 py-2 w-full" placeholder="Message" value={message} onChange={(e) => setMessage(e.target.value)} />
        <div className="space-y-2 text-sm">
          <label className="block font-medium">Send To</label>
          <select className="border rounded px-3 py-2" value={audienceType} onChange={(e) => setAudienceType(e.target.value)}>
            <option value="all">All Residents</option>
            <option value="selected">Selected Residents</option>
          </select>
        </div>
        {audienceType === "selected" ? (
          <div className="border rounded p-3 max-h-56 overflow-auto text-sm space-y-2">
            {residents.map((resident) => (
              <label key={resident.id} className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={selectedResidents.includes(resident.id)}
                  onChange={() => toggleResident(resident.id)}
                />
                <span>{resident.name} ({resident.email})</span>
              </label>
            ))}
            {residents.length === 0 ? <p className="text-neutral-500">No residents found</p> : null}
          </div>
        ) : null}
        <button className="bg-blue-600 text-white rounded px-4 py-2">Send</button>
      </form>

      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}
      {info ? <p className="text-emerald-700 text-sm mt-2">{info}</p> : null}

      <div className="mt-6 border rounded">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Title</th>
              <th className="text-left p-2">Message</th>
              <th className="text-left p-2">Audience</th>
              <th className="text-left p-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {list.map((n) => (
              <tr key={n.id} className="border-t">
                <td className="p-2">{n.title}</td>
                <td className="p-2">{n.message}</td>
                <td className="p-2">
                  {n.audience_type === "selected" ? `Selected (${n.recipients_count || 0})` : "All Residents"}
                </td>
                <td className="p-2">{String(n.created_at).slice(0, 10)}</td>
              </tr>
            ))}
            {list.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="4">No notifications</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
