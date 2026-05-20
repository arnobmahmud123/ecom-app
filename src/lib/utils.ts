import { type ClassValue, clsx } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function toSlug(value: string) {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
}

export function safePhone(value: string) {
  return value.replace(/[^+\d]/g, "");
}

export function truncateText(value: string, limit = 120) {
  if (value.length <= limit) return value;
  return `${value.slice(0, limit - 1)}…`;
}
