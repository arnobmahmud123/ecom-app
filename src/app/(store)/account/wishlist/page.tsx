import Link from "next/link";

import { auth } from "@/auth";
import { ProductCard } from "@/components/store/product-card";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { prisma } from "@/lib/prisma";
import { getStorefrontLanguage } from "@/server/storefront-language";

export default async function AccountWishlistPage() {
  const session = await auth();

  if (!session?.user?.id) {
    return <EmptyState title="Login required" description="Please login to see wishlist products." />;
  }

  const [wishlist, language] = await Promise.all([
    prisma.wishlistItem.findMany({
    where: {
      userId: session.user.id,
    },
    include: {
      product: {
        include: {
          generic: true,
          batches: {
            select: {
              quantity: true,
            },
          },
          productImages: {
            orderBy: [{ isPrimary: "desc" }, { createdAt: "desc" }],
            take: 1,
          },
        },
      },
    },
    orderBy: {
      createdAt: "desc",
    },
    }),
    getStorefrontLanguage(),
  ]);

  if (!wishlist.length) {
    return <EmptyState title="Wishlist is empty" description="Save medicine items for future purchase." />;
  }

  const prescriptionCount = wishlist.filter((item) => item.product.prescriptionRequired).length;

  return (
    <div className="space-y-6">
      <div className="grid gap-4 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Wishlist items</CardDescription>
            <CardTitle className="text-3xl">{wishlist.length}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Prescription items</CardDescription>
            <CardTitle className="text-3xl">{prescriptionCount}</CardTitle>
          </CardHeader>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardDescription>Quick action</CardDescription>
            <CardTitle className="text-xl">Browse more essentials</CardTitle>
          </CardHeader>
          <CardContent>
            <Button asChild variant="outline" className="w-full">
              <Link href="/search">Find more products</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-5">
        {wishlist.map((item) => (
          <ProductCard
            key={item.id}
            id={item.product.id}
            slug={item.product.slug}
            name={item.product.name}
            strength={item.product.strength}
            salePrice={item.product.salePrice.toString()}
            mrp={item.product.mrp.toString()}
            stock={item.product.batches.reduce((acc, batch) => acc + batch.quantity, 0)}
            genericName={item.product.generic.name}
            prescriptionRequired={item.product.prescriptionRequired}
            imageUrl={item.product.productImages[0]?.url}
            language={language}
          />
        ))}
      </div>
    </div>
  );
}
