"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import Script from "next/script";
import UserNav from "../../components/UserNav";
import { apiRequestAuth } from "../../services/api";
import { useAuthGuard } from "../../services/useAuthGuard";

function PayNowContent() {
  useAuthGuard("resident");
  const searchParams = useSearchParams();
  const [pending, setPending] = useState([]);
  const [selected, setSelected] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [user, setUser] = useState(null);

  useEffect(() => {
    loadData();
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
        setError("Razorpay script not loaded");
        setLoading(false);
        return;
      }
      const rzp = new window.Razorpay(options);
      rzp.open();
    } catch (err) {
      setError("Payment failed to start");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="max-w-5xl mx-auto p-8">
      <UserNav />
      <h1 className="text-2xl font-semibold">Pay Now</h1>

      <div className="mt-6 border rounded p-4 space-y-4">
        <p>Select a pending month to pay:</p>
        <select
          className="border rounded px-3 py-2"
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
        </select>

        <button
          className="bg-emerald-600 text-white rounded px-4 py-2 disabled:opacity-60"
          onClick={handlePay}
          disabled={!selected || loading}
        >
          {loading ? "Starting..." : "Pay with Razorpay"}
        </button>

        {error ? <p className="text-red-600 text-sm">{error}</p> : null}
      </div>

      <Script src="https://checkout.razorpay.com/v1/checkout.js" strategy="afterInteractive" />
    </main>
  );
}

export default function PayNow() {
  return (
    <Suspense fallback={<main className="max-w-5xl mx-auto p-8"><UserNav /><h1 className="text-2xl font-semibold">Pay Now</h1><p className="mt-6 text-sm text-neutral-500">Loading payment options...</p></main>}>
      <PayNowContent />
    </Suspense>
  );
}
