"use client";

import { useEffect, useState } from "react";
import AdminNav from "../../../components/AdminNav";
import { apiRequestAuth } from "../../../services/api";
import { useAuthGuard } from "../../../services/useAuthGuard";
import { FLAT_TYPE_OPTIONS } from "../../../constants/flatTypes";

const emptyForm = { flat_type: "", monthly_amount: "", effective_from: "", effective_to: "" };

function toDateInputString(value) {
  if (!value) return "";
  return String(value).slice(0, 10);
}

function toMonthStart(value) {
  const dateValue = toDateInputString(value);
  if (!dateValue) return "";
  const date = new Date(`${dateValue}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCDate(1);
  return date.toISOString().slice(0, 10);
}

function isFirstDayOfMonth(value) {
  const normalized = toDateInputString(value);
  if (!normalized) return false;
  return normalized.endsWith("-01");
}

function getNextMonthStart(value) {
  if (!value) return "";
  const date = new Date(`${toDateInputString(value)}T00:00:00.000Z`);
  if (Number.isNaN(date.getTime())) return "";
  date.setUTCMonth(date.getUTCMonth() + 1, 1);
  return date.toISOString().slice(0, 10);
}

export default function AdminSubscriptions() {
  useAuthGuard("admin");
  const [plans, setPlans] = useState([]);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState("");
  const [editingPlanId, setEditingPlanId] = useState(null);
  const [editNotice, setEditNotice] = useState("");

  const plansForType = plans.filter((plan) => plan.flat_type === form.flat_type);
  const selectedPlan = plansForType.find((plan) => plan.plan_status === "ACTIVE") || plansForType[0] || null;

  async function loadPlans() {
    try {
      const data = await apiRequestAuth("/api/admin/subscriptions");
      setPlans(data);
    } catch (err) {
      if (err.status === 401 || err.status === 403) return;
      setError("Failed to load plans");
    }
  }

  useEffect(() => {
    loadPlans();
  }, []);

  function onChange(e) {
    const next = { ...form, [e.target.name]: e.target.value };
    if (e.target.name === "flat_type" && !editingPlanId) {
      const matchingPlans = plans.filter((item) => item.flat_type === e.target.value);
      const plan = matchingPlans.find((item) => item.plan_status === "ACTIVE") || matchingPlans[0] || null;
      if (plan) {
        next.effective_from = getNextMonthStart(plan.effective_from);
      }
    }
    setForm(next);
  }

  async function onSubmit(e) {
    e.preventDefault();
    setError("");
    try {
      await apiRequestAuth(editingPlanId ? `/api/admin/subscriptions/${editingPlanId}` : "/api/admin/subscriptions", {
        method: editingPlanId ? "PUT" : "POST",
        body: JSON.stringify({
          flat_type: form.flat_type,
          monthly_amount: Number(form.monthly_amount),
          effective_from: form.effective_from,
          effective_to: form.effective_to || null
        })
      });
      setForm(emptyForm);
      setEditingPlanId(null);
      setEditNotice("");
      await loadPlans();
    } catch (err) {
      setError(err?.message || "Failed to save plan");
    }
  }

  function startEdit(plan) {
    const normalizedEffectiveFrom = isFirstDayOfMonth(plan.effective_from)
      ? toDateInputString(plan.effective_from)
      : toMonthStart(plan.effective_from);
    setEditingPlanId(plan.id);
    setError("");
    setEditNotice(
      normalizedEffectiveFrom !== toDateInputString(plan.effective_from)
        ? `This plan had a legacy non-month-start effective date (${toDateInputString(plan.effective_from)}). The form has normalized it to ${normalizedEffectiveFrom}.`
        : ""
    );
    setForm({
      flat_type: plan.flat_type,
      monthly_amount: String(plan.monthly_amount),
      effective_from: normalizedEffectiveFrom,
      effective_to: toDateInputString(plan.effective_to)
    });
  }

  function resetForm() {
    setEditingPlanId(null);
    setError("");
    setEditNotice("");
    setForm(emptyForm);
  }

  return (
    <main className="max-w-5xl mx-auto p-8">
      <AdminNav />
      <h1 className="text-2xl font-semibold">Subscription Plans</h1>

      <form onSubmit={onSubmit} className="mt-6 grid gap-3 sm:grid-cols-4">
        <select className="border rounded px-3 py-2 disabled:bg-neutral-100" name="flat_type" value={form.flat_type} onChange={onChange} disabled={Boolean(editingPlanId)}>
          <option value="">Select Flat Type</option>
          {FLAT_TYPE_OPTIONS.map((option) => (
            <option key={option} value={option}>{option}</option>
          ))}
        </select>
        <input className="border rounded px-3 py-2" name="monthly_amount" placeholder="Monthly Amount" value={form.monthly_amount} onChange={onChange} />
        <input className="border rounded px-3 py-2" type="date" name="effective_from" value={form.effective_from} onChange={onChange} />
        <input className="border rounded px-3 py-2" type="date" name="effective_to" value={form.effective_to} onChange={onChange} />
        <button className="bg-blue-600 text-white rounded px-4 py-2">{editingPlanId ? "Update Plan" : "Add Plan"}</button>
      </form>
      {editingPlanId ? (
        <div className="mt-2 flex items-center gap-3 text-sm text-neutral-600">
          <span>Editing subscription #{editingPlanId}. Flat type is locked during edit.</span>
          <button className="text-blue-600" type="button" onClick={resetForm}>Cancel edit</button>
        </div>
      ) : null}
      {editNotice ? <p className="mt-2 text-sm text-amber-700">{editNotice}</p> : null}
      {selectedPlan ? (
        <p className="mt-2 text-sm text-neutral-600">
          Current active {selectedPlan.flat_type} plan: ₹{selectedPlan.monthly_amount} from {toDateInputString(selectedPlan.effective_from)}.
          {selectedPlan.effective_to ? ` to ${toDateInputString(selectedPlan.effective_to)}.` : ""}
          Next valid start date: <span className="font-medium">{getNextMonthStart(selectedPlan.effective_from)}</span>.
          Leave effective to blank for an open-ended active plan.
        </p>
      ) : (
        <p className="mt-2 text-sm text-neutral-600">
          Pick a flat type and use the first day of the month for effective from. Effective to is optional.
        </p>
      )}
      {error ? <p className="text-red-600 text-sm mt-2">{error}</p> : null}

      <div className="mt-6 border rounded">
        <table className="w-full text-sm">
          <thead className="bg-neutral-100">
            <tr>
              <th className="text-left p-2">Flat Type</th>
              <th className="text-left p-2">Amount</th>
              <th className="text-left p-2">Effective From</th>
              <th className="text-left p-2">Effective To</th>
              <th className="text-left p-2">Status</th>
              <th className="text-left p-2">Action</th>
            </tr>
          </thead>
          <tbody>
            {plans.map((p) => (
              <tr key={p.id} className="border-t">
                <td className="p-2">{p.flat_type}</td>
                <td className="p-2">₹{p.monthly_amount}</td>
                <td className="p-2">{String(p.effective_from).slice(0, 10)}</td>
                <td className="p-2">{p.effective_to ? String(p.effective_to).slice(0, 10) : "-"}</td>
                <td className="p-2">{p.plan_status}</td>
                <td className="p-2">
                  <button className="text-blue-600" type="button" onClick={() => startEdit(p)}>Edit</button>
                </td>
              </tr>
            ))}
            {plans.length === 0 ? (
              <tr><td className="p-3 text-neutral-500" colSpan="6">No plans</td></tr>
            ) : null}
          </tbody>
        </table>
      </div>
    </main>
  );
}
