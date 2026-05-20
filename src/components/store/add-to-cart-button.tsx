"use client";

import { useTransition } from "react";
import { Loader2, ShoppingCart } from "lucide-react";
import { toast } from "sonner";

import { addToCartAction } from "@/actions/cart";
import { Button } from "@/components/ui/button";

export function AddToCartButton({
  productId,
  quantity = 1,
  disabled = false,
  label = "Add",
}: {
  productId: string;
  quantity?: number;
  disabled?: boolean;
  label?: string;
}) {
  const [isPending, startTransition] = useTransition();

  return (
    <Button
      type="button"
      size="sm"
      onClick={() =>
        startTransition(async () => {
          const result = await addToCartAction({ productId, quantity });
          if (!result.ok) {
            toast.error(result.message);
            return;
          }
          toast.success(result.message);
        })
      }
      disabled={isPending || disabled}
    >
      {isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : <ShoppingCart className="h-4 w-4" />}
      <span className="ml-1">{label}</span>
    </Button>
  );
}
