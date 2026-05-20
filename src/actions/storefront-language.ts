"use server";

import { cookies } from "next/headers";

import { parseStorefrontLanguage, storefrontLanguageCookieName, type StorefrontLanguage } from "@/lib/storefront-language";

export async function setStorefrontLanguageAction(language: StorefrontLanguage) {
  const cookieStore = await cookies();
  const value = parseStorefrontLanguage(language);

  cookieStore.set(storefrontLanguageCookieName, value, {
    httpOnly: false,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: 60 * 60 * 24 * 180,
  });

  return { ok: true as const, language: value };
}
