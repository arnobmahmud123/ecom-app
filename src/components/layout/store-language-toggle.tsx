"use client";

import { useTransition } from "react";
import { Languages } from "lucide-react";
import { useRouter } from "next/navigation";

import { setStorefrontLanguageAction } from "@/actions/storefront-language";
import { Button } from "@/components/ui/button";
import { type StorefrontLanguage } from "@/lib/storefront-language";

type StoreLanguageToggleProps = {
  currentLanguage: StorefrontLanguage;
};

export function StoreLanguageToggle({ currentLanguage }: StoreLanguageToggleProps) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();

  function updateLanguage(language: StorefrontLanguage) {
    startTransition(async () => {
      await setStorefrontLanguageAction(language);
      router.refresh();
    });
  }

  return (
    <div className="inline-flex items-center gap-1 rounded-full border border-slate-200 bg-white/90 p-1 shadow-sm dark:border-slate-700 dark:bg-slate-950/80">
      <div className="flex h-8 w-8 items-center justify-center rounded-full bg-emerald-50 text-emerald-700 dark:bg-emerald-950/40 dark:text-emerald-300">
        <Languages className="h-4 w-4" />
      </div>
      <Button
        type="button"
        size="sm"
        variant={currentLanguage === "en" ? "default" : "ghost"}
        className="h-8 rounded-full px-3"
        disabled={isPending}
        onClick={() => updateLanguage("en")}
      >
        EN
      </Button>
      <Button
        type="button"
        size="sm"
        variant={currentLanguage === "bn" ? "default" : "ghost"}
        className="bangla h-8 rounded-full px-3"
        disabled={isPending}
        onClick={() => updateLanguage("bn")}
      >
        বাংলা
      </Button>
    </div>
  );
}
