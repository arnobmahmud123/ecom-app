import Link from "next/link";

import { HeroBanner } from "@/components/store/hero-banner";
import { ProductCard } from "@/components/store/product-card";
import { SectionHeading } from "@/components/store/section-heading";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { getStorefrontLanguage } from "@/server/storefront-language";
import { getHomeData } from "@/server/queries";

export default async function HomePage() {
  const [data, language] = await Promise.all([getHomeData(), getStorefrontLanguage()]);

  return (
    <div className="space-y-10 pb-8">
      <HeroBanner />

      <section className="animate-fade-up grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="surface-glass border-emerald-200/70 dark:border-emerald-900/60">
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Medicines Listed</p>
            <p className="mt-1 text-2xl font-semibold">{data.totalMedicineCount.toLocaleString()}</p>
          </CardContent>
        </Card>
        <Card className="surface-glass border-cyan-200/70 dark:border-cyan-900/60">
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Active Categories</p>
            <p className="mt-1 text-2xl font-semibold">{data.categories.length}</p>
          </CardContent>
        </Card>
        <Card className="surface-glass border-amber-200/70 dark:border-amber-900/60">
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Popular Brands</p>
            <p className="mt-1 text-2xl font-semibold">{data.brands.length}+</p>
          </CardContent>
        </Card>
        <Card className="surface-glass border-violet-200/70 dark:border-violet-900/60">
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Pharmacist Review</p>
            <p className="mt-1 text-2xl font-semibold">24/7</p>
          </CardContent>
        </Card>
      </section>

      <section>
        <SectionHeading title="Categories" subtitle="Browse medicines and wellness groups with Bangladesh-focused terminology" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {data.categories.map((category, index) => (
            <Link
              key={category.id}
              href={`/categories/${category.slug}`}
              className="group rounded-xl border border-slate-200 bg-white p-4 transition hover:-translate-y-0.5 hover:border-emerald-200 hover:shadow-sm dark:border-slate-800 dark:bg-slate-900"
            >
              <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">Category {String(index + 1).padStart(2, "0")}</p>
              <p className="mt-1 font-medium group-hover:text-emerald-700 dark:group-hover:text-emerald-400">{category.name}</p>
              <p className="mt-1 text-xs text-slate-500">{category.productCount.toLocaleString()} products</p>
            </Link>
          ))}
        </div>
      </section>

      <section>
        <SectionHeading title="Featured Medicines" subtitle="Popular pharmacy products with current stock visibility" />
        {data.featuredProducts.length ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
            {data.featuredProducts.map((product) => (
              <ProductCard
                key={product.id}
                id={product.id}
                slug={product.slug}
                name={product.name}
                strength={product.strength}
                salePrice={product.salePrice.toString()}
                mrp={product.mrp.toString()}
                stock={product.stock}
                genericName={product.generic.name}
                prescriptionRequired={product.prescriptionRequired}
                imageUrl={product.primaryImage}
                language={language}
              />
            ))}
          </div>
        ) : (
          <EmptyState title="No featured medicines yet" description="Seed data will populate this section after database setup." />
        )}
      </section>

      <section>
        <SectionHeading title="Offers & Health Essentials" subtitle="Campaigns and wellness support products" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="border-emerald-200 bg-emerald-50/70 dark:border-emerald-900 dark:bg-emerald-950/20">
            <CardContent className="space-y-3 p-5">
              <Badge>Offer</Badge>
              <p className="font-semibold">Save 10% on monthly refill packs</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">Use coupon <strong>BDHEALTH10</strong> at checkout.</p>
              <Link href="/offers" className="text-sm font-medium text-emerald-700 dark:text-emerald-400">
                View details
              </Link>
            </CardContent>
          </Card>
          <Card className="border-cyan-200 bg-cyan-50/70 dark:border-cyan-900 dark:bg-cyan-950/20">
            <CardContent className="space-y-3 p-5">
              <Badge variant="secondary">Wellness</Badge>
              <p className="font-semibold">Vitamin and immunity essentials</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">Explore curated supplements from top Bangladesh manufacturers.</p>
              <Link href="/categories/vitamins-supplements" className="text-sm font-medium text-cyan-700 dark:text-cyan-400">
                Browse supplements
              </Link>
            </CardContent>
          </Card>
          <Card className="border-amber-200 bg-amber-50/70 dark:border-amber-900 dark:bg-amber-950/20">
            <CardContent className="space-y-3 p-5">
              <Badge variant="warning">Prescription</Badge>
              <p className="font-semibold">Upload prescription for Rx products</p>
              <p className="text-sm text-slate-600 dark:text-slate-300">Our pharmacist verifies before dispatching prescription medicine.</p>
              <Link href="/account/orders" className="text-sm font-medium text-amber-700 dark:text-amber-400">
                Go to account
              </Link>
            </CardContent>
          </Card>
        </div>
      </section>

      <section>
        <SectionHeading title="Popular Brands" subtitle="Trusted pharma companies and brand lines" />
        <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {data.brands.map((brand) => (
            <Link
              key={brand.id}
              href={`/brands/${brand.slug}`}
              className="rounded-lg border border-slate-200 bg-white px-3 py-3 text-sm font-medium hover:border-emerald-200 hover:text-emerald-700 dark:border-slate-800 dark:bg-slate-900 dark:hover:border-emerald-700 dark:hover:text-emerald-300"
            >
              {brand.name}
              <span className="ml-2 text-xs text-slate-400">({brand._count.products})</span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
