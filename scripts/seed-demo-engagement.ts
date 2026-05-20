import bcrypt from "bcryptjs";
import { PaymentMethod, Prisma, UserRole } from "@prisma/client";

import { prisma } from "@/lib/prisma";

const CUSTOMER_PASSWORD = "Customer@123";
const demoReviews = [
  {
    rating: 5,
    title: "Reliable product quality",
    comment: "Packaging was intact, expiry was long, and the medicine matched the prescribed strength. Delivery updates were clear throughout.",
  },
  {
    rating: 4,
    title: "Good service and fresh stock",
    comment: "The batch looked fresh and the order arrived on time. Pharmacist follow-up was helpful before dispatch.",
  },
  {
    rating: 5,
    title: "Easy reorder",
    comment: "Reordering was straightforward and the product information on the page matched the medicine I received.",
  },
  {
    rating: 4,
    title: "Professional dispatch",
    comment: "The medicine was packed carefully and the order status updates were accurate. Good overall buying experience.",
  },
  {
    rating: 5,
    title: "Stock and expiry looked right",
    comment: "Batch details were clean, expiry was sufficient, and the medicine arrived exactly as expected from the storefront listing.",
  },
  {
    rating: 4,
    title: "Smooth checkout",
    comment: "Checkout was simple and the product reached me in good condition. Support response was also fast when I had a question.",
  },
];

const orderBlueprints: Array<{
  userIndex: number;
  itemCount: number;
  quantityBase: number;
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED";
  paymentMethod: PaymentMethod;
  paymentStatus: "PENDING" | "PAID";
  daysAgo: number;
  discount: number;
  deliveryCharge: number;
  note: string;
}> = [
  { userIndex: 0, itemCount: 3, quantityBase: 1, status: "DELIVERED", paymentMethod: PaymentMethod.BKASH, paymentStatus: "PAID", daysAgo: 25, discount: 20, deliveryCharge: 60, note: "Evening delivery completed after pharmacist verification." },
  { userIndex: 1, itemCount: 2, quantityBase: 1, status: "DELIVERED", paymentMethod: PaymentMethod.NAGAD, paymentStatus: "PAID", daysAgo: 22, discount: 0, deliveryCharge: 50, note: "Customer requested office delivery during lunch break." },
  { userIndex: 2, itemCount: 3, quantityBase: 1, status: "CONFIRMED", paymentMethod: PaymentMethod.COD, paymentStatus: "PENDING", daysAgo: 18, discount: 15, deliveryCharge: 60, note: "Prescription review completed, waiting for handover." },
  { userIndex: 3, itemCount: 4, quantityBase: 1, status: "PROCESSING", paymentMethod: PaymentMethod.BANK_TRANSFER, paymentStatus: "PAID", daysAgo: 16, discount: 30, deliveryCharge: 70, note: "Bank transfer verified by admin and packed for dispatch." },
  { userIndex: 0, itemCount: 2, quantityBase: 2, status: "DELIVERED", paymentMethod: PaymentMethod.COD, paymentStatus: "PAID", daysAgo: 14, discount: 0, deliveryCharge: 60, note: "Standard delivery completed successfully." },
  { userIndex: 1, itemCount: 3, quantityBase: 1, status: "SHIPPED", paymentMethod: PaymentMethod.BKASH, paymentStatus: "PAID", daysAgo: 11, discount: 25, deliveryCharge: 60, note: "Rider assigned and shipment is in transit." },
  { userIndex: 2, itemCount: 2, quantityBase: 1, status: "DELIVERED", paymentMethod: PaymentMethod.NAGAD, paymentStatus: "PAID", daysAgo: 9, discount: 10, deliveryCharge: 50, note: "Customer confirmed the products were received in good condition." },
  { userIndex: 3, itemCount: 3, quantityBase: 2, status: "PENDING", paymentMethod: PaymentMethod.BANK_TRANSFER, paymentStatus: "PENDING", daysAgo: 7, discount: 0, deliveryCharge: 80, note: "Awaiting manual bank payment proof review." },
  { userIndex: 0, itemCount: 4, quantityBase: 1, status: "DELIVERED", paymentMethod: PaymentMethod.BKASH, paymentStatus: "PAID", daysAgo: 5, discount: 35, deliveryCharge: 60, note: "Repeat order with mixed OTC and prescription items." },
  { userIndex: 1, itemCount: 3, quantityBase: 1, status: "CONFIRMED", paymentMethod: PaymentMethod.COD, paymentStatus: "PENDING", daysAgo: 3, discount: 0, deliveryCharge: 60, note: "Address reconfirmed with customer before dispatch." },
];

function decimal(value: number) {
  return new Prisma.Decimal(value.toFixed(2));
}

function makeDate(daysAgo: number, hour = 10) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, 15, 0, 0);
  return date;
}

