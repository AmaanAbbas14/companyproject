"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import UserNav from "../../components/UserNav";
import PageIntro from "../../components/PageIntro";
import Button from "../../components/ui/Button";
import Select from "../../components/ui/Select";
import { Card, CardContent, CardHeader, CardTitle } from "../../components/ui/Card";
import Badge from "../../components/ui/Badge";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";

const RAZORPAY_SDK_SRC = "https://checkout.razorpay.com/v1/checkout.js";

function loadRazorpaySdk() {
  if (typeof window === "undefined") {
    return Promise.resolve(false);
  }
  if (window.Razorpay) {
    return Promise.resolve(true);
  }

  const existingScript = document.querySelector(`script[src="${RAZORPAY_SDK_SRC}"]`);
  if (existingScript) {
    return new Promise((resolve) => {
      const onLoad = () => resolve(Boolean(window.Razorpay));
      const onError = () => resolve(false);
      existingScript.addEventListener("load", onLoad, { once: true });
      existingScript.addEventListener("error", onError, { once: true });
    });
  }

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = RAZORPAY_SDK_SRC;
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function PayNowContent() {
  useAuthGuard("resident");
  const searchParams = useSearchParams();
  const [pending, setPending] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);
  const [sdkReady, setSdkReady] = useState(false);
  const [sdkError, setSdkError] = useState("");

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    let active = true;

    async function prepareSdk() {
      const loaded = await loadRazorpaySdk();
      if (!active) return;
      setSdkReady(loaded);
      if (!loaded) {
        setSdkError("Razorpay checkout could not be loaded. Check your network, browser extensions, or site allow-lists and try again.");
      }
    }

    prepareSdk();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const monthParam = searchParams.get('month');
    const yearParam = searchParams.get('year');
    if (monthParam && yearParam && pending.length > 0) {
      const record = pending.find(r => String(r.month) === monthParam && String(r.year) === yearParam);
      if (record) {
        setSelected(record);
      }
    }
  }, [pending, searchParams]);

  async function loadData() {
    try {
      const dash = await apiRequestAuth("/api/user/dashboard");
      setUser(dash.user);
      const records = await apiRequestAuth("/api/user/subscriptions");
      const pendingRecords = records.filter((r) => r.status === "PENDING");
      setPending(pendingRecords);
      if (pendingRecords.length) setSelected(pendingRecords[0]);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load pending subscriptions");
    }
  }

  async function handlePay() {
    if (!selected || !user) return;
    setError("");
    setLoading(true);
    try {
      if (!process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID) {
        setError("Razorpay public key is missing in frontend environment.");
        return;
      }

      const loaded = window.Razorpay ? true : await loadRazorpaySdk();
      setSdkReady(loaded);
      if (!loaded) {
        setSdkError("Razorpay checkout could not be loaded. Check your network, browser extensions, or site allow-lists and try again.");
        setError("Payment gateway failed to load.");
        return;
      }

      const orderRes = await apiRequestAuth("/api/payments/order", {
        method: "POST",
        body: JSON.stringify({ month: selected.month, year: selected.year })
      });

      const options = {
        key: process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID,
        amount: orderRes.order.amount,
        currency: orderRes.order.currency,
        order_id: orderRes.order.id,
        name: "Society Subscription",
        description: `Month ${selected.month}/${selected.year}`,
        handler: async function (response) {
          await apiRequestAuth("/api/payments/verify", {
            method: "POST",
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              month: selected.month,
              year: selected.year
            })
          });
          await loadData();
        }
      };

      if (!window.Razorpay) {
        setError("Payment gateway failed to load.");
        return;
      }
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError(err.message || "Payment failed to start");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="dashboard-shell mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8">
      <UserNav />
      <PageIntro
        eyebrow="Payment Gateway"
        title="Clear pending dues through a guided payment flow."
        description="Choose any pending month, confirm the amount, and continue into Razorpay once the gateway is ready."
        badge={`${pending.length} pending record(s)`}
      />

      <section className="mt-6 grid gap-4 md:grid-cols-3">
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Pending Months</div>
            <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{pending.length}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Selected Amount</div>
            <div className="mt-2 text-2xl font-semibold text-slate-950 dark:text-slate-100">{selected ? `₹${selected.amount}` : "--"}</div>
          </CardContent>
        </Card>
        <Card className="glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
          <CardContent className="py-5">
            <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-500 dark:text-slate-400">Gateway</div>
            <div className="mt-2">
              <Badge variant={sdkReady ? "success" : "warning"}>{sdkReady ? "Ready" : "Loading"}</Badge>
            </div>
          </CardContent>
        </Card>
      </section>

      <Card className="mt-6 glass-panel border-white/50 bg-white/70 dark:bg-slate-900/70">
        <CardHeader className="border-white/40 dark:border-slate-700/60">
          <div className="flex items-center justify-between gap-3">
            <CardTitle>Pay Pending Bill</CardTitle>
            <Badge variant="info">{user?.name || "Resident"}</Badge>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">Select a pending month to pay:</p>
          <Select
            value={selected ? `${selected.month}-${selected.year}` : ""}
            onChange={(e) => {
              const [m, y] = e.target.value.split("-");
              const record = pending.find((r) => String(r.month) === m && String(r.year) === y);
              setSelected(record || null);
            }}
          >
            {pending.map((r) => (
              <option key={`${r.month}-${r.year}`} value={`${r.month}-${r.year}`}>
                {r.month}/{r.year} - ₹{r.amount}
              </option>
            ))}
            {pending.length === 0 ? <option value="">No pending records</option> : null}
          </Select>

          <div className="theme-muted-block rounded-[1.25rem] p-4 text-sm">
            {selected ? (
              <div className="space-y-1">
                <div className="font-semibold text-slate-950 dark:text-slate-100">Selected period: {selected.month}/{selected.year}</div>
                <div className="text-slate-600 dark:text-slate-300">Amount due: ₹{selected.amount}</div>
              </div>
            ) : (
              <div className="text-slate-600 dark:text-slate-300">No pending records available right now.</div>
            )}
          </div>

          <Button
            className="w-full sm:w-auto"
            variant="success"
            onClick={handlePay}
            disabled={!selected || loading || !sdkReady}
          >
            {loading ? "Starting..." : sdkReady ? "Pay with Razorpay" : "Loading payment gateway..."}
          </Button>

          {error ? <p className="text-red-600 text-sm">{error}</p> : null}
          {sdkError ? <p className="text-red-600 text-sm">{sdkError}</p> : null}
        </CardContent>
      </Card>
    </main>
  );
}

export default function PayNow() {
  return (
    <Suspense fallback={<main className="dashboard-shell mx-auto max-w-5xl px-4 py-6 sm:px-6 lg:px-8"><UserNav /><p className="mt-6 text-sm text-slate-500 dark:text-slate-400">Loading payment options...</p></main>}>
      <PayNowContent />
    </Suspense>
  );
}
