import { cn } from "./cn";

export default function Select({ className, children, ...props }) {
  return (
    <select
      className={cn(
        "h-11 w-full rounded-xl border border-slate-300 bg-white/95 px-3.5 text-sm text-slate-900 outline-none transition-all duration-150 focus:border-blue-500 focus:ring-4 focus:ring-blue-500/10 dark:border-slate-700 dark:bg-slate-900/90 dark:text-slate-100",
        className
      )}
      {...props}
    >
      {children}
    </select>
  );
}
