import type { ComponentType } from "react";
import { AlertTriangle, FileText, Package, ShieldCheck } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { localizeSectionValue } from "@/lib/medicine-bangla";
import type { StorefrontLanguage } from "@/lib/storefront-language";

type ProductSafetyNoticeProps = {
  prescriptionRequired: boolean;
  dosageDisclaimer?: string | null;
  sideEffectsDisclaimer?: string | null;
  language?: StorefrontLanguage;
};

type NoticeCardProps = {
  title: string;
  copy: string;
  icon: ComponentType<{ className?: string }>;
  tone: string;
  wide?: boolean;
};

function NoticeCard({ title, copy, icon: Icon, tone, wide = false }: NoticeCardProps) {
  return (
    <div
      className={`rounded-[1.35rem] border border-white/70 bg-gradient-to-br p-4 shadow-sm dark:border-slate-800/80 ${tone} ${
        wide ? "sm:col-span-2" : ""
      }`}
    >
      <div className="flex items-start gap-3">
        <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/90 text-slate-900 shadow-sm dark:bg-slate-950/80 dark:text-slate-100">
          <Icon className="h-4 w-4" />
        </div>
        <div className="min-w-0 space-y-2">
          <p className="headline-display text-sm font-extrabold text-slate-950 dark:text-white">{title}</p>
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">{copy}</p>
        </div>
      </div>
    </div>
  );
}

export function ProductSafetyNotice({
  prescriptionRequired,
  dosageDisclaimer,
  sideEffectsDisclaimer,
  language = "en",
}: ProductSafetyNoticeProps) {
  const isBangla = language === "bn";

  return (
    <section className="overflow-hidden rounded-[1.7rem] border border-amber-200/80 bg-gradient-to-br from-amber-50 via-orange-50 to-rose-50 shadow-[0_20px_60px_-34px_rgba(245,158,11,0.6)] dark:border-amber-900/70 dark:from-amber-950/35 dark:via-orange-950/20 dark:to-rose-950/20 dark:shadow-none">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-amber-200/80 px-5 py-5 dark:border-amber-900/50">
        <div className="max-w-3xl space-y-3">
          <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-amber-800 dark:text-amber-200">
            {isBangla ? "নিরাপত্তা নোটিশ" : "Safety Notice"}
          </p>
          <h3 className="headline-display flex items-start gap-3 text-xl font-extrabold text-slate-950 dark:text-white sm:text-2xl">
            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-lg shadow-amber-500/25">
              <AlertTriangle className="h-4 w-4" />
            </span>
            <span>{isBangla ? "কেনার বা ব্যবহার করার আগে নির্দেশনা দেখে নিন" : "Review guidance before purchase or use"}</span>
          </h3>
          <p className="text-sm leading-6 text-slate-700 dark:text-slate-200">
            {isBangla
              ? "এই ওষুধের পেইজটি তথ্য বোঝার সুবিধার জন্য সাজানো হয়েছে। তবে ব্যবহার, ডোজ, প্রেসক্রিপশন এবং লেবেল মিলিয়ে চূড়ান্ত সিদ্ধান্ত অবশ্যই চিকিৎসক বা লাইসেন্সধারী ফার্মাসিস্টের পরামর্শ অনুযায়ী নিন।"
              : "This medicine page supports safe catalog review, but final use should always follow licensed pharmacist or physician advice, product labeling, and prescription status."}
          </p>
        </div>

        <Badge variant={prescriptionRequired ? "warning" : "secondary"} className="px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.12em]">
          {prescriptionRequired
            ? isBangla
              ? "প্রেসক্রিপশন যাচাই লাগবে"
              : "Prescription Check Required"
            : isBangla
              ? "ওটিসি নির্দেশনা"
              : "OTC Guidance"}
        </Badge>
      </div>

      <div className="grid gap-3 px-5 py-5 sm:grid-cols-2">
        <NoticeCard
          title={isBangla ? "ডোজ নির্দেশনা" : "Dosage Guidance"}
          copy={
            localizeSectionValue(
              dosageDisclaimer ?? "Dose, timing, and duration should be confirmed against current clinical advice before use.",
              language,
            )
          }
          icon={FileText}
          tone="from-white via-amber-50 to-orange-50 dark:from-slate-950/80 dark:via-amber-950/20 dark:to-slate-950/70"
        />
        <NoticeCard
          title={isBangla ? "পার্শ্বপ্রতিক্রিয়া সম্পর্কে জানুন" : "Side-Effect Awareness"}
          copy={
            localizeSectionValue(
              sideEffectsDisclaimer ??
                "Check current product labeling and consult a pharmacist if symptoms change, worsen, or feel unusual.",
              language,
            )
          }
          icon={ShieldCheck}
          tone="from-white via-rose-50 to-orange-50 dark:from-slate-950/80 dark:via-rose-950/20 dark:to-slate-950/70"
        />
        <NoticeCard
          title={
            prescriptionRequired
              ? isBangla
                ? "প্রেসক্রিপশন যাচাই"
                : "Prescription Verification"
              : isBangla
                ? "দায়িত্বশীল স্ব-যত্ন"
                : "Responsible Self-Care"
          }
          copy={
            localizeSectionValue(
              prescriptionRequired
                ? "A valid prescription must be reviewed before final dispatch. Keep the uploaded prescription aligned with strength and dosage form."
                : "Even for OTC products, confirm the pack, strength, and indication before checkout and follow labeled directions carefully.",
              language,
            )
          }
          icon={Package}
          tone="from-white via-yellow-50 to-amber-50 dark:from-slate-950/80 dark:via-yellow-950/20 dark:to-slate-950/70"
          wide
        />
      </div>

      <div className="flex flex-wrap gap-2 border-t border-amber-200/80 px-5 py-4 dark:border-amber-900/50">
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm dark:bg-slate-950/70 dark:text-slate-200">
          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
          {isBangla ? "লাইসেন্সধারী ফার্মাসিস্ট যাচাই" : "Licensed pharmacist review"}
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm dark:bg-slate-950/70 dark:text-slate-200">
          <Package className="h-3.5 w-3.5 text-amber-600 dark:text-amber-400" />
          {isBangla ? "ব্যাচ যাচাই করে ডিসপ্যাচ" : "Batch-aware dispatch"}
        </div>
        <div className="inline-flex items-center gap-2 rounded-full bg-white/80 px-3 py-1.5 text-xs font-medium text-slate-700 shadow-sm dark:bg-slate-950/70 dark:text-slate-200">
          <FileText className="h-3.5 w-3.5 text-cyan-600 dark:text-cyan-400" />
          {isBangla ? "প্যাক, শক্তি ও লেবেল মিলিয়ে নিন" : "Match pack, strength and label"}
        </div>
      </div>
    </section>
  );
}
