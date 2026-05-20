"use server";

import { revalidatePath } from "next/cache";

import { auth } from "@/auth";
import { reviewImageCandidate } from "@/lib/images/workflow";
import { imageReviewSchema } from "@/lib/validators/image";
import { canAccessAdmin } from "@/lib/rbac";

export async function reviewImageCandidateAction(input: unknown) {
  const session = await auth();

  if (!session?.user || !canAccessAdmin(session.user.role)) {
    return {
      ok: false,
      message: "Unauthorized",
    };
  }

  const parsed = imageReviewSchema.safeParse(input);

  if (!parsed.success) {
    return {
      ok: false,
      message: "Invalid review payload",
    };
  }

  await reviewImageCandidate({
    ...parsed.data,
    reviewerId: session.user.id,
  });

  revalidatePath("/admin/content/images");

  return {
    ok: true,
    message: "Image review updated",
  };
}
