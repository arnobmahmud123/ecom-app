import Link from "next/link";

import { PageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export const metadata = {
  title: "Admin Products",
};

export default async function AdminProductsPage() {
  const products = await prisma.product.findMany({
    include: {
      category: true,
      generic: true,
      company: true,
      batches: {
        select: {
          quantity: true,
        },
      },
    },
    orderBy: {
      updatedAt: "desc",
    },
    take: 200,
  });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <PageTitle title="Product CRUD" subtitle="Manage medicine profile, SKU, pricing, Rx flags, and source sync fields" />
        <Button asChild>
          <Link href="/admin/imports">Run Import</Link>
        </Button>
      </div>
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Category</TableHead>
                <TableHead>Generic</TableHead>
                <TableHead>Price</TableHead>
                <TableHead>Stock</TableHead>
                <TableHead>Type</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {products.map((product) => {
                const qty = product.batches.reduce((acc, batch) => acc + batch.quantity, 0);
                return (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div>
                        <p className="font-medium">{product.name}</p>
                        <p className="text-xs text-slate-500">{product.company.name}</p>
                      </div>
                    </TableCell>
                    <TableCell>{product.sku}</TableCell>
                    <TableCell>{product.category.name}</TableCell>
                    <TableCell>{product.generic.name}</TableCell>
                    <TableCell>{formatBDT(product.salePrice.toString())}</TableCell>
                    <TableCell>
                      <span className={qty <= product.reorderThreshold ? "text-rose-600" : ""}>{qty}</span>
                    </TableCell>
                    <TableCell>
                      {product.prescriptionRequired ? <Badge variant="warning">Rx</Badge> : <Badge variant="secondary">OTC</Badge>}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
