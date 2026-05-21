"use client";

import Badge from "./ui/Badge";
import { cn } from "./ui/cn";

export default function PageIntro({
  eyebrow,
  title,
  description,
  badge,
  actions,
  className
}) {
  return (
    <section
      className={cn(
        "relative overflow-hidden rounded-[2rem] border border-white/60 bg-gradient-to-br from-slate-950 via-slate-900 to-blue-950 px-6 py-7 text-white shadow-[var(--shadow-strong)] sm:px-8",
        className
      )}
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(16,185,129,0.26),transparent_30%),radial-gradient(circle_at_bottom_right,rgba(59,130,246,0.24),transparent_34%)]" />
      <div className="relative flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="max-w-3xl">
          {eyebrow ? (
            <div className="text-xs font-semibold uppercase tracking-[0.28em] text-blue-100/70">{eyebrow}</div>
          ) : null}
          <h1 className="mt-3 text-3xl font-semibold sm:text-4xl">{title}</h1>
          {description ? (
            <p className="mt-4 max-w-2xl text-sm leading-6 text-slate-200 sm:text-base">{description}</p>
          ) : null}
        </div>

        <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
          {badge ? (
            <Badge className="border border-white/15 bg-white/10 px-3 py-1.5 text-slate-100" variant="neutral">
              {badge}
            </Badge>
          ) : null}
          {actions ? <div className="flex flex-wrap gap-3">{actions}</div> : null}
        </div>
      </div>
    </section>
  );
}
