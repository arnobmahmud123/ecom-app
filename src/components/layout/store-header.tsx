import Link from "next/link";
import { ShoppingCart, User, HeartPulse, Search } from "lucide-react";

import { auth } from "@/auth";
import { LogoutButton } from "@/components/auth/logout-button";
import { StoreLanguageToggle } from "@/components/layout/store-language-toggle";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { canAccessAdmin } from "@/lib/rbac";
import { getStorefrontLanguage } from "@/server/storefront-language";

export async function StoreHeader() {
  const session = await auth();
  const language = await getStorefrontLanguage();
  const isBangla = language === "bn";

  return (
    <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/85 backdrop-blur-xl dark:border-slate-800 dark:bg-slate-950/85">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-2 text-base font-bold text-emerald-700 dark:text-emerald-400">
          <HeartPulse className="h-5 w-5" />
          <span>
            ShasthoCare BD
            <span className="block bangla text-[10px] font-medium text-emerald-600/80 dark:text-emerald-300/80">
              স্বাস্থ্য সবার আগে
            </span>
          </span>
        </Link>

        <form action="/search" className="relative hidden flex-1 md:block">
          <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            name="q"
            placeholder={
              isBangla
                ? "ব্র্যান্ড, জেনেরিক, কোম্পানি বা ডোজ ফর্ম দিয়ে খুঁজুন..."
                : "Search by brand, generic, company, dosage form..."
            }
            className="h-11 rounded-full border-slate-200 bg-white/80 pl-10 shadow-sm dark:border-slate-700 dark:bg-slate-900/70"
          />
        </form>

        <nav className="ml-auto flex items-center gap-2">
          <StoreLanguageToggle currentLanguage={language} />
          <ThemeToggle />
          <Button variant="ghost" size="sm" asChild>
            <Link href="/cart" className="flex items-center gap-1">
              <ShoppingCart className="h-4 w-4" /> {isBangla ? "কার্ট" : "Cart"}
            </Link>
          </Button>
          {session?.user ? (
            <>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/account/profile" className="flex items-center gap-1">
                  <User className="h-4 w-4" /> {isBangla ? "প্রোফাইল" : "Profile"}
                </Link>
              </Button>
              <Button variant="ghost" size="sm" asChild>
                <Link href="/account" className="flex items-center gap-1">
                  {isBangla ? "অ্যাকাউন্ট" : "Account"}
                </Link>
              </Button>
              {canAccessAdmin(session.user.role) ? (
                <Button variant="ghost" size="sm" asChild>
                  <Link href="/admin">{isBangla ? "অ্যাডমিন" : "Admin"}</Link>
                </Button>
              ) : null}
              <LogoutButton redirectTo="/login" label={isBangla ? "লগআউট" : "Logout"} />
            </>
          ) : (
            <Button variant="ghost" size="sm" asChild>
              <Link href="/login" className="flex items-center gap-1">
                <User className="h-4 w-4" /> {isBangla ? "লগইন" : "Login"}
              </Link>
            </Button>
          )}
        </nav>
      </div>
      <div className="mx-auto flex max-w-7xl gap-5 overflow-x-auto px-4 pb-3 text-sm text-slate-600 sm:px-6 dark:text-slate-300">
        <Link href="/medicines" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "সব ওষুধ" : "All Medicines"}</Link>
        <Link href="/categories/pain-fever" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "ব্যথা ও জ্বর" : "Pain & Fever"}</Link>
        <Link href="/categories/gastrointestinal" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "গ্যাস্ট্রোইনটেস্টাইনাল" : "Gastrointestinal"}</Link>
        <Link href="/categories/diabetes" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "ডায়াবেটিস" : "Diabetes"}</Link>
        <Link href="/categories/antibiotic" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "অ্যান্টিবায়োটিক" : "Antibiotic"}</Link>
        <Link href="/offers" className="whitespace-nowrap hover:text-emerald-700 dark:hover:text-emerald-400">{isBangla ? "অফার" : "Offers"}</Link>
      </div>
    </header>
  );
}
