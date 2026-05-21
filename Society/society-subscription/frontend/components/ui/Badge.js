import { cn } from "./cn";

const variants = {
  neutral: "bg-neutral-100 text-neutral-700 dark:bg-slate-800 dark:text-slate-200",
  info: "bg-blue-100 text-blue-700 dark:bg-blue-950/60 dark:text-blue-200",
  success: "bg-emerald-100 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-200",
  warning: "bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-200",
  danger: "bg-red-100 text-red-700 dark:bg-red-950/60 dark:text-red-200"
};

export default function Badge({ className, variant = "neutral", children, ...props }) {
  return (
    <span
      className={cn(
        "inline-flex items-center rounded-full px-2.5 py-1 text-xs font-medium",
        variants[variant] || variants.neutral,
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
}
