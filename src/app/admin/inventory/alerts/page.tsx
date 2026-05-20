import { format } from "date-fns";

import { PageTitle } from "@/components/admin/page-title";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { getInventoryAlerts } from "@/server/queries";

export default async function AdminInventoryAlertsPage() {
  const data = await getInventoryAlerts();

  return (
    <div className="space-y-4">
      <PageTitle title="Reorder & Expiry Alerts" subtitle="Low stock, near-expiry, and expired medicine alerts." />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Low Stock</CardTitle>
        </CardHeader>
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Product</TableHead>
                <TableHead>SKU</TableHead>
                <TableHead>Available</TableHead>
                <TableHead>Reorder Threshold</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.lowStock.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.name}</TableCell>
                  <TableCell>{item.sku}</TableCell>
                  <TableCell className="text-rose-600">{item.quantity}</TableCell>
                  <TableCell>{item.reorderThreshold}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <div className="grid gap-4 xl:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="text-base">Near Expiry (90 days)</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.nearExpiry.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell>{batch.product.name}</TableCell>
                    <TableCell>{batch.batchNo}</TableCell>
                    <TableCell>{format(batch.expiryDate, "dd MMM yyyy")}</TableCell>
                    <TableCell>{batch.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-base">Expired</CardTitle>
          </CardHeader>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Product</TableHead>
                  <TableHead>Batch</TableHead>
                  <TableHead>Expiry</TableHead>
                  <TableHead>Qty</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.expired.map((batch) => (
                  <TableRow key={batch.id}>
                    <TableCell>{batch.product.name}</TableCell>
                    <TableCell>{batch.batchNo}</TableCell>
                    <TableCell>{format(batch.expiryDate, "dd MMM yyyy")}</TableCell>
                    <TableCell className="text-rose-600">{batch.quantity}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