async function upsertCustomer(input: {
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
}) {
  const existing = await prisma.user.findFirst({
    where: {
      OR: [{ email: input.email }, { phone: input.phone }],
    },
  });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: {
        name: input.name,
        email: input.email,
        phone: input.phone,
        passwordHash: existing.passwordHash ?? input.passwordHash,
        role: UserRole.CUSTOMER,
        isActive: true,
      },
    });
  }

  return prisma.user.create({
    data: {
      name: input.name,
      email: input.email,
      phone: input.phone,
      passwordHash: input.passwordHash,
      role: UserRole.CUSTOMER,
      isActive: true,
    },
  });
}

async function ensureAddress(userId: string, fullName: string, phone: string, district: string, area: string, label: string) {
  const existing = await prisma.address.findFirst({
    where: { userId },
    orderBy: { createdAt: "asc" },
  });

  if (existing) return existing;

  return prisma.address.create({
    data: {
      userId,
      label,
      fullName,
      phone,
      district,
      area,
      addressLine1: `${area} residential block`,
      addressLine2: "Bangladesh",
      postalCode: "1200",
      isDefault: true,
    },
  });
}

async function main() {
  const passwordHash = await bcrypt.hash(CUSTOMER_PASSWORD, 10);
  const [admin, pharmacist, warehouse] = await Promise.all([
    prisma.user.findFirst({ where: { role: UserRole.ADMIN }, select: { id: true } }),
    prisma.user.findFirst({ where: { role: UserRole.PHARMACIST }, select: { id: true } }),
    prisma.warehouse.findFirst({ select: { id: true } }),
  ]);

  if (!warehouse) {
    throw new Error("Warehouse is required before seeding demo engagement data.");
  }

  const demoCustomer = await upsertCustomer({
    name: "Demo Customer",
    email: "demo.customer@epharma.bd",
    phone: "+8801700001000",
    passwordHash,
  });

  const existingCustomers = await prisma.user.findMany({
    where: { role: UserRole.CUSTOMER },
    orderBy: { createdAt: "asc" },
  });

  const selectedCustomers = [
    demoCustomer,
    ...existingCustomers.filter((item) => item.id !== demoCustomer.id).slice(0, 3),
  ];
  const districts = [
    ["Dhaka", "Dhanmondi", "Home"],
    ["Dhaka", "Uttara", "Office"],
    ["Chattogram", "GEC Circle", "Home"],
    ["Khulna", "Sonadanga", "Home"],
  ] as const;

  const addresses = await Promise.all(
    selectedCustomers.map((customer, index) =>
      ensureAddress(
        customer.id,
        customer.name,
        customer.phone ?? "+8801700000000",
        districts[index % districts.length][0],
        districts[index % districts.length][1],
        districts[index % districts.length][2],
      ),
    ),
  );

  const products = await prisma.product.findMany({
    where: {
      salePrice: { gt: new Prisma.Decimal("0") },
      isActive: true,
    },
    orderBy: { name: "asc" },
    select: {
      id: true,
      name: true,
      salePrice: true,
      mrp: true,
    },
  });

  if (products.length < 8) {
    throw new Error("At least 8 priced products are required for demo order seeding.");
  }

  const createdOrderIds: string[] = [];

  for (const [index, blueprint] of orderBlueprints.entries()) {
    const orderNo = `ORD-DEMO-2026-${String(index + 1).padStart(4, "0")}`;
    const customer = selectedCustomers[blueprint.userIndex % selectedCustomers.length];
    const address = addresses[blueprint.userIndex % addresses.length];
    const placedAt = makeDate(blueprint.daysAgo, 11 + (index % 5));
    const deliveredAt = blueprint.status === "DELIVERED" ? makeDate(Math.max(blueprint.daysAgo - 1, 0), 19) : null;

    let order = await prisma.order.findUnique({
      where: { orderNo },
      select: { id: true },
    });

    if (!order) {
      const lineItems = Array.from({ length: blueprint.itemCount }, (_, itemIndex) => {
        const product = products[(index * 3 + itemIndex) % products.length];
        const quantity = blueprint.quantityBase + (itemIndex % 2);
        const unitPrice = Number(product.salePrice);
        return {
          product,
          quantity,
          lineTotal: unitPrice * quantity,
        };
      });

      const subtotalValue = lineItems.reduce((sum, item) => sum + item.lineTotal, 0);
      const totalValue = subtotalValue - blueprint.discount + blueprint.deliveryCharge;

      order = await prisma.order.create({
        data: {
          orderNo,
          customerId: customer.id,
          status: blueprint.status,
          paymentStatus: blueprint.paymentStatus,
          paymentMethod: blueprint.paymentMethod,
          paymentReference:
            blueprint.paymentMethod === PaymentMethod.COD
              ? null
              : `${blueprint.paymentMethod}-${String(index + 1).padStart(4, "0")}-BD`,
          paymentProofUrl: blueprint.paymentMethod === PaymentMethod.COD ? null : "/images/payment-proof-sample.svg",
          paymentProofNote:
            blueprint.paymentMethod === PaymentMethod.COD
              ? null
              : "Demo manual payment proof uploaded for storefront and admin review coverage.",
          paymentSubmittedAt: blueprint.paymentMethod === PaymentMethod.COD ? null : placedAt,
          paymentVerifiedAt: blueprint.paymentStatus === "PAID" && blueprint.paymentMethod !== PaymentMethod.COD ? placedAt : null,
          subtotal: decimal(subtotalValue),
          discount: decimal(blueprint.discount),
          deliveryCharge: decimal(blueprint.deliveryCharge),
          total: decimal(totalValue),
          currency: "BDT",
          notes: blueprint.note,
          shippingAddressId: address.id,
          billingAddressId: address.id,
          placedAt,
          deliveredAt,
          createdAt: placedAt,
          updatedAt: deliveredAt ?? placedAt,
        },
        select: { id: true },
      });

      for (const item of lineItems) {
        const batch = await prisma.inventoryBatch.findFirst({
          where: {
            productId: item.product.id,
            quantity: { gt: item.quantity },
          },
          orderBy: { expiryDate: "asc" },
        });

        if (!batch) continue;

        await prisma.orderItem.create({
          data: {
            orderId: order.id,
            productId: item.product.id,
            batchId: batch.id,
            quantity: item.quantity,
            unitPrice: decimal(Number(item.product.salePrice)),
            mrp: decimal(Number(item.product.mrp)),
            lineTotal: decimal(item.lineTotal),
            createdAt: placedAt,
          },
        });

        await prisma.inventoryBatch.update({
          where: { id: batch.id },
          data: {
            quantity: {
              decrement: item.quantity,
            },
          },
        });

        await prisma.inventoryMovement.create({
          data: {
            productId: item.product.id,
            warehouseId: warehouse.id,
            batchId: batch.id,
            type: "SALE",
            referenceType: "ORDER",
            referenceId: order.id,
            quantity: -item.quantity,
            beforeQty: batch.quantity,
            afterQty: batch.quantity - item.quantity,
            unitCost: decimal(Number(item.product.salePrice)),
            note: "Demo engagement order FEFO deduction.",
            performedById: pharmacist?.id ?? admin?.id ?? null,
            createdAt: placedAt,
          },
        });
      }
    }

    createdOrderIds.push(order.id);
  }

  const reviewedOrderItems = await prisma.orderItem.findMany({
    where: {
      order: {
        id: { in: createdOrderIds },
        status: { in: ["DELIVERED", "CONFIRMED", "PROCESSING", "SHIPPED"] },
      },
    },
    orderBy: [{ order: { placedAt: "asc" } }, { createdAt: "asc" }],
    select: {
      productId: true,
      order: {
        select: {
          customerId: true,
          placedAt: true,
          status: true,
        },
      },
    },
  });

  const uniquePairs = new Map<string, { productId: string; userId: string; placedAt: Date; status: string }>();
  for (const item of reviewedOrderItems) {
    const key = `${item.order.customerId}:${item.productId}`;
    if (!uniquePairs.has(key)) {
      uniquePairs.set(key, {
        productId: item.productId,
        userId: item.order.customerId,
        placedAt: item.order.placedAt,
        status: item.order.status,
      });
    }
  }

  const reviewPairs = [...uniquePairs.values()].slice(0, Math.max(18, Math.floor(uniquePairs.size * 0.85)));
  const voterIds = selectedCustomers.map((customer) => customer.id);

  for (const [index, pair] of reviewPairs.entries()) {
    const template = demoReviews[index % demoReviews.length];
    const createdAt = new Date(pair.placedAt.getTime() + (index % 5 + 1) * 24 * 60 * 60 * 1000);

    const review = await prisma.productReview.upsert({
      where: {
        productId_userId: {
          productId: pair.productId,
          userId: pair.userId,
        },
      },
      update: {
        rating: template.rating,
        title: template.title,
        comment: template.comment,
        verifiedPurchase: true,
        isPublished: true,
        createdAt,
      },
      create: {
        productId: pair.productId,
        userId: pair.userId,
        rating: template.rating,
        title: template.title,
        comment: template.comment,
        verifiedPurchase: true,
        isPublished: true,
        createdAt,
      },
    });

    const helpfulVoters = voterIds.filter((id) => id !== pair.userId).slice(0, 1 + (index % 3));
    for (const voterId of helpfulVoters) {
      await prisma.productReviewVote.upsert({
        where: {
          reviewId_userId: {
            reviewId: review.id,
            userId: voterId,
          },
        },
        update: {
          isHelpful: true,
        },
        create: {
          reviewId: review.id,
          userId: voterId,
          isHelpful: true,
        },
      });
    }

    await prisma.productReview.update({
      where: { id: review.id },
      data: { helpfulCount: helpfulVoters.length },
    });
  }

  console.log(
    JSON.stringify(
      {
        demoCustomer: {
          email: demoCustomer.email,
          phone: demoCustomer.phone,
          password: CUSTOMER_PASSWORD,
        },
        ordersCreatedOrEnsured: createdOrderIds.length,
        reviewsSeeded: reviewPairs.length,
      },
      null,
      2,
    ),
  );
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
