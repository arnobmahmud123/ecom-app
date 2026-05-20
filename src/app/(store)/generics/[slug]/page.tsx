import { notFound } from "next/navigation";

import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { getGenericBySlug } from "@/server/queries";
import { getStorefrontLanguage } from "@/server/storefront-language";

type GenericPageProps = {
  params: Promise<{ slug: string }>;
};

export default async function GenericPage({ params }: GenericPageProps) {
  const { slug } = await params;
  const [generic, language] = await Promise.all([getGenericBySlug(slug), getStorefrontLanguage()]);

  if (!generic) notFound();

  return (
    <div>
      <SectionHeading title={`Generic: ${generic.name}`} subtitle={generic.description ?? "Generic products"} />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {generic.products.map((product) => (
          <ProductCard
            key={product.id}
            id={product.id}
            slug={product.slug}
            name={product.name}
            strength={product.strength}
            salePrice={product.salePrice.toString()}
            mrp={product.mrp.toString()}
            stock={product.batches.reduce((acc, batch) => acc + batch.quantity, 0)}
            genericName={generic.name}
            prescriptionRequired={product.prescriptionRequired}
            imageUrl={product.productImages[0]?.url}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}
