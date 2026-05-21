"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest, buildApiUrl } from "../../../services/api";
import { setAuthCookies } from "../../../services/cookies";
import AuthShell from "../../../components/AuthShell";
import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../../components/ui/Card";

export default function AdminLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/admin/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setAuthCookies(res.token, res.user);
      router.push("/admin/dashboard");
    } catch (err) {
      setError("Invalid admin credentials");
    }
  }

  return (
    <AuthShell
      eyebrow="Admin Access"
      title="Control billing operations with one clean admin workspace."
      description="Manage flats, subscription plans, monthly records, manual payments, reports, and notifications from a single admin portal."
      accent="admin"
    >
      <Card className="border-transparent bg-transparent shadow-none">
        <CardHeader className="border-slate-200/80 dark:border-slate-700/70">
          <CardTitle className="text-lg">Admin Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <div className="text-right">
              <Link className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300" href="/admin/forgot-password">
                Forgot password?
              </Link>
            </div>
            <Button className="w-full" variant="primary" type="submit">
              Login
            </Button>
            {error ? <p className="text-red-600 text-sm">{error}</p> : null}
          </form>

          <div className="mt-6 space-y-2">
            <a
              className="inline-flex text-sm font-medium text-blue-600 hover:underline dark:text-blue-300"
              href={buildApiUrl("/auth/google?role=admin")}
            >
              Continue with Google
            </a>
            <div>
              <Link className="text-sm font-medium text-blue-700 hover:underline dark:text-blue-300" href="/signup">
                If you're new user, open signup options
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
