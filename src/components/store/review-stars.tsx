import { Star } from "lucide-react";

import { cn } from "@/lib/utils";

export function ReviewStars({
  value,
  max = 5,
  className,
}: {
  value: number;
  max?: number;
  className?: string;
}) {
  const normalized = Math.max(0, Math.min(max, Math.round(value)));

  return (
    <div className={cn("flex items-center gap-0.5", className)} aria-label={`${normalized} out of ${max} stars`}>
      {Array.from({ length: max }).map((_, index) => {
        const filled = index < normalized;
        return (
          <Star
            key={index}
            className={cn("h-4 w-4", filled ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-700")}
          />
        );
      })}
    </div>
  );
}
