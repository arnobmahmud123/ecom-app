import { format } from "date-fns";

import { PageTitle } from "@/components/admin/page-title";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prisma } from "@/lib/prisma";

export default async function AdminLedgerPage() {
  const movements = await prisma.inventoryMovement.findMany({
    include: {
      product: true,
      warehouse: true,
      batch: true,
    },
    orderBy: {
      createdAt: "desc",
    },
    take: 300,
  });

  return (
    <div className="space-y-4">
      <PageTitle title="Stock In/Out Ledger" subtitle="Audit-able movement timeline by type, reference, and quantity delta." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Date</TableHead>
                <TableHead>Product</TableHead>
                <TableHead>Type</TableHead>
                <TableHead>Reference</TableHead>
                <TableHead>Batch</TableHead>
                <TableHead>Qty</TableHead>
                <TableHead>Balance</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {movements.map((movement) => (
                <TableRow key={movement.id}>
                  <TableCell>{format(movement.createdAt, "dd MMM yyyy HH:mm")}</TableCell>
                  <TableCell>{movement.product.name}</TableCell>
                  <TableCell>{movement.type}</TableCell>
                  <TableCell>{movement.referenceType}</TableCell>
                  <TableCell>{movement.batch?.batchNo ?? "-"}</TableCell>
                  <TableCell className={movement.quantity < 0 ? "text-rose-600" : "text-emerald-600"}>
                    {movement.quantity}
                  </TableCell>
                  <TableCell>
                    {movement.beforeQty ?? "-"} → {movement.afterQty ?? "-"}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
