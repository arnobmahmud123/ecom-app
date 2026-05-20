"use client";

import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";

import { createProductReviewAction } from "@/actions/reviews";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";

export function ReviewForm({ productId }: { productId: string }) {
  const [rating, setRating] = useState(5);
  const [isPending, startTransition] = useTransition();

  return (
    <form
      className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-950/40"
      onSubmit={(event) => {
        event.preventDefault();
        const form = event.currentTarget;

        const formData = new FormData(form);
        const title = String(formData.get("title") ?? "");
        const comment = String(formData.get("comment") ?? "");

        startTransition(async () => {
          const result = await createProductReviewAction({
            productId,
            rating,
            title,
            comment,
          });

          if (!result.ok) {
            toast.error(result.message);
            return;
          }

          toast.success(result.message);
          form.reset();
          setRating(5);
        });
      }}
    >
      <div className="flex flex-wrap items-center gap-1">
        <p className="mr-2 text-sm font-medium text-slate-700 dark:text-slate-200">Your rating</p>
        {Array.from({ length: 5 }).map((_, index) => {
          const score = index + 1;
          return (
            <button
              key={score}
              type="button"
              onClick={() => setRating(score)}
              className="rounded p-1 transition hover:bg-amber-50 dark:hover:bg-amber-900/20"
              aria-label={`Set rating to ${score}`}
            >
              <Star
                className={cn(
                  "h-5 w-5",
                  score <= rating ? "fill-amber-400 text-amber-400" : "text-slate-300 dark:text-slate-700",
                )}
              />
            </button>
          );
        })}
      </div>

      <Input name="title" placeholder="Review title (optional)" maxLength={120} />
      <Textarea
        name="comment"
        placeholder="Share your experience with this medicine or product..."
        required
        minLength={10}
        maxLength={1200}
        className="min-h-28"
      />

      <div className="flex items-center justify-between gap-3">
        <p className="text-xs text-slate-500 dark:text-slate-400">Reviews are customer opinions and not medical advice.</p>
        <Button type="submit" size="sm" disabled={isPending}>
          {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
          <span className={cn(isPending ? "ml-1" : "")}>Post review</span>
        </Button>
      </div>
    </form>
  );
}
