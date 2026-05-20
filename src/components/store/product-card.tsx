import Link from "next/link";

import { AddToCartButton } from "@/components/store/add-to-cart-button";
import { AddToWishlistButton } from "@/components/store/add-to-wishlist-button";
import { StorefrontImage } from "@/components/store/storefront-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { formatBDT } from "@/lib/currency";
import { localizeNamedEntity, localizeShortMedicineText } from "@/lib/medicine-bangla";
import type { StorefrontLanguage } from "@/lib/storefront-language";

type ProductCardProps = {
  id?: string | null;
  slug: string;
  name: string;
  strength: string | null;
  salePrice: string | number;
  mrp: string | number;
  prescriptionRequired: boolean;
  brandName?: string;
  genericName?: string;
  stock: number;
  imageUrl?: string | null;
  referenceOnly?: boolean;
  language?: StorefrontLanguage;
};

export function ProductCard({
  id,
  slug,
  name,
  strength,
  salePrice,
  mrp,
  prescriptionRequired,
  genericName,
  stock,
  imageUrl,
  referenceOnly = false,
  language = "en",
}: ProductCardProps) {
  const numericSalePrice = Number(salePrice);
  const numericMrp = Number(mrp);
  const hasPrice = numericSalePrice > 0;
  const canPurchase = Boolean(id) && !referenceOnly && stock > 0 && hasPrice;
  const localizedName = localizeNamedEntity(name, language);
  const localizedGenericName = localizeNamedEntity(genericName, language);
  const localizedStrength = localizeShortMedicineText(strength, language);
  const priceLocale = language === "bn" ? "bn-BD" : "en-BD";
  const rxLabel = language === "bn" ? "Rx" : "Rx";
  const otcLabel = language === "bn" ? "ওটিসি" : "OTC";
  const outLabel = language === "bn" ? "স্টক নেই" : "Out";
  const inLabel = language === "bn" ? "স্টকে" : "In";
  const refLabel = language === "bn" ? "রেফ" : "Ref";
  const detailsLabel = language === "bn" ? "বিস্তারিত" : "Details";
  const addLabel = language === "bn" ? "যোগ করুন" : "Add";
  const unavailableLabel = language === "bn" ? "নেই" : "Unavailable";
  const unavailablePriceLabel = language === "bn" ? "মূল্য নির্ধারিত নয়" : "Price unavailable";

  return (
    <Card className="group overflow-hidden rounded-xl border-slate-200/90 transition duration-300 hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800">
      <Link
        href={`/products/${slug}`}
        className="relative block h-24 overflow-hidden bg-gradient-to-br from-white via-slate-50 to-emerald-50/40 sm:h-28 dark:from-slate-950 dark:via-slate-900 dark:to-slate-900"
      >
        <StorefrontImage
          src={imageUrl}
          fallbackName={name}
          alt={localizedName}
          fill
          unoptimized
          sizes="(max-width: 640px) 45vw, (max-width: 1024px) 25vw, 16vw"
          className="object-contain p-3 transition duration-500 group-hover:scale-[1.03]"
        />
        <div className="absolute left-1.5 top-1.5 flex gap-1">
          {prescriptionRequired ? <Badge variant="warning">{rxLabel}</Badge> : <Badge variant="secondary">{otcLabel}</Badge>}
        </div>
      </Link>
      <CardContent className="space-y-2 p-2.5">
        <div className="space-y-0.5">
          <p className="line-clamp-1 text-xs font-semibold sm:text-sm">{localizedName}</p>
          <p className="line-clamp-1 text-[11px] text-slate-500">{localizedGenericName}</p>
          <p className="text-[11px] text-slate-500">{localizedStrength}</p>
        </div>

        {hasPrice ? (
          <div className="flex items-center gap-1.5 text-xs sm:text-sm">
            <span className="font-semibold text-emerald-700 dark:text-emerald-400">{formatBDT(salePrice, priceLocale)}</span>
            {numericMrp > numericSalePrice ? (
              <span className="text-[11px] text-slate-400 line-through">{formatBDT(mrp, priceLocale)}</span>
            ) : null}
          </div>
        ) : (
          <p className="text-xs font-medium text-slate-600 dark:text-slate-300">{unavailablePriceLabel}</p>
        )}

        <div className="flex items-center gap-1">
          {stock <= 0 ? <Badge variant="danger">{outLabel}</Badge> : <Badge variant="outline">{inLabel}</Badge>}
          {!hasPrice ? <Badge variant="secondary">{refLabel}</Badge> : null}
        </div>

        <div className="flex items-center gap-2">
          {id ? (
            <AddToCartButton productId={id} disabled={!canPurchase} label={canPurchase ? addLabel : unavailableLabel} />
          ) : (
            <Button type="button" size="sm" variant="outline" disabled>
              {refLabel}
            </Button>
          )}
          {id && !referenceOnly ? <AddToWishlistButton productId={id} /> : null}
          <Link href={`/products/${slug}`} className="text-[11px] font-medium text-emerald-700 hover:underline dark:text-emerald-400">
            {detailsLabel}
          </Link>
        </div>
      </CardContent>
    </Card>
  );
}
