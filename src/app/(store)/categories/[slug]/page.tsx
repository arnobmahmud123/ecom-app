import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { getStorefrontCategoryBySlug } from "@/server/storefront-catalog";
import { getStorefrontLanguage } from "@/server/storefront-language";

type CategoryPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function CategoryPage({ params }: CategoryPageProps) {
  const { slug } = await params;
  const [category, language] = await Promise.all([getStorefrontCategoryBySlug(slug), getStorefrontLanguage()]);

  if (!category) notFound();

  return (
    <div>
      <SectionHeading
        title={category.name}
        subtitle={`${category.productCount} products${category.description ? ` • ${category.description}` : ""}`}
      />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {category.products.map((product) => (
          <ProductCard
            key={`${product.slug}-${product.id ?? "catalog"}`}
            id={product.id}
            slug={product.slug}
            name={product.name}
            strength={product.strength}
            salePrice={product.salePrice}
            mrp={product.mrp}
            stock={product.stock}
            genericName={product.genericName}
            prescriptionRequired={product.prescriptionRequired}
            imageUrl={product.imageUrl}
            referenceOnly={product.referenceOnly}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}
