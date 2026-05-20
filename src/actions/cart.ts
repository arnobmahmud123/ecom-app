"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const addToCartSchema = z.object({
  productId: z.string().cuid(),
  quantity: z.coerce.number().int().min(1).max(20).default(1),
});

export async function addToCartAction(input: unknown) {
  const session = await auth();

  if (!session?.user?.id) {
    return {
      ok: false,
      message: "Please login to add items to cart.",
    };
  }

  const parsed = addToCartSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid cart payload.",
    };
  }

  const { productId, quantity } = parsed.data;

  const product = await prisma.product.findUnique({
    where: {
      id: productId,
    },
    include: {
      batches: {
        select: {
          quantity: true,
        },
      },
    },
  });

  if (!product || !product.isActive) {
    return {
      ok: false,
      message: "Product is not available.",
    };
  }

  const stock = product.batches.reduce((sum, batch) => sum + batch.quantity, 0);

  if (stock <= 0) {
    return {
      ok: false,
      message: "This product is currently out of stock.",
    };
  }

  if (Number(product.salePrice) <= 0) {
    return {
      ok: false,
      message: "Price is unavailable for this product right now.",
    };
  }

  const cart = await prisma.cart.upsert({
    where: {
      userId: session.user.id,
    },
    update: {},
    create: {
      userId: session.user.id,
    },
  });

  await prisma.cartItem.upsert({
    where: {
      cartId_productId: {
        cartId: cart.id,
        productId,
      },
    },
    update: {
      quantity: {
        increment: quantity,
      },
    },
    create: {
      cartId: cart.id,
      productId,
      quantity,
    },
  });

  revalidatePath("/cart");

  return {
    ok: true,
    message: "Item added to cart.",
  };
}

const wishlistSchema = z.object({
  productId: z.string().cuid(),
});

export async function addToWishlistAction(input: unknown) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      message: "Please login to save wishlist.",
    };
  }

  const parsed = wishlistSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid wishlist payload.",
    };
  }

  await prisma.wishlistItem.upsert({
    where: {
      userId_productId: {
        userId: session.user.id,
        productId: parsed.data.productId,
      },
    },
    update: {},
    create: {
      userId: session.user.id,
      productId: parsed.data.productId,
    },
  });

  revalidatePath("/account/wishlist");

  return {
    ok: true,
    message: "Saved to wishlist.",
  };
}
