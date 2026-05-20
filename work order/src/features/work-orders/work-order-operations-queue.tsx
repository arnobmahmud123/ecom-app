import type {
  WorkOrderListResult,
  WorkOrderListSummary,
  WorkOrderSavedViewOption
} from "@/server/work-orders";
import type { WorkOrderFilters } from "@/features/work-orders/domain";

import { WorkOrderFilterBar } from "@/features/work-orders/work-order-filter-bar";
import { WorkOrderTable } from "@/features/work-orders/work-order-table";

type WorkOrderOperationsQueueProps = {
  filters: WorkOrderFilters;
  activeColumns: string[];
  rows: WorkOrderListResult["rows"];
  summary: WorkOrderListSummary;
  pagination: WorkOrderListResult["pagination"];
  savedViews: WorkOrderSavedViewOption[];
  facets: WorkOrderListResult["facets"];
};

export function WorkOrderOperationsQueue({
  filters,
  activeColumns,
  rows,
  summary,
  pagination,
  savedViews,
  facets
}: WorkOrderOperationsQueueProps) {
  return (
    <div className="space-y-5">
      <WorkOrderFilterBar
        filters={filters}
        summary={summary}
        facets={facets}
        savedViews={savedViews}
      />

      <WorkOrderTable
        filters={filters}
        rows={rows}
        pagination={pagination}
        activeColumns={activeColumns}
      />
    </div>
  );
}
