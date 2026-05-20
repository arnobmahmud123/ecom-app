import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { formatBDT } from "@/lib/currency";

export function TopProductsTable({ rows }: { rows: Array<{ productName: string; qty: number; sales: number }> }) {
  return (
    <Table>
      <TableHeader>
        <TableRow>
          <TableHead>Product</TableHead>
          <TableHead>Units Sold</TableHead>
          <TableHead>Sales</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {rows.map((row) => (
          <TableRow key={row.productName}>
            <TableCell className="font-medium">{row.productName}</TableCell>
            <TableCell>{row.qty}</TableCell>
            <TableCell>{formatBDT(row.sales)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
