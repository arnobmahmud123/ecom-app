"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/auth";
import { prisma } from "@/lib/prisma";

const uploadSchema = z.object({
  note: z.string().trim().max(2000).optional(),
});

async function savePrescriptionFile(file: File) {
  const extension = path.extname(file.name).toLowerCase();
  const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

  if (!allowedExtensions.has(extension)) {
    throw new Error("Prescription file must be JPG, PNG, WEBP, or PDF.");
  }

  if (file.size > 8 * 1024 * 1024) {
    throw new Error("Prescription file must be 8MB or smaller.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "prescriptions");
  await mkdir(uploadDir, { recursive: true });

  const safeName = `${Date.now()}-${randomUUID()}${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadDir, safeName), buffer);

  return `/uploads/prescriptions/${safeName}`;
}

export async function uploadPrescriptionAction(formData: FormData) {
  const session = await auth();
  if (!session?.user?.id) {
    redirect("/login");
  }

  const parsed = uploadSchema.safeParse({
    note: String(formData.get("prescriptionNote") ?? ""),
  });

  if (!parsed.success) {
    const message = parsed.error.issues[0]?.message ?? "Prescription note is invalid.";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }

  const file = formData.get("prescriptionFile");
  if (!(file instanceof File) || file.size === 0) {
    redirect(`/checkout?error=${encodeURIComponent("Upload a prescription file for Rx medicines.")}`);
  }

  try {
    const cart = await prisma.cart.findUnique({
      where: { userId: session.user.id },
      include: {
        items: {
          include: {
            product: true,
          },
        },
      },
    });

    const rxItems = cart?.items.filter((item) => item.product.prescriptionRequired) ?? [];
    if (!rxItems.length) {
      redirect(`/checkout?error=${encodeURIComponent("Your cart does not currently need a prescription upload.")}`);
    }

    const fileUrl = await savePrescriptionFile(file);

    await prisma.prescriptionSubmission.create({
      data: {
        userId: session.user.id,
        status: "PENDING",
        fileUrl,
        note: parsed.data.note || null,
        items: {
          createMany: {
            data: rxItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
            })),
          },
        },
      },
    });

    revalidatePath("/checkout");
    revalidatePath("/admin/prescriptions");
    revalidatePath("/account/orders");
  } catch (error) {
    const message = error instanceof Error ? error.message : "Prescription upload failed.";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }

  redirect("/checkout?prescription=uploaded");
}
