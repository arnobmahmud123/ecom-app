import Link from "next/link";

import { PageTitle } from "@/components/admin/page-title";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export default function AdminReportsPage() {
  return (
    <div className="space-y-4">
      <PageTitle title="Reports Export" subtitle="Download inventory and order reports in CSV/XLSX format." />

      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="space-y-3 p-5">
            <p className="font-medium">Inventory Snapshot (CSV)</p>
            <p className="text-sm text-slate-500">Includes SKU, batch, expiry, quantity, sale price, and warehouse details.</p>
            <Button asChild>
              <Link href="/api/admin/reports?type=inventory&format=csv">Export CSV</Link>
            </Button>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="space-y-3 p-5">
            <p className="font-medium">Orders Report (XLSX)</p>
            <p className="text-sm text-slate-500">Includes order status, payment state, customer, and totals.</p>
            <Button asChild variant="secondary">
              <Link href="/api/admin/reports?type=orders&format=xlsx">Export XLSX</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
