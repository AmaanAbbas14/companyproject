import { cn } from "./cn";

export function Table({ className, children, ...props }) {
  return (
    <div className={cn("overflow-x-auto rounded-[1.25rem]", className)} {...props}>
      <table className="min-w-full text-sm text-slate-700 dark:text-slate-200">{children}</table>
    </div>
  );
}

export function THead({ children }) {
  return <thead className="bg-slate-50/90 text-slate-500 dark:bg-slate-800/70 dark:text-slate-400">{children}</thead>;
}

export function TH({ className, children }) {
  return <th className={cn("px-4 py-3 text-left text-xs font-semibold uppercase tracking-[0.18em]", className)}>{children}</th>;
}

export function TBody({ children }) {
  return <tbody className="divide-y divide-slate-200/80 dark:divide-slate-700/70">{children}</tbody>;
}

export function TR({ className, children }) {
  return <tr className={cn("transition-colors hover:bg-slate-50/80 dark:hover:bg-slate-800/45", className)}>{children}</tr>;
}

export function TD({ className, children, ...props }) {
  return (
    <td className={cn("px-4 py-3.5 text-slate-800 dark:text-slate-200", className)} {...props}>
      {children}
    </td>
  );
}
