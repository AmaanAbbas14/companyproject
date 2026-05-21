"use client";

import { useState } from "react";
import Link from "next/link";
import { apiRequest } from "../../services/api";
import AuthShell from "../../components/AuthShell";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";

export default function ResidentForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [resetLink, setResetLink] = useState("");
  const [error, setError] = useState("");

  async function onSubmit(e) {
    e.preventDefault();
    setMessage("");
    setError("");
    setResetLink("");
    try {
      const res = await apiRequest("/auth/forgot-password", {
        method: "POST",
        body: JSON.stringify({ email, role: "resident" })
      });
      setMessage(res.message || "Reset link prepared.");
      setResetLink(res.reset_link || "");
    } catch (err) {
      setError(err.message || "Failed to prepare reset link");
    }
  }

  return (
    <AuthShell
      eyebrow="Resident Password Reset"
      title="Forgot your resident password?"
      description="Enter your registered email. If the account exists, a reset link will be prepared for you."
      accent="resident"
    >
      <Card className="border-transparent bg-transparent shadow-none">
        <CardHeader className="border-slate-200/80 pb-4 dark:border-slate-700/70">
          <CardTitle className="text-xl">Forgot Password</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-3">
            <Input placeholder="Registered email" value={email} onChange={(e) => setEmail(e.target.value)} />
            <Button className="w-full" variant="success" type="submit">
              Send Reset Link
            </Button>
          </form>
          {message ? <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}
          {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
          {resetLink ? (
            <p className="mt-3 break-all text-sm text-slate-700 dark:text-slate-300">
              Dev reset link: <a className="text-emerald-700 hover:underline dark:text-emerald-300" href={resetLink}>{resetLink}</a>
            </p>
          ) : null}
          <div className="mt-6">
            <Link className="text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-300" href="/login">
              Back to resident login
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
