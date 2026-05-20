"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";
import { createProductReviewSchema, voteReviewSchema } from "@/lib/validators/review";

export async function createProductReviewAction(input: unknown) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      message: "Please login to submit a review.",
    };
  }

  const parsed = createProductReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid review details. Check rating and comment.",
    };
  }

  const payload = parsed.data;

  const product = await prisma.product.findUnique({
    where: { id: payload.productId },
    select: { id: true, slug: true, isActive: true },
  });

  if (!product || !product.isActive) {
    return {
      ok: false,
      message: "Product not found.",
    };
  }

  const verifiedPurchase = Boolean(
    await prisma.orderItem.findFirst({
      where: {
        productId: payload.productId,
        order: {
          customerId: session.user.id,
          status: {
            in: ["CONFIRMED", "PROCESSING", "SHIPPED", "DELIVERED"],
          },
        },
      },
      select: {
        id: true,
      },
    }),
  );

  await prisma.productReview.upsert({
    where: {
      productId_userId: {
        productId: payload.productId,
        userId: session.user.id,
      },
    },
    update: {
      rating: payload.rating,
      title: payload.title?.trim() || null,
      comment: payload.comment.trim(),
      verifiedPurchase,
      isPublished: true,
    },
    create: {
      productId: payload.productId,
      userId: session.user.id,
      rating: payload.rating,
      title: payload.title?.trim() || null,
      comment: payload.comment.trim(),
      verifiedPurchase,
      isPublished: true,
    },
  });

  revalidatePath(`/products/${product.slug}`);

  return {
    ok: true,
    message: "Review submitted successfully.",
  };
}

export async function voteProductReviewAction(input: unknown) {
  const session = await auth();
  if (!session?.user?.id) {
    return {
      ok: false,
      message: "Please login to vote on reviews.",
    };
  }

  const parsed = voteReviewSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid vote payload.",
    };
  }

  const { reviewId, isHelpful } = parsed.data;

  const review = await prisma.productReview.findUnique({
    where: { id: reviewId },
    select: {
      id: true,
      isPublished: true,
      product: {
        select: {
          slug: true,
        },
      },
    },
  });

  if (!review || !review.isPublished) {
    return {
      ok: false,
      message: "Review not found.",
    };
  }

  const existingVote = await prisma.productReviewVote.findUnique({
    where: {
      reviewId_userId: {
        reviewId,
        userId: session.user.id,
      },
    },
    select: {
      id: true,
      isHelpful: true,
    },
  });

  if (existingVote && existingVote.isHelpful === isHelpful) {
    await prisma.productReviewVote.delete({
      where: {
        id: existingVote.id,
      },
    });
  } else {
    await prisma.productReviewVote.upsert({
      where: {
        reviewId_userId: {
          reviewId,
          userId: session.user.id,
        },
      },
      update: {
        isHelpful,
      },
      create: {
        reviewId,
        userId: session.user.id,
        isHelpful,
      },
    });
  }

  const helpfulCount = await prisma.productReviewVote.count({
    where: {
      reviewId,
      isHelpful: true,
    },
  });

  await prisma.productReview.update({
    where: { id: reviewId },
    data: {
      helpfulCount,
    },
  });

  revalidatePath(`/products/${review.product.slug}`);

  return {
    ok: true,
    message: "Review feedback saved.",
  };
}
