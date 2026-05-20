"use client";

import { useTransition } from "react";
import { Heart, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { addToWishlistAction } from "@/actions/cart";
import { Button } from "@/components/ui/button";

export function AddToWishlistButton({ productId }: { productId: string }) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="icon"
      variant="outline"
      onClick={() =>
        startTransition(async () => {
          const result = await addToWishlistAction({ productId });
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
      disabled={isPending}
      aria-label="Add to wishlist"
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <Heart className="h-4 w-4" />}
    </Button>
  );
}
