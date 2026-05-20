import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";

export function MetricCard({
  label,
  value,
  delta,
  icon
}: {
  label: string;
  value: string;
  delta?: string;
  icon?: ReactNode;
}) {
  return (
    <Card className="overflow-hidden">
      <CardContent className="flex items-start justify-between p-6">
        <div className="space-y-2">
          <p className="text-sm text-muted-foreground">{label}</p>
          <p className="text-3xl font-semibold tracking-tight">{value}</p>
          {delta ? <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">{delta}</p> : null}
        </div>
        {icon ? <div className="rounded-2xl bg-secondary p-3 text-secondary-foreground">{icon}</div> : null}
      </CardContent>
    </Card>
  );
}
