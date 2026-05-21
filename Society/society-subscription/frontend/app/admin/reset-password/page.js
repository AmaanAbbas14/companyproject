"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest } from "../../../services/api";
import AuthShell from "../../../components/AuthShell";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";

export default function AdminResetPassword() {
  const router = useRouter();
  const [token, setToken] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return;
    const search = new URLSearchParams(window.location.search);
    setToken(search.get("token") || "");
  }, []);

  async function onSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    try {
      await apiRequest("/auth/reset-password", {
        method: "POST",
        body: JSON.stringify({ token, new_password: password })
      });
      setMessage("Password updated. Redirecting to admin login...");
      setTimeout(() => router.push("/admin/login"), 1200);
    } catch (err) {
      setError(err.message || "Failed to reset password");
    }
  }

  return (
    <AuthShell
      eyebrow="Admin Reset"
      title="Set a new admin password."
      description="Opened from your reset link. Enter a new password to regain admin access."
      accent="admin"
    >
      <Card className="border-transparent bg-transparent shadow-none">
        <CardHeader className="border-slate-200/80 pb-4 dark:border-slate-700/70">
          <CardTitle className="text-xl">Admin Reset Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <Input type="password" placeholder="New password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <Button className="w-full" variant="primary" type="submit" disabled={!token}>
              Update Password
            </Button>
          </form>
          {!token ? <p className="mt-3 text-sm text-red-600">Reset token missing or invalid.</p> : null}
          {message ? <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}
          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          <div className="mt-6">
            <Link className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300" href="/admin/login">
              Back to admin login
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
