import { notFound } from "next/navigation";
import { format } from "date-fns";
import type { ComponentType } from "react";
import { AlertTriangle, ChevronDown, FileText, MessageSquareMore, Package, Pill, ShieldCheck } from "lucide-react";

import { ProductCard } from "@/components/store/product-card";
import { ProductSafetyNotice } from "@/components/store/product-safety-notice";
import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { ReviewForm } from "@/components/store/review-form";
import { ReviewStars } from "@/components/store/review-stars";
import { ReviewVoteActions } from "@/components/store/review-vote-actions";
import { StorefrontImage } from "@/components/store/storefront-image";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { formatBDT } from "@/lib/currency";
import { isStorefrontSafeMedicineImageUrl } from "@/lib/images/medicine-image";
import {
  compactMedicineMetaValue,
  extractMeaningfulPackInfo,
  localizeNamedEntity,
  localizeSectionValue,
  localizeShortMedicineText,
  localizeStockText,
  toBanglaDigits,
} from "@/lib/medicine-bangla";
import { getStorefrontLanguage } from "@/server/storefront-language";
import { getStorefrontProductBySlug } from "@/server/storefront-catalog";

type ProductDetailsProps = {
  params: Promise<{ slug: string }>;
};

type ProductInformationSection = {
  title: string;
  value?: string | null;
  kicker: string;
  tone: string;
  icon: ComponentType<{ className?: string }>;
};

type MedicineCopyCardData = {
  title: string;
  label: string;
  points: string[];
};

