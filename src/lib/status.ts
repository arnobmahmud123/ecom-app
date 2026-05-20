import type { OrderStatus, PaymentStatus, PurchaseStatus } from "@prisma/client";

type BadgeVariant = "default" | "secondary" | "warning" | "danger" | "outline";

function humanize(value?: string | null) {
  if (!value) return "Not set";

  return value
    .toLowerCase()
    .split("_")
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function formatOrderStatus(status: OrderStatus | string) {
  return humanize(status);
}

export function formatPaymentStatus(status: PaymentStatus | string) {
  return humanize(status);
}

export function formatPaymentMethod(method?: string | null) {
  if (method === "BKASH") return "bKash";
  if (method === "NAGAD") return "Nagad";
  if (method === "COD") return "Cash on Delivery";
  if (method === "BANK_TRANSFER") return "Bank Transfer";
  return humanize(method);
}

export function formatPurchaseStatus(status: PurchaseStatus | string) {
  return humanize(status);
}

export function getOrderStatusVariant(status: OrderStatus): BadgeVariant {
  switch (status) {
    case "DELIVERED":
      return "default";
    case "PENDING":
    case "CONFIRMED":
      return "warning";
    case "CANCELLED":
      return "danger";
    case "PROCESSING":
    case "SHIPPED":
      return "secondary";
    default:
      return "outline";
  }
}

export function getPaymentStatusVariant(status: PaymentStatus): BadgeVariant {
  switch (status) {
    case "PAID":
      return "default";
    case "PENDING":
      return "warning";
    case "FAILED":
    case "REFUNDED":
      return "danger";
    default:
      return "outline";
  }
}

export function getPurchaseStatusVariant(status: PurchaseStatus): BadgeVariant {
  switch (status) {
    case "RECEIVED":
      return "default";
    case "DRAFT":
      return "warning";
    case "CANCELLED":
      return "danger";
    default:
      return "outline";
  }
}
