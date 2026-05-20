export const storefrontLanguageCookieName = "storefront-language";

export const storefrontLanguageValues = ["en", "bn"] as const;

export type StorefrontLanguage = (typeof storefrontLanguageValues)[number];

export function parseStorefrontLanguage(value?: string | null): StorefrontLanguage {
  return value === "bn" ? "bn" : "en";
}

export function isBanglaStorefrontLanguage(language: StorefrontLanguage) {
  return language === "bn";
}