function splitMedicineCopy(value: string) {
  const normalized = value
    .replace(/\r\n/g, "\n")
    .replace(/\s*•\s*/g, "\n• ")
    .replace(/([a-z0-9%])\. (?=[A-Z0-9])/g, "$1.\n\n")
    .trim();

  const parts = normalized
    .split(/\n{2,}|\n+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const structuredParts = parts.flatMap((part) => {
    if (part.length < 260) {
      return [part];
    }

    return part
      .split(/(?<=[.?!])\s+(?=[A-Z0-9"])/)
      .map((segment) => segment.trim())
      .filter(Boolean);
  });

  return structuredParts.length ? structuredParts : [value.trim()];
}

function splitMedicineSentences(value: string) {
  return value
    .replace(/\s+/g, " ")
    .split(/(?<=[.?!।])\s+(?=[A-Z0-9"“অ-হ])/u)
    .map((part) => part.trim())
    .filter(Boolean);
}

function deriveMedicineNoteTitle(value: string, language: "en" | "bn", index: number) {
  const trimmed = value.replace(/^•\s*/, "").trim();
  const lower = trimmed.toLowerCase();

  const keywordTitles = [
    {
      pattern: /(mechanism|acts as|inhibitor|suppresses|works by|pharmacology|action)/i,
      en: "How it works",
      bn: "কীভাবে কাজ করে",
    },
    {
      pattern: /(use|apply|administration|dosage|daily|take|recommended|should be used)/i,
      en: "How to use",
      bn: "কীভাবে ব্যবহার করবেন",
    },
    {
      pattern: /(pregnan|lactation|breast|nursing|fetus|fetal)/i,
      en: "Pregnancy and lactation",
      bn: "গর্ভাবস্থা ও স্তন্যদান",
    },
    {
      pattern: /(warning|precaution|caution|contraindication|avoid|do not|must not|safe|safety)/i,
      en: "Safety note",
      bn: "নিরাপত্তা নির্দেশনা",
    },
    {
      pattern: /(serum|absorp|elimin|urine|half-life|metabol|hours)/i,
      en: "Body processing",
      bn: "শরীরে কীভাবে কাজ করে",
    },
    {
      pattern: /(child|children|pediatric|adult|patient|physician)/i,
      en: "Patient guidance",
      bn: "রোগীর জন্য নির্দেশনা",
    },
  ];

  const matched = keywordTitles.find((item) => item.pattern.test(lower));
  if (matched) {
    return language === "bn" ? matched.bn : matched.en;
  }

  const colonTitle = trimmed.match(/^([^:]{4,48}):/);
  if (colonTitle) {
    return colonTitle[1].trim();
  }

  return language === "bn" ? `মূল তথ্য ${toBanglaDigits(index + 1)}` : `Key point ${index + 1}`;
}

function buildMedicineCopyCards(
  sections: string[],
  language: "en" | "bn",
): { lead: string; cards: MedicineCopyCardData[]; totalPoints: number } {
  const lead = sections[0] ?? "";
  const notes = sections.slice(1);

  const cards = notes.map((paragraph, index) => {
    const points = splitMedicineSentences(paragraph.replace(/^•\s*/, ""));

    return {
      title: deriveMedicineNoteTitle(paragraph, language, index),
      label: language === "bn" ? `নোট ${toBanglaDigits(index + 1)}` : `Note ${index + 1}`,
      points: points.length ? points : [paragraph.replace(/^•\s*/, "").trim()],
    };
  });

  const totalPoints =
    cards.reduce((count, card) => count + card.points.length, 0) + (lead ? 1 : 0);

  return { lead, cards, totalPoints };
}

function MedicineCopy({ value, language }: { value: string; language: "en" | "bn" }) {
  const sections = splitMedicineCopy(value);
  const { lead, cards, totalPoints } = buildMedicineCopyCards(sections, language);

  return (
    <div className="medicine-copy medicine-copy-shell">
      <div className="medicine-copy-top">
        <div className="medicine-copy-lead">
          <div className="medicine-copy-eyebrow">{language === "bn" ? "সহজ সারাংশ" : "Quick Read"}</div>
          <p>{lead}</p>
        </div>

        <aside className="medicine-copy-summary">
          <div className="medicine-copy-summary-badge">
            {language === "bn" ? `${toBanglaDigits(totalPoints)}টি মূল তথ্য` : `${totalPoints} key details`}
          </div>
          <h4 className="medicine-copy-summary-title">
            {language === "bn" ? "সংক্ষেপে যা জানা দরকার" : "What matters most"}
          </h4>
          <p className="medicine-copy-summary-text">
            {language === "bn"
              ? "তথ্যগুলো ছোট ছোট অংশে সাজানো হয়েছে, যাতে মোবাইল ও ডেস্কটপে দ্রুত বুঝে নেওয়া যায়।"
              : "The content is grouped into short, readable blocks so the main clinical points are easier to scan."}
          </p>
        </aside>
      </div>

      {cards.length ? (
        <div className="medicine-copy-grid">
          {cards.map((card, index) => (
            <article key={`${card.title}-${index}`} className="medicine-copy-card">
              <div className="medicine-copy-card-head">
                <span className="medicine-copy-index">
                  {language === "bn" ? toBanglaDigits(index + 1) : index + 1}
                </span>
                <div className="space-y-1">
                  <div className="medicine-copy-card-label">{card.label}</div>
                  <h4 className="medicine-copy-card-title">{card.title}</h4>
                </div>
              </div>

              <div className="medicine-copy-points">
                {card.points.map((point) => (
                  <div key={point} className="medicine-copy-point">
                    <span className="medicine-copy-point-dot" />
                    <p>{point}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
        </div>
      ) : null}
    </div>
  );
}

type ProductSectionHeaderProps = {
  icon: ComponentType<{ className?: string }>;
  kicker: string;
  title: string;
  description?: string;
};

function ProductSectionHeader({ icon: Icon, kicker, title, description }: ProductSectionHeaderProps) {
  return (
    <div className="max-w-3xl space-y-2.5">
      <div className="section-kicker">{kicker}</div>
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-cyan-500 text-white shadow-lg shadow-emerald-500/20">
          <Icon className="h-4 w-4" />
        </div>
        <div className="space-y-2">
          <h2 className="headline-display text-2xl font-extrabold text-slate-950 sm:text-[2.1rem] dark:text-white">{title}</h2>
          {description ? <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">{description}</p> : null}
        </div>
      </div>
    </div>
  );
}

export default async function ProductDetailsPage({ params }: ProductDetailsProps) {
  const { slug } = await params;
  const [product, language] = await Promise.all([getStorefrontProductBySlug(slug), getStorefrontLanguage()]);

  if (!product) {
    notFound();
  }

  const isBangla = language === "bn";
  const galleryImages = [
    ...new Set(product.productImages.map((item) => item.url).filter((url) => isStorefrontSafeMedicineImageUrl(url))),
  ].slice(0, 4);
  const hasOfficialImage = Boolean(product.primaryImage && isStorefrontSafeMedicineImageUrl(product.primaryImage));
  const numericSalePrice = Number(product.salePrice);
  const numericMrp = Number(product.mrp);
  const hasPrice = numericSalePrice > 0;
  const canPurchase = Boolean(product.orderableProductId) && product.stock > 0 && hasPrice && !product.referenceOnly;
  const localizedName = localizeNamedEntity(product.name, language);
  const localizedCategoryName = localizeShortMedicineText(product.category.name, language);
  const localizedBrandName = localizeNamedEntity(product.brand.name, language);
  const localizedGenericName = localizeNamedEntity(product.generic.name, language);
  const localizedCompanyName = localizeNamedEntity(product.company.name, language);
  const localizedStrength = localizeShortMedicineText(product.strength, language);
  const localizedDosageForm = localizeShortMedicineText(product.dosageForm, language);
  const meaningfulPackInfo = extractMeaningfulPackInfo(product.packSize);
  const localizedPackSize = localizeShortMedicineText(compactMedicineMetaValue(meaningfulPackInfo), language);
  const priceLocale = isBangla ? "bn-BD" : "en-BD";
  const rawDetailSections: ProductInformationSection[] = [
    {
      title: isBangla ? "বিবরণ" : "Description",
      value: localizeSectionValue(product.description, language),
      kicker: isBangla ? "সারসংক্ষেপ" : "Overview",
      icon: FileText,
      tone:
        "from-emerald-50 via-white to-cyan-50 dark:from-emerald-950/30 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "প্যাক ও উপস্থাপন" : "Pack Information",
      value: localizeSectionValue(meaningfulPackInfo, language),
      kicker: isBangla ? "প্যাক" : "Packaging",
      icon: Package,
      tone:
        "from-sky-50 via-white to-cyan-50 dark:from-sky-950/25 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "ব্যবহার ক্ষেত্র" : "Indications",
      value: localizeSectionValue(product.indications, language),
      kicker: isBangla ? "ব্যবহার" : "Usage",
      icon: Pill,
      tone:
        "from-cyan-50 via-white to-sky-50 dark:from-cyan-950/30 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "কীভাবে কাজ করে" : "Pharmacology",
      value: localizeSectionValue(product.pharmacology, language),
      kicker: isBangla ? "কার্যপ্রণালী" : "Mechanism",
      icon: Package,
      tone:
        "from-teal-50 via-white to-emerald-50 dark:from-teal-950/30 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "ডোজ ও ব্যবহারবিধি" : "Dosage & Administration",
      value: localizeSectionValue(product.dosageAdministration, language),
      kicker: isBangla ? "নির্দেশনা" : "Guidance",
      icon: Pill,
      tone:
        "from-amber-50 via-white to-orange-50 dark:from-amber-950/25 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "যাদের জন্য প্রযোজ্য নয়" : "Contraindications",
      value: localizeSectionValue(product.contraindications, language),
      kicker: isBangla ? "সীমাবদ্ধতা" : "Restrictions",
      icon: AlertTriangle,
      tone:
        "from-rose-50 via-white to-red-50 dark:from-rose-950/25 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "ওষুধের প্রতিক্রিয়া" : "Interactions",
      value: localizeSectionValue(product.interactions, language),
      kicker: isBangla ? "একসাথে ব্যবহার" : "Interactions",
      icon: FileText,
      tone:
        "from-fuchsia-50 via-white to-pink-50 dark:from-fuchsia-950/20 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "গর্ভাবস্থা ও স্তন্যদান" : "Pregnancy & Lactation",
      value: localizeSectionValue(product.pregnancyLactation, language),
      kicker: isBangla ? "বিশেষ ব্যবহার" : "Special Use",
      icon: ShieldCheck,
      tone:
        "from-violet-50 via-white to-indigo-50 dark:from-violet-950/25 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "সতর্কতা ও সাবধানতা" : "Precautions & Warnings",
      value: localizeSectionValue(product.precautionsWarnings, language),
      kicker: isBangla ? "সতর্কতা" : "Warnings",
      icon: AlertTriangle,
      tone:
        "from-orange-50 via-white to-amber-50 dark:from-orange-950/25 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "থেরাপিউটিক শ্রেণি" : "Therapeutic Class",
      value: localizeSectionValue(product.therapeuticClass, language),
      kicker: isBangla ? "শ্রেণিবিন্যাস" : "Classification",
      icon: Package,
      tone:
        "from-slate-100 via-white to-slate-50 dark:from-slate-900 dark:via-slate-950 dark:to-slate-950",
    },
    {
      title: isBangla ? "সংরক্ষণ নির্দেশনা" : "Storage Conditions",
      value: localizeSectionValue(product.storageConditions, language),
      kicker: isBangla ? "সংরক্ষণ" : "Storage",
      icon: Package,
      tone:
        "from-lime-50 via-white to-emerald-50 dark:from-lime-950/20 dark:via-slate-950 dark:to-slate-950",
    },
  ];
  const detailSections = rawDetailSections.filter(
    (section): section is ProductInformationSection & { value: string } =>
      typeof section.value === "string" && section.value.trim().length > 0,
  );

  return (
    <div className="space-y-6">
      <div className="space-y-5">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.92fr)_minmax(0,1.08fr)]">
        <Card className="overflow-hidden border-slate-200/80 bg-gradient-to-br from-white via-slate-50 to-emerald-50/60 shadow-lg shadow-emerald-100/40 dark:border-slate-800 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900 dark:shadow-none">
          <CardContent className="space-y-4 p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="section-kicker">{isBangla ? "প্যাকের ছবি" : "Pack View"}</div>
              <Badge variant={hasOfficialImage ? "outline" : "secondary"}>
                {hasOfficialImage ? (isBangla ? "অনুমোদিত ছবি" : "Official Image") : isBangla ? "প্লেসহোল্ডার" : "Placeholder"}
              </Badge>
            </div>
            <div className="relative min-h-[320px] overflow-hidden rounded-[1.75rem] border border-white/80 bg-white shadow-[inset_0_1px_0_rgba(255,255,255,0.7)] sm:min-h-[380px] dark:border-slate-800 dark:bg-slate-950">
              <StorefrontImage
                src={product.primaryImage}
                fallbackName={product.name}
                alt={localizedName}
                fill
                unoptimized
                className="object-contain p-6 sm:p-8"
                sizes="(max-width: 1024px) 100vw, 42vw"
                priority
              />
            </div>
            <p className="text-xs leading-5 text-slate-600 dark:text-slate-300">
              {isBangla
                ? "দ্রুত চেনার সুবিধার জন্য প্যাকের ছবি দেখানো হয়েছে। তবে সরবরাহের আগে শক্তি, ডোজ ফর্ম, প্রেসক্রিপশন স্ট্যাটাস এবং বর্তমান ব্যাচ মিলিয়ে নেওয়া জরুরি।"
                : "Pack visuals are shown for quick recognition. Final dispensing should always be matched against strength, dosage form, prescription status, and current stock batch."}
            </p>

            {galleryImages.length > 1 ? (
              <div className="grid grid-cols-4 gap-3">
                {galleryImages.map((imageUrl, index) => (
                  <div
                    key={imageUrl}
                    className="relative aspect-square overflow-hidden rounded-2xl border border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-950"
                  >
                    <StorefrontImage
                      src={imageUrl}
                      fallbackName={product.name}
                      alt={isBangla ? `${localizedName} প্রিভিউ ${toBanglaDigits(index + 1)}` : `${product.name} preview ${index + 1}`}
                      fill
                      unoptimized
                      className="object-contain p-3"
                      sizes="(max-width: 1024px) 20vw, 10vw"
                    />
                  </div>
                ))}
              </div>
            ) : null}
          </CardContent>
        </Card>

        <Card className="overflow-hidden border-slate-200/80 bg-white/95 shadow-lg shadow-slate-200/50 dark:border-slate-800 dark:bg-slate-900/95 dark:shadow-none">
          <CardContent className="space-y-6 p-6 sm:p-7">
            <div className="flex flex-wrap items-center gap-2">
              <Badge>{localizedCategoryName}</Badge>
              {product.prescriptionRequired ? (
                <Badge variant="warning">{isBangla ? "প্রেসক্রিপশন লাগবে" : "Prescription Required"}</Badge>
              ) : (
                <Badge variant="secondary">{isBangla ? "ওটিসি পণ্য" : "OTC Product"}</Badge>
              )}
              {product.stock <= 0 ? (
                <Badge variant="danger">{isBangla ? "স্টক শেষ" : "Out of stock"}</Badge>
              ) : (
                <Badge variant="outline">{isBangla ? "স্টকে আছে" : "In stock"}</Badge>
              )}
            </div>

            <div className="space-y-4">
              <div className="section-kicker">{isBangla ? "যাচাইকৃত ওষুধ তথ্য" : "Verified Medicine Profile"}</div>
              <div className="flex items-start gap-3">
                <div className="mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-teal-500 text-white shadow-lg shadow-emerald-500/20">
                  <Pill className="h-4 w-4" />
                </div>
                <div>
                  <h1 className="headline-display text-3xl font-extrabold leading-tight text-slate-950 sm:text-4xl dark:text-white">
                    {localizedName}
                  </h1>
                  <p className="mt-2 text-sm font-medium leading-6 text-slate-600 dark:text-slate-300">
                    {[localizedStrength, localizedDosageForm, localizedPackSize].filter(Boolean).join(" • ") ||
                      (isBangla ? "ওষুধের প্রোফাইল" : "Medicine profile")}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid gap-3 text-sm sm:grid-cols-2">
              {[
                { label: isBangla ? "জেনেরিক" : "Generic", value: localizedGenericName },
                { label: isBangla ? "ব্র্যান্ড" : "Brand", value: localizedBrandName },
                { label: isBangla ? "কোম্পানি" : "Company", value: localizedCompanyName },
                { label: "SKU", value: product.sku },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-2xl border border-slate-200 bg-slate-50/90 px-4 py-3 dark:border-slate-800 dark:bg-slate-950/70"
                >
                  <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                    {item.label}
                  </p>
                  <p className="mt-1.5 text-sm font-semibold leading-6 text-slate-950 dark:text-white">{item.value}</p>
                </div>
              ))}
            </div>

            {hasPrice ? (
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 px-4 py-4 dark:border-emerald-900 dark:bg-emerald-950/30">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-emerald-700 dark:text-emerald-300">
                  {isBangla ? "বিক্রয় মূল্য" : "Selling Price"}
                </p>
                <div className="mt-2 flex items-center gap-3 text-lg font-semibold">
                  <span className="headline-display text-3xl font-extrabold text-emerald-700 dark:text-emerald-400">
                    {formatBDT(product.salePrice, priceLocale)}
                  </span>
                  {numericMrp > numericSalePrice ? (
                    <span className="text-sm font-medium text-slate-400 line-through">{formatBDT(product.mrp, priceLocale)}</span>
                  ) : null}
                </div>
              </div>
            ) : (
              <div className="flex items-center gap-2 rounded-2xl border border-slate-200 bg-slate-50 px-4 py-4 dark:border-slate-800 dark:bg-slate-950">
                <Badge variant="secondary">{isBangla ? "রেফারেন্স পণ্য" : "Reference Product"}</Badge>
                <p className="text-sm font-medium text-slate-700 dark:text-slate-200">{isBangla ? "মূল্য নির্ধারিত নয়" : "Price unavailable"}</p>
              </div>
            )}

            <div className="flex items-center gap-3">
              {product.orderableProductId ? (
                <AddToCartButton
                  productId={product.orderableProductId}
                  disabled={!canPurchase}
                  label={canPurchase ? (isBangla ? "কার্টে নিন" : "Add") : isBangla ? "অনুপলব্ধ" : "Unavailable"}
                />
              ) : null}
              <p className="text-xs leading-5 text-slate-500 dark:text-slate-300">
                {product.referenceOnly
                  ? isBangla
                    ? "এটি প্রকাশিত ক্যাটালগ রেকর্ড। সার্চ ও তথ্য দেখার জন্য দৃশ্যমান, তবে এখনো বিক্রয়যোগ্য স্টোরফ্রন্ট SKU-এর সাথে লিংক করা হয়নি।"
                    : "Published catalog record. This item is visible for search and product review, but it is not linked to a sellable storefront SKU yet."
                  : product.stock > 0
                    ? localizeStockText(product.stock, language)
                    : isBangla
                      ? "বর্তমানে সরবরাহের জন্য উপলভ্য নয়"
                      : "Currently not available for fulfillment"}
              </p>
            </div>
          </CardContent>
        </Card>
        </div>

        <ProductSafetyNotice
          prescriptionRequired={product.prescriptionRequired}
          dosageDisclaimer={product.dosageDisclaimer}
          sideEffectsDisclaimer={product.sideEffectsDisclaimer}
          language={language}
        />
      </div>

      <section className="space-y-4">
        <ProductSectionHeader
          icon={FileText}
          kicker={isBangla ? "ক্লিনিক্যাল সারাংশ" : "Clinical Overview"}
          title={isBangla ? "ওষুধের বিস্তারিত, ব্যবহার ও নিরাপত্তা তথ্য" : "Medicine details, usage and safety information"}
          description={
            isBangla
              ? "ডেস্কটপ ও মোবাইল দুই জায়গাতেই দ্রুত পড়ার সুবিধার জন্য প্রয়োজনীয় তথ্য নিচে ভাগ করে দেখানো হয়েছে।"
              : "Key prescribing and counseling information is grouped below for faster reading on both desktop and mobile."
          }
        />

        {detailSections.length ? (
          <div className="space-y-3">
            {detailSections.map((section) => {
              const SectionIcon = section.icon;

              return (
                <details
                  key={section.title}
                  className="group overflow-hidden rounded-[1.45rem] border border-slate-200/80 bg-white/95 shadow-sm transition dark:border-slate-800 dark:bg-slate-900/95"
                >
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-5 py-4 [&::-webkit-details-marker]:hidden">
                    <div className="flex min-w-0 items-start gap-3">
                      <div
                        className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br text-slate-900 shadow-sm dark:text-white ${section.tone}`}
                      >
                        <SectionIcon className="h-4 w-4" />
                      </div>
                      <div className="min-w-0 space-y-1">
                        <div className="text-[11px] font-semibold uppercase tracking-[0.16em] text-slate-500 dark:text-slate-400">
                          {section.kicker}
                        </div>
                        <h3 className="headline-display text-lg font-extrabold text-slate-950 dark:text-white">
                          {section.title}
                        </h3>
                      </div>
                    </div>
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-slate-200 bg-slate-50 text-slate-600 transition duration-300 group-open:rotate-180 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300">
                      <ChevronDown className="h-4 w-4" />
                    </div>
                  </summary>
                  <div className="border-t border-slate-200/80 bg-gradient-to-br from-slate-50/80 via-white to-white px-5 py-5 dark:border-slate-800 dark:from-slate-950 dark:via-slate-950 dark:to-slate-900">
                    <MedicineCopy value={section.value} language={language} />
                  </div>
                </details>
              );
            })}
          </div>
        ) : (
          <Card>
            <CardContent className="p-6 text-sm leading-6 text-slate-600 dark:text-slate-300">
              {isBangla ? "এই পণ্যের বিস্তারিত ক্লিনিক্যাল তথ্য এখনো যোগ করা হয়নি।" : "Extended clinical content has not been added for this product yet."}
            </CardContent>
          </Card>
        )}
      </section>

      <section className="space-y-4">
        <ProductSectionHeader
          icon={MessageSquareMore}
          kicker={isBangla ? "ক্রেতার মতামত" : "Customer Feedback"}
          title={isBangla ? "কাস্টমার রিভিউ" : "Customer Reviews"}
        />
        {product.orderableProductId ? (
          <>
            <div className="grid gap-4 lg:grid-cols-[1fr_1.2fr]">
              <Card className="overflow-hidden">
                <CardContent className="space-y-5 p-5">
                  <div className="flex items-start justify-between">
                    <div>
                      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{isBangla ? "গড় রেটিং" : "Average rating"}</p>
                      <div className="mt-1 flex items-end gap-2">
                        <p className="text-3xl font-bold text-slate-900 dark:text-slate-100">
                          {product.reviewStats.averageRating.toFixed(1)}
                        </p>
                        <p className="text-sm text-slate-500">/ 5</p>
                      </div>
                      <ReviewStars value={Math.round(product.reviewStats.averageRating)} className="mt-1" />
                    </div>
                    <Badge variant="outline">
                      {isBangla ? `${toBanglaDigits(product.reviewStats.totalReviews)} রিভিউ` : `${product.reviewStats.totalReviews} reviews`}
                    </Badge>
                  </div>

                  <div className="space-y-2">
                    {product.reviewStats.ratingBreakdown.map((item) => {
                      const percent = product.reviewStats.totalReviews
                        ? Math.round((item.count / product.reviewStats.totalReviews) * 100)
                        : 0;
                      return (
                        <div key={item.rating} className="grid grid-cols-[36px_1fr_32px] items-center gap-2 text-sm">
                          <span className="text-slate-600 dark:text-slate-300">{isBangla ? `${toBanglaDigits(item.rating)}★` : `${item.rating}★`}</span>
                          <div className="h-2 overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                            <div
                              className="h-full rounded-full bg-emerald-500"
                              style={{ width: `${percent}%` }}
                            />
                          </div>
                          <span className="text-right text-xs text-slate-500">{isBangla ? toBanglaDigits(item.count) : item.count}</span>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <ReviewForm productId={product.orderableProductId} />
            </div>

            {product.reviews.length ? (
              <div className="space-y-3">
                {product.reviews.map((review) => (
                  <Card key={review.id} className="border-slate-200/90 dark:border-slate-800">
                    <CardContent className="space-y-3 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <p className="text-sm font-semibold text-slate-900 dark:text-slate-100">{review.userName}</p>
                            {review.verifiedPurchase ? (
                              <Badge variant="secondary">{isBangla ? "যাচাইকৃত ক্রয়" : "Verified Purchase"}</Badge>
                            ) : null}
                          </div>
                          <ReviewStars value={review.rating} />
                        </div>
                        <p className="text-xs text-slate-500">{format(review.createdAt, "dd MMM yyyy")}</p>
                      </div>

                      {review.title ? (
                        <p className="text-sm font-medium text-slate-800 dark:text-slate-100">{review.title}</p>
                      ) : null}
                      <p className="text-sm leading-6 text-slate-600 dark:text-slate-300">
                        {isBangla ? localizeSectionValue(review.comment, language) : review.comment}
                      </p>

                      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                        <p className="text-xs text-slate-500">
                          {isBangla
                            ? `${toBanglaDigits(review.helpfulCount)} জন উপকারী বলেছেন`
                            : `${review.helpfulCount} found this helpful`}
                        </p>
                        <ReviewVoteActions reviewId={review.id} />
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card>
                <CardContent className="flex items-center gap-3 p-5 text-sm text-slate-600 dark:text-slate-300">
                  <MessageSquareMore className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                  <p>{isBangla ? "এখনো কোনো রিভিউ নেই। এই পণ্যের প্রথম রিভিউটি আপনিই দিন।" : "No reviews yet. Be the first customer to review this product."}</p>
                </CardContent>
              </Card>
            )}
          </>
        ) : (
          <div className="space-y-3">
            <Card>
              <CardContent className="flex items-center gap-3 p-5 text-sm text-slate-600 dark:text-slate-300">
                <MessageSquareMore className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                <p>
                  {isBangla
                    ? "প্রকাশিত ক্যাটালগ রেকর্ডটি বিক্রয়যোগ্য স্টোরফ্রন্ট SKU-এর সাথে যুক্ত হলে রিভিউ চালু হবে।"
                    : "Reviews are enabled after a published catalog record is linked to a storefront product SKU."}
                </p>
              </CardContent>
            </Card>
          </div>
        )}
      </section>

      <section className="space-y-4">
        <ProductSectionHeader
          icon={Package}
          kicker={isBangla ? "সম্পর্কিত" : "Recommended"}
          title={isBangla ? "সম্পর্কিত পণ্য" : "Related Products"}
        />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
          {product.relatedProducts.map((item) => (
            <ProductCard
              key={`${item.slug}-${item.id ?? "catalog"}`}
              id={item.id}
              slug={item.slug}
              name={item.name}
              strength={item.strength}
              salePrice={item.salePrice}
              mrp={item.mrp}
              stock={item.stock}
              genericName={item.genericName}
              prescriptionRequired={item.prescriptionRequired}
              imageUrl={item.imageUrl}
              referenceOnly={item.referenceOnly}
              language={language}
            />
          ))}
        </div>
      </section>
    </div>
  );
}
