export const deliveryCharge = 60;

export const paymentMethodValues = ["COD", "BKASH", "NAGAD", "BANK_TRANSFER"] as const;
export const manualPaymentMethodValues = ["BKASH", "NAGAD", "BANK_TRANSFER"] as const;

export type PaymentMethodValue = (typeof paymentMethodValues)[number];

export const paymentMethodOptions = [
  {
    method: "COD",
    title: "Cash on Delivery",
    shortTitle: "COD",
    description: "Pay in cash after pharmacist verification and doorstep delivery.",
    accountLabel: "No prepayment required",
    accent: "emerald",
  },
  {
    method: "BKASH",
    title: "bKash",
    shortTitle: "bKash",
    description: "Send payment to our merchant number and submit transaction details.",
    accountLabel: process.env.NEXT_PUBLIC_BKASH_NUMBER ?? "01711-223344",
    accent: "pink",
  },
  {
    method: "NAGAD",
    title: "Nagad",
    shortTitle: "Nagad",
    description: "Complete payment via Nagad and upload payment proof for verification.",
    accountLabel: process.env.NEXT_PUBLIC_NAGAD_NUMBER ?? "01811-556677",
    accent: "orange",
  },
  {
    method: "BANK_TRANSFER",
    title: "Bank Transfer",
    shortTitle: "Bank",
    description: "Transfer to our bank account and attach deposit slip or screenshot.",
    accountLabel: [
      process.env.NEXT_PUBLIC_BANK_ACCOUNT_NAME ?? "ShasthoCare BD",
      process.env.NEXT_PUBLIC_BANK_ACCOUNT_NUMBER ?? "1234567890123",
      process.env.NEXT_PUBLIC_BANK_NAME ?? "Dutch-Bangla Bank PLC",
      process.env.NEXT_PUBLIC_BANK_BRANCH ?? "Dhanmondi Branch",
    ].join(" • "),
    accent: "sky",
  },
] as const satisfies ReadonlyArray<{
  method: PaymentMethodValue;
  title: string;
  shortTitle: string;
  description: string;
  accountLabel: string;
  accent: string;
}>;

export function requiresPaymentProof(method?: PaymentMethodValue | string | null) {
  return method !== "COD";
}
