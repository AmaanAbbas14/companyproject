"use client";

import Link from "next/link";
import Button from "./ui/Button";
import ThemeToggle from "./ThemeToggle";

export default function AuthShell({
  eyebrow,
  title,
  description,
  accent = "resident",
  backHref = "/",
  backLabel = "Back to Home",
  children
}) {
  const accentStyles = accent === "admin"
    ? {
        badge: "border-blue-200/80 bg-white/80 text-blue-700 dark:border-blue-900/60 dark:bg-slate-900/75 dark:text-blue-200",
        panel: "from-slate-950 via-slate-900 to-blue-950",
        glow: "bg-[radial-gradient(circle_at_top_left,rgba(59,130,246,0.24),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(99,102,241,0.22),transparent_34%)]"
      }
    : {
        badge: "border-emerald-200/80 bg-white/80 text-emerald-700 dark:border-emerald-900/60 dark:bg-slate-900/75 dark:text-emerald-200",
        panel: "from-emerald-950 via-teal-900 to-cyan-950",
        glow: "bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.24),transparent_28%),radial-gradient(circle_at_bottom_right,rgba(34,197,94,0.2),transparent_34%)]"
      };

  return (
    <main className="dashboard-shell min-h-screen px-6 py-10">
      <div className="mx-auto grid min-h-[calc(100vh-5rem)] max-w-6xl items-center gap-10 lg:grid-cols-[1.05fr_0.95fr]">
        <section className={`relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br ${accentStyles.panel} px-7 py-8 text-white shadow-[var(--shadow-strong)] sm:px-9 sm:py-10`}>
          <div className={`absolute inset-0 ${accentStyles.glow}`} />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className={`inline-flex rounded-full border px-4 py-2 text-xs font-medium uppercase tracking-[0.22em] shadow-sm ${accentStyles.badge}`}>
                {eyebrow}
              </div>
              <div className="flex items-center gap-3">
                <Link href={backHref}>
                  <Button variant="outline" className="border-white/20 bg-white/10 text-white hover:bg-white/15 hover:text-white">
                    {backLabel}
                  </Button>
                </Link>
                <ThemeToggle compact />
              </div>
            </div>
            <h1 className="mt-8 text-4xl font-semibold tracking-tight sm:text-5xl">{title}</h1>
            <p className="mt-5 max-w-xl text-base leading-7 text-slate-200 sm:text-lg sm:leading-8">
              {description}
            </p>
          </div>
        </section>

        <section className="theme-surface rounded-[2rem] p-1">
          <div className="rounded-[1.7rem] bg-white/82 p-1 dark:bg-slate-900/80">
            {children}
          </div>
        </section>
      </div>
    </main>
  );
}
