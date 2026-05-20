import { cookies } from "next/headers";

import { parseStorefrontLanguage, storefrontLanguageCookieName, type StorefrontLanguage } from "@/lib/storefront-language";

export async function getStorefrontLanguage(): Promise<StorefrontLanguage> {
  const cookieStore = await cookies();
  return parseStorefrontLanguage(cookieStore.get(storefrontLanguageCookieName)?.value);
}
