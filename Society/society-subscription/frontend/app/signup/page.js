"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { apiRequest } from "../../services/api";
import { setAuthCookies } from "../../services/cookies";
import AuthShell from "../../components/AuthShell";
import Button from "../../components/ui/Button";
import Input from "../../components/ui/Input";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";

const initialForm = {
  name: "",
  email: "",
  phone: "",
  password: ""
};

export default function SignupPage() {
  const router = useRouter();
  const [mode, setMode] = useState("resident");
  const [form, setForm] = useState(initialForm);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  function onChange(event) {
    const { name, value } = event.target;
    setForm((current) => ({
      ...current,
      [name]: name === "phone" ? value.replace(/\D/g, "").slice(0, 10) : value
    }));
  }

  async function onSubmit(event) {
    event.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);
    try {
      const res = await apiRequest("/api/user/signup", {
        method: "POST",
        body: JSON.stringify(form)
      });
      setAuthCookies(res.token, res.user);
      setMessage("Resident account created successfully.");
      router.push("/dashboard");
    } catch (err) {
      setError(err.message || "Signup failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <AuthShell
      eyebrow="If You're New User"
      title="Create your access and start managing society billing in one place."
      description="New residents can create their login here. If you need admin-side access, continue to the admin portal so an existing admin can approve or create your account."
      accent={mode === "admin" ? "admin" : "resident"}
    >
      <Card className="border-transparent bg-transparent shadow-none">
        <CardHeader className="border-slate-200/80 dark:border-slate-700/70">
          <div className="flex flex-wrap gap-2">
            <Button variant={mode === "resident" ? "success" : "outline"} onClick={() => setMode("resident")}>
              New Resident
            </Button>
            <Button variant={mode === "admin" ? "primary" : "outline"} onClick={() => setMode("admin")}>
              New Admin / Staff
            </Button>
          </div>
          <CardTitle className="mt-4 text-xl">
            {mode === "resident" ? "Resident Signup" : "Admin Access Request"}
          </CardTitle>
        </CardHeader>
        <CardContent>
          {mode === "resident" ? (
            <>
              <form onSubmit={onSubmit} className="space-y-3">
                <Input name="name" placeholder="Full name" value={form.name} onChange={onChange} />
                <Input name="email" placeholder="Email" value={form.email} onChange={onChange} />
                <Input name="phone" placeholder="Phone" value={form.phone} onChange={onChange} />
                <Input name="password" type="password" placeholder="Password" value={form.password} onChange={onChange} />
                <Button className="w-full" variant="success" type="submit" disabled={loading}>
                  {loading ? "Creating account..." : "Create Resident Account"}
                </Button>
              </form>
              {message ? <p className="mt-3 text-sm text-emerald-700 dark:text-emerald-300">{message}</p> : null}
              {error ? <p className="mt-3 text-sm text-red-600">{error}</p> : null}
            </>
          ) : (
            <div className="space-y-4 rounded-[1.25rem] border border-blue-200/70 bg-blue-50/80 p-4 text-sm text-slate-700 dark:border-blue-900/50 dark:bg-slate-900/60 dark:text-slate-200">
              <p>
                Admin, accountant, manager, and super admin accounts are created from the secure admin side so permissions stay controlled.
              </p>
              <div className="flex flex-wrap gap-2">
                <Link href="/admin/login">
                  <Button variant="primary">Open Admin Login</Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline">Back to Resident Login</Button>
                </Link>
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-wrap gap-4 text-sm">
            <Link className="font-medium text-emerald-700 hover:underline dark:text-emerald-300" href="/login">
              Already a resident? Login
            </Link>
            <Link className="font-medium text-blue-700 hover:underline dark:text-blue-300" href="/admin/login">
              Already admin? Open admin login
            </Link>
          </div>
        </CardContent>
      </Card>
    </AuthShell>
  );
}
