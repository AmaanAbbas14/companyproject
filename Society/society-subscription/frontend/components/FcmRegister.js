"use client";

import { useEffect, useState } from "react";
import { registerFcmToken } from "../services/fcm";
import { apiRequestAuth } from "../services/api";

export default function FcmRegister() {
  const [status, setStatus] = useState("");
  const [savedToken, setSavedToken] = useState("");
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const existing = localStorage.getItem("fcm_token");
    if (existing) {
      setSavedToken(existing);
    }
  }, []);

  async function enable() {
    setStatus("");
    setLoading(true);
    try {
      const token = await registerFcmToken();
      await apiRequestAuth("/api/user/notifications/token", {
        method: "POST",
        body: JSON.stringify({ token })
      });
      localStorage.setItem("fcm_token", token);
      setSavedToken(token);
      setStatus("Notifications enabled and token saved");
    } catch (err) {
      setStatus(err.message || "Failed to enable notifications");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="border rounded p-3 mt-4">
      <button className="bg-emerald-600 text-white rounded px-3 py-2 disabled:opacity-60" onClick={enable} disabled={loading}>
        {loading ? "Enabling..." : "Enable Notifications"}
      </button>
      {status ? <p className="text-sm mt-2">{status}</p> : null}
      {savedToken ? (
        <p className="text-xs text-emerald-700 mt-2 break-all">
          Token saved: {savedToken.slice(0, 24)}...
        </p>
      ) : null}
      {!savedToken && !status ? (
        <p className="text-xs text-neutral-500 mt-2">
          Allow browser notifications when prompted to receive admin reminders.
        </p>
      ) : null}
    </div>
  );
}
