import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

export const metadata = {
  title: "Offers",
};

export default function OffersPage() {
  return (
    <div className="space-y-5">
      <h1 className="text-2xl font-semibold">Offers & Discounts</h1>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <Card>
          <CardHeader>
            <Badge>Active</Badge>
            <CardTitle className="mt-2 text-base">BDHEALTH10</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 dark:text-slate-300">
            10% off up to BDT 200 for orders above BDT 500.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Badge variant="secondary">Seasonal</Badge>
            <CardTitle className="mt-2 text-base">FREESHIPBD</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 dark:text-slate-300">
            Flat BDT 60 off shipping for orders above BDT 700.
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <Badge variant="warning">Rx Campaign</Badge>
            <CardTitle className="mt-2 text-base">Prescription Care Pack</CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-slate-600 dark:text-slate-300">
            Get pharmacist callback support for chronic medicine refill plans.
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
