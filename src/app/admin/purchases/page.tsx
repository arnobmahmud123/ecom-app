import { PageTitle } from "@/components/admin/page-title";
import { Card, CardContent } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBDT } from "@/lib/currency";
import { prisma } from "@/lib/prisma";

export default async function AdminPurchasesPage() {
  const purchases = await prisma.purchaseOrder.findMany({
    include: {
      supplier: true,
      warehouse: true,
      items: true,
    },
    orderBy: {
      purchaseDate: "desc",
    },
    take: 100,
  });

  return (
    <div className="space-y-4">
      <PageTitle title="Purchase Management" subtitle="Track supplier invoices and inbound stock receipts." />
      <Card>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Invoice</TableHead>
                <TableHead>Supplier</TableHead>
                <TableHead>Warehouse</TableHead>
                <TableHead>Status</TableHead>
                <TableHead>Items</TableHead>
                <TableHead>Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {purchases.map((purchase) => (
                <TableRow key={purchase.id}>
                  <TableCell>{purchase.invoiceNo}</TableCell>
                  <TableCell>{purchase.supplier.name}</TableCell>
                  <TableCell>{purchase.warehouse.name}</TableCell>
                  <TableCell>{purchase.status}</TableCell>
                  <TableCell>{purchase.items.length}</TableCell>
                  <TableCell>{formatBDT(purchase.total.toString())}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}
