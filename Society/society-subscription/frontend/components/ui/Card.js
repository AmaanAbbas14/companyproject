import { cn } from "./cn";

export function Card({ className, children, ...props }) {
  return (
    <div
      className={cn(
        "rounded-[1.5rem] border border-[var(--border-soft)] bg-white/88 shadow-[var(--shadow-soft)] backdrop-blur-sm",
        "dark:bg-slate-900/80",
        className
      )}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ className, children, ...props }) {
  return (
    <div className={cn("border-b border-slate-200/80 px-5 py-4 dark:border-slate-700/70 sm:px-6", className)} {...props}>
      {children}
    </div>
  );
}

export function CardTitle({ className, children, ...props }) {
  return (
    <h2 className={cn("text-base font-semibold text-slate-950 dark:text-slate-100", className)} {...props}>
      {children}
    </h2>
  );
}

export function CardContent({ className, children, ...props }) {
  return (
    <div className={cn("px-5 py-4 sm:px-6", className)} {...props}>
      {children}
    </div>
  );
}
