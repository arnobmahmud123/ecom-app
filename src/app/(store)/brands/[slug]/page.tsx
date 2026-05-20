import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { getBrandBySlug } from "@/server/queries";
import { getStorefrontLanguage } from "@/server/storefront-language";

type BrandPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function BrandPage({ params }: BrandPageProps) {
  const { slug } = await params;
  const [brand, language] = await Promise.all([getBrandBySlug(slug), getStorefrontLanguage()]);

  if (!brand) notFound();

  return (
    <div>
      <SectionHeading title={`Brand: ${brand.name}`} subtitle={brand.description ?? "Brand products"} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {brand.products.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            slug={product.slug}
            name={product.name}
            strength={product.strength}
            salePrice={product.salePrice.toString()}
            mrp={product.mrp.toString()}
            stock={product.batches.reduce((acc, batch) => acc + batch.quantity, 0)}
            genericName={product.generic.name}
            prescriptionRequired={product.prescriptionRequired}
            imageUrl={product.productImages[0]?.url}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}
