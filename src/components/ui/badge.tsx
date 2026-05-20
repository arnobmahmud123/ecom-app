import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-medium transition-colors",
  {
    variants: {
      variant: {
        default: "border-transparent bg-emerald-600 text-white",
        secondary: "border-transparent bg-slate-200 text-slate-800 dark:bg-slate-800 dark:text-slate-100",
        warning: "border-transparent bg-amber-500 text-white",
        danger: "border-transparent bg-rose-600 text-white",
        outline: "border-slate-300 text-slate-700 dark:border-slate-700 dark:text-slate-100",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

type BadgeProps = React.HTMLAttributes<HTMLDivElement> & VariantProps<typeof badgeVariants>;

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
