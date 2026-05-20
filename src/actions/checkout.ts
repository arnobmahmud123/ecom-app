"use server";

import { randomUUID } from "node:crypto";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

import { Prisma } from "@prisma/client";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";

import { auth } from "@/auth";
import { resolvePrescriptionGate } from "@/lib/catalog/prescription";
import { allocateFefoBatches } from "@/lib/inventory/fefo";
import { deliveryCharge, paymentMethodValues, requiresPaymentProof } from "@/lib/payments";
import { prisma } from "@/lib/prisma";

const bdPhoneRegex = /^(?:\+?8801|01)[3-9]\d{8}$/;

const checkoutSchema = z
  .object({
    label: z.string().trim().min(2).max(40).default("Delivery"),
    fullName: z.string().trim().min(3).max(120),
    phone: z.string().trim().regex(bdPhoneRegex, "Use a valid Bangladesh mobile number"),
    district: z.string().trim().min(2).max(80),
    area: z.string().trim().min(2).max(80),
    addressLine1: z.string().trim().min(5).max(180),
    addressLine2: z.string().trim().max(180).optional(),
    postalCode: z.string().trim().max(20).optional(),
    customerNote: z.string().trim().max(500).optional(),
    paymentMethod: z.enum(paymentMethodValues),
    paymentReference: z.string().trim().max(120).optional(),
    paymentProofNote: z.string().trim().max(300).optional(),
    saveAsDefault: z.boolean().default(false),
  })
  .superRefine((data, ctx) => {
    if (requiresPaymentProof(data.paymentMethod) && !data.paymentReference) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["paymentReference"],
        message: "Transaction ID or reference is required for digital or bank payments.",
      });
    }
  });

function makeOrderNo() {
  const now = new Date();
  const stamp = [
    now.getFullYear(),
    String(now.getMonth() + 1).padStart(2, "0"),
    String(now.getDate()).padStart(2, "0"),
  ].join("");

  const suffix = String(Math.floor(Math.random() * 9000) + 1000);
  return `ORD-${stamp}-${suffix}`;
}

async function savePaymentProofFile(file: File | null) {
  if (!file || file.size === 0) return null;

  const extension = path.extname(file.name).toLowerCase();
  const allowedExtensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".pdf"]);

  if (!allowedExtensions.has(extension)) {
    throw new Error("Payment proof must be JPG, PNG, WEBP, or PDF.");
  }

  if (file.size > 5 * 1024 * 1024) {
    throw new Error("Payment proof must be 5MB or smaller.");
  }

  const uploadDir = path.join(process.cwd(), "public", "uploads", "payment-proofs");
  await mkdir(uploadDir, { recursive: true });

  const safeName = `${Date.now()}-${randomUUID()}${extension}`;
  const buffer = Buffer.from(await file.arrayBuffer());
  await writeFile(path.join(uploadDir, safeName), buffer);

  return `/uploads/payment-proofs/${safeName}`;
}

