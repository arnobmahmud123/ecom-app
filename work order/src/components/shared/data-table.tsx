import type { ReactNode } from "react";

import { Card, CardContent } from "@/components/ui/card";
import { cn } from "@/lib/utils";

type Column<T> = {
  key: keyof T | string;
  label: string;
  className?: string;
  render: (row: T) => ReactNode;
};

export function DataTable<T extends { id: string }>({
  columns,
  rows,
  mobileTitle
}: {
  columns: Column<T>[];
  rows: T[];
  mobileTitle: (row: T) => string;
}) {
  return (
    <Card>
      <CardContent className="p-0">
        <div className="hidden overflow-x-auto md:block">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border/80 bg-muted/40 text-muted-foreground">
              <tr>
                {columns.map((column) => (
                  <th key={String(column.key)} className={cn("px-4 py-3 font-medium", column.className)}>
                    {column.label}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border/60 last:border-b-0">
                  {columns.map((column) => (
                    <td key={String(column.key)} className={cn("px-4 py-3 align-top", column.className)}>
                      {column.render(row)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="grid gap-4 p-4 md:hidden">
          {rows.map((row) => (
            <div key={row.id} className="rounded-2xl border border-border/80 bg-white/70 p-4">
              <h3 className="font-medium">{mobileTitle(row)}</h3>
              <div className="mt-4 space-y-3 text-sm">
                {columns.map((column) => (
                  <div key={String(column.key)} className="flex items-start justify-between gap-4">
                    <p className="text-muted-foreground">{column.label}</p>
                    <div className="text-right">{column.render(row)}</div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
