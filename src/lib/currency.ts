export const BDT_CURRENCY = "BDT";

export function formatBDT(value: number | string, locale = "en-BD") {
  const numeric = typeof value === "number" ? value : Number(value);

  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: BDT_CURRENCY,
    maximumFractionDigits: 2,
  }).format(Number.isNaN(numeric) ? 0 : numeric);
}