export async function placeOrderAction(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect("/login");
  }

  const rawData = {
    label: String(formData.get("label") ?? "Delivery"),
    fullName: String(formData.get("fullName") ?? ""),
    phone: String(formData.get("phone") ?? ""),
    district: String(formData.get("district") ?? ""),
    area: String(formData.get("area") ?? ""),
    addressLine1: String(formData.get("addressLine1") ?? ""),
    addressLine2: String(formData.get("addressLine2") ?? ""),
    postalCode: String(formData.get("postalCode") ?? ""),
    customerNote: String(formData.get("customerNote") ?? ""),
    paymentMethod: String(formData.get("paymentMethod") ?? "COD"),
    paymentReference: String(formData.get("paymentReference") ?? ""),
    paymentProofNote: String(formData.get("paymentProofNote") ?? ""),
    saveAsDefault: formData.get("saveAsDefault") === "on",
  };

  const parsed = checkoutSchema.safeParse(rawData);

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0]?.message ?? "Checkout data is invalid.";
    redirect(`/checkout?error=${encodeURIComponent(firstIssue)}`);
  }

  const proofFile = formData.get("paymentProof");
  const paymentProofUrl = await savePaymentProofFile(proofFile instanceof File ? proofFile : null).catch((error: Error) => {
    redirect(`/checkout?error=${encodeURIComponent(error.message)}`);
  });

  const input = parsed.data;

  try {
    const result = await prisma.$transaction(async (tx) => {
      const cart = await tx.cart.findUnique({
        where: {
          userId: session.user.id,
        },
        include: {
          items: {
            include: {
              product: true,
            },
          },
        },
      });

      if (!cart?.items.length) {
        throw new Error("Your cart is empty.");
      }

      const prescriptionGate = resolvePrescriptionGate(
        cart.items.map((item) => ({
          productId: item.productId,
          quantity: item.quantity,
          prescriptionRequired: item.product.prescriptionRequired,
        })),
        await tx.prescriptionSubmission.findMany({
          where: {
            userId: session.user.id,
            status: {
              in: ["APPROVED", "PENDING", "REJECTED"],
            },
          },
          orderBy: [{ createdAt: "desc" }],
          include: {
            items: {
              select: {
                productId: true,
                quantity: true,
              },
            },
          },
        }),
      );

      if (!prescriptionGate.allowed) {
        const message =
          prescriptionGate.status === "PENDING"
            ? "Prescription approval is still pending. A pharmacist must review it before checkout."
            : prescriptionGate.status === "REJECTED"
              ? "The last prescription submission was rejected. Upload a new prescription to continue."
              : prescriptionGate.status === "EXPIRED"
                ? "The prescription approval expired. Upload a fresh prescription."
                : "Upload and approve a prescription before checking out Rx medicines.";
        throw new Error(message);
      }

      const subtotalAmount = cart.items.reduce((acc, item) => acc + Number(item.product.salePrice) * item.quantity, 0);
      const orderNo = makeOrderNo();

      let address = await tx.address.findFirst({
        where: {
          userId: session.user.id,
          fullName: input.fullName,
          phone: input.phone,
          district: input.district,
          area: input.area,
          addressLine1: input.addressLine1,
          addressLine2: input.addressLine2 || null,
          postalCode: input.postalCode || null,
        },
      });

      if (!address) {
        address = await tx.address.create({
          data: {
            userId: session.user.id,
            label: input.label,
            fullName: input.fullName,
            phone: input.phone,
            district: input.district,
            area: input.area,
            addressLine1: input.addressLine1,
            addressLine2: input.addressLine2 || null,
            postalCode: input.postalCode || null,
            isDefault: input.saveAsDefault,
          },
        });
      }

      if (input.saveAsDefault) {
        await tx.address.updateMany({
          where: {
            userId: session.user.id,
            id: {
              not: address.id,
            },
          },
          data: {
            isDefault: false,
          },
        });

        await tx.address.update({
          where: {
            id: address.id,
          },
          data: {
            isDefault: true,
            label: input.label,
          },
        });
      }

      const order = await tx.order.create({
        data: {
          orderNo,
          customerId: session.user.id,
          status: "PENDING",
          paymentStatus: "PENDING",
          paymentMethod: input.paymentMethod,
          paymentReference: input.paymentReference || null,
          paymentProofUrl,
          paymentProofNote: input.paymentProofNote || null,
          paymentSubmittedAt: input.paymentMethod === "COD" ? null : new Date(),
          subtotal: new Prisma.Decimal(subtotalAmount.toFixed(2)),
          discount: new Prisma.Decimal("0"),
          deliveryCharge: new Prisma.Decimal(deliveryCharge.toFixed(2)),
          total: new Prisma.Decimal((subtotalAmount + deliveryCharge).toFixed(2)),
          currency: "BDT",
          notes: input.customerNote || null,
          shippingAddressId: address.id,
          billingAddressId: address.id,
          prescriptionSubmissionId: prescriptionGate.approvedSubmissionId ?? null,
        },
      });

      for (const item of cart.items) {
        const allocations = await allocateFefoBatches(tx, item.productId, item.quantity);

        for (const allocation of allocations) {
          const updatedBatch = await tx.inventoryBatch.update({
            where: {
              id: allocation.batch.id,
            },
            data: {
              quantity: {
                decrement: allocation.quantity,
              },
            },
          });

          await tx.orderItem.create({
            data: {
              orderId: order.id,
              productId: item.productId,
              batchId: allocation.batch.id,
              quantity: allocation.quantity,
              unitPrice: item.product.salePrice,
              mrp: item.product.mrp,
              lineTotal: new Prisma.Decimal((Number(item.product.salePrice) * allocation.quantity).toFixed(2)),
            },
          });

          await tx.inventoryMovement.create({
            data: {
              productId: item.productId,
              warehouseId: allocation.batch.warehouseId,
              batchId: allocation.batch.id,
              type: "SALE",
              referenceType: "ORDER",
              referenceId: order.id,
              quantity: -allocation.quantity,
              beforeQty: allocation.batch.quantity,
              afterQty: updatedBatch.quantity,
              unitCost: allocation.batch.salePrice,
              note: `FEFO deduction for ${orderNo}`,
              performedById: session.user.id,
            },
          });
        }
      }

      await tx.cartItem.deleteMany({
        where: {
          cartId: cart.id,
        },
      });

      return order;
    });
    revalidatePath("/cart");
    revalidatePath("/checkout");
    revalidatePath("/account");
    revalidatePath("/account/orders");
    revalidatePath("/admin");
    revalidatePath("/admin/orders");

    redirect(`/order-confirmation/${result.orderNo}`);
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not place your order.";
    redirect(`/checkout?error=${encodeURIComponent(message)}`);
  }
}
