"use client";

import { useTransition } from "react";
import { Loader2, ThumbsDown, ThumbsUp } from "lucide-react";
import { toast } from "sonner";

import { voteProductReviewAction } from "@/actions/reviews";
import { Button } from "@/components/ui/button";

export function ReviewVoteActions({ reviewId }: { reviewId: string }) {
  const [isPending, startTransition] = useTransition();

  const vote = (isHelpful: boolean) =>
    startTransition(async () => {
      const result = await voteProductReviewAction({ reviewId, isHelpful });
      if (!result.ok) {
        toast.error(result.message);
        return;
      }
      toast.success(result.message);
    });

  return (
    <div className="flex items-center gap-2">
      <Button type="button" size="sm" variant="outline" onClick={() => vote(true)} disabled={isPending}>
        {isPending ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <ThumbsUp className="h-3.5 w-3.5" />}
        <span className="ml-1">Helpful</span>
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={() => vote(false)} disabled={isPending}>
        <ThumbsDown className="h-3.5 w-3.5" />
      </Button>
    </div>
  );
}
