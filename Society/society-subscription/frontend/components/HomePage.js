"use client";

import Link from "next/link";
import Button from "./ui/Button";

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden px-6 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.16),transparent_26%),radial-gradient(circle_at_top_right,rgba(59,130,246,0.18),transparent_28%),radial-gradient(circle_at_bottom,rgba(14,165,233,0.10),transparent_34%)]" />
      <div className="mx-auto flex min-h-[calc(100vh-5rem)] max-w-6xl flex-col justify-center">
        <section className="relative overflow-hidden rounded-[2.25rem] border border-white/60 bg-slate-950 px-7 py-10 text-white shadow-[var(--shadow-strong)] sm:px-10 sm:py-14">
          <div className="absolute inset-0 bg-[linear-gradient(135deg,rgba(255,255,255,0.04),transparent_36%),radial-gradient(circle_at_top_left,rgba(16,185,129,0.22),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.22),transparent_32%)]" />
          <div className="relative grid gap-10 lg:grid-cols-[1.2fr_0.8fr] lg:items-end">
            <div className="max-w-3xl">
              <div className="inline-flex rounded-full border border-white/15 bg-white/10 px-4 py-2 text-xs font-semibold uppercase tracking-[0.24em] text-blue-100/90">
                Society Subscription Management
              </div>
              <h1 className="mt-6 max-w-4xl text-4xl font-semibold leading-tight sm:text-6xl">
                Billing, collections, and resident clarity in one modern control center.
              </h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-200">
                Manage monthly dues, payment visibility, subscription plans, reports, and notifications through a cleaner workflow built for both admin teams and residents.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Link href="/admin/login">
                  <Button>Open Admin Portal</Button>
                </Link>
                <Link href="/login">
                  <Button variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white">
                    Open Resident Portal
                  </Button>
                </Link>
              </div>
              <div className="mt-8 grid gap-3 sm:grid-cols-3">
                <div className="rounded-[1.25rem] border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Collections</div>
                  <div className="mt-2 text-2xl font-semibold">Faster</div>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Resident Access</div>
                  <div className="mt-2 text-2xl font-semibold">Clearer</div>
                </div>
                <div className="rounded-[1.25rem] border border-white/10 bg-white/8 p-4 backdrop-blur-sm">
                  <div className="text-xs font-semibold uppercase tracking-[0.2em] text-slate-300">Reports</div>
                  <div className="mt-2 text-2xl font-semibold">Export-ready</div>
                </div>
              </div>
            </div>

            <div className="grid gap-4">
              <div className="rounded-[1.75rem] border border-white/12 bg-white/10 p-5 backdrop-blur-md">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-blue-100/75">Admin Portal</div>
                <h2 className="mt-3 text-2xl font-semibold">Control collections and operations</h2>
                <p className="mt-3 text-sm leading-6 text-slate-200">
                  Manage flats, pricing history, billing cycles, offline payments, reports, and targeted reminders from one admin workflow.
                </p>
              </div>
              <div className="rounded-[1.75rem] border border-white/12 bg-white/10 p-5 backdrop-blur-md">
                <div className="text-xs font-semibold uppercase tracking-[0.2em] text-emerald-100/75">Resident Portal</div>
                <h2 className="mt-3 text-2xl font-semibold">Track bills with clarity</h2>
                <p className="mt-3 text-sm leading-6 text-slate-200">
                  Residents can review monthly status, pay dues, revisit receipts, and stay updated without back-and-forth confusion.
                </p>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid gap-6 lg:grid-cols-[1.2fr_0.8fr]">
          <div className="rounded-[2rem] border border-white/60 bg-white/78 p-7 shadow-[var(--shadow-soft)] backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/78">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Why It Feels Better</div>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div className="rounded-[1.25rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">One source of truth</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Flat directory, billing history, payment entry, and notifications stay connected.</p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Cleaner monthly workflows</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Generate records, review pending, and close payments with less manual jumping.</p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Clear resident communication</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Send broad announcements or narrow outreach when only specific users matter.</p>
              </div>
              <div className="rounded-[1.25rem] bg-slate-50 p-4 dark:bg-slate-800/70">
                <h3 className="text-lg font-semibold text-slate-950 dark:text-slate-100">Reports that travel well</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600 dark:text-slate-300">Monthly and yearly exports make handover to committees and finance teams easier.</p>
              </div>
            </div>
          </div>

          <div className="rounded-[2rem] border border-white/60 bg-white/78 p-7 shadow-[var(--shadow-soft)] backdrop-blur-sm dark:border-slate-700/70 dark:bg-slate-900/78">
            <div className="text-xs font-semibold uppercase tracking-[0.24em] text-slate-500 dark:text-slate-400">Platform Flow</div>
            <div className="mt-4 space-y-4">
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">1. Configure flats and pricing</div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">Set flat types, map residents, and maintain subscription plan versions.</div>
              </div>
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">2. Generate and monitor monthly billing</div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">Track paid vs pending records with export and reconciliation support.</div>
              </div>
              <div className="rounded-[1.25rem] border border-slate-200 bg-white/90 p-4 dark:border-slate-700 dark:bg-slate-800/70">
                <div className="text-sm font-semibold text-slate-950 dark:text-slate-100">3. Notify and recover faster</div>
                <div className="mt-1 text-sm text-slate-600 dark:text-slate-300">Send updates to everyone or selected residents as collection action changes.</div>
              </div>
            </div>
          </div>
        </section>

        <section className="mt-8 grid w-full max-w-5xl gap-6 lg:grid-cols-2">
          <Link
            href="/login"
            className="group rounded-[1.75rem] border border-white/60 bg-white/80 p-8 shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-1 hover:bg-white dark:border-slate-700/70 dark:bg-slate-900/78 dark:hover:bg-slate-900"
          >
            <div className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Resident Portal
            </div>
            <h2 className="text-2xl font-semibold text-slate-950 dark:text-slate-100">Track bills with clarity</h2>
            <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">
              Residents can check monthly status, pay dues, open detailed bills, and revisit old receipts without confusion.
            </p>
            <div className="mt-6 text-sm font-medium text-blue-600 transition-transform duration-200 group-hover:translate-x-1">
              Open Resident Login
            </div>
          </Link>
          <Link
            href="/admin/login"
            className="group rounded-[1.75rem] border border-white/60 bg-white/80 p-8 shadow-[var(--shadow-soft)] transition-all duration-200 hover:-translate-y-1 hover:bg-white dark:border-slate-700/70 dark:bg-slate-900/78 dark:hover:bg-slate-900"
          >
            <div className="mb-4 text-sm font-semibold text-slate-700 dark:text-slate-300">
              Admin Portal
            </div>
            <h2 className="text-2xl font-semibold text-slate-950 dark:text-slate-100">Control collections and operations</h2>
            <p className="mt-3 max-w-md text-slate-600 dark:text-slate-300">
              Admins can manage flats, subscription plans, monthly records, manual payments, reports, and resident reminders.
            </p>
            <div className="mt-6 text-sm font-medium text-blue-600 transition-transform duration-200 group-hover:translate-x-1">
              Open Admin Login
            </div>
          </Link>
        </section>
      </div>
    </main>
  );
}
