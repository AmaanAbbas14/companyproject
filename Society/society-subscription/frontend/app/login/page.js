"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { apiRequest, buildApiUrl } from "../../services/api";
import { setAuthCookies } from "../../services/cookies";
import AuthShell from "../../components/AuthShell";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";

export default function UserLogin() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      const res = await apiRequest("/api/user/login", {
        method: "POST",
        body: JSON.stringify({ email, password })
      });
      setAuthCookies(res.token, res.user);
      router.push("/dashboard");
    } catch (err) {
      setError("Invalid user credentials");
    }
  }

  return (
    <AuthShell
      eyebrow="Resident Access"
      title="View bills, pay dues, and keep your records in one place."
      description="Sign in to check your current month status, pending amount, payment history, receipts, and resident notifications."
      accent="resident"
    >
      <Card className="border-transparent bg-transparent shadow-none">
        <CardHeader className="border-slate-200/80 dark:border-slate-700/70">
          <CardTitle className="text-lg">Resident Login</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <Input placeholder="Email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Input type="password" placeholder="Password" value={password} onChange={(e) => setPassword(e.target.value)} />
            <div className="text-right">
              <Link className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300" href="/forgot-password">
                Forgot password?
              </Link>
            </div>
            <Button className="w-full" variant="success" type="submit">
              Login
            </Button>
            {error ? <p className="text-red-600 text-sm">{error}</p> : null}
          </form>

          <div className="mt-6 space-y-2">
            <a
              className="inline-flex text-sm font-medium text-blue-600 hover:underline dark:text-blue-300"
              href={buildApiUrl("/auth/google?role=resident")}
            >
              Continue with Google
            </a>
            <div>
              <Link className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300" href="/signup">
                If you're new user, create an account
              </Link>
            </div>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
