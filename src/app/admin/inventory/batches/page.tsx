import { format } from "date-fns";

import { PageTitle } from "@/components/admin/page-title";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export default async function AdminBatchPage() {
  const batches = await prisma.inventoryBatch.findMany({
    include: {
      product: true,
      warehouse: true,
    },
    orderBy: [{ expiryDate: "asc" }, { updatedAt: "desc" }],
    take: 200,
  });

  return (
    <div className="space-y-4">
      <PageTitle title="Batch & Expiry Tracking" subtitle="Monitor FEFO sequence, expiry risk, and batch availability." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>Batch No</TableHead>
                <TableHead>Expiry</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead>Quantity</TableHead>
                <TableHead>Sale Price</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {batches.map((batch) => {
                const nearExpiry = batch.expiryDate <= new Date(Date.now() + 1000 * 60 * 60 * 24 * 90);
                return (
                  <TableRow key={batch.id}>
                    <TableCell>{batch.product.name}</TableCell>
                    <TableCell>{batch.batchNo}</TableCell>
                    <TableCell>
                      <div className="flex items-center gap-2">
                        <span>{format(batch.expiryDate, "dd MMM yyyy")}</span>
                        {nearExpiry ? <Badge variant="warning">Near</Badge> : null}
                      </div>
                    </TableCell>
                    <TableCell>{batch.warehouse.name}</TableCell>
                    <TableCell>{batch.quantity}</TableCell>
                    <TableCell>{formatBDT(batch.salePrice.toString())}</TableCell>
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
