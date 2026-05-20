import { requirePermission } from "@/auth/access";
import { WorkOrderOperationsQueue } from "@/features/work-orders/work-order-operations-queue";
import { parseWorkOrderFilters } from "@/features/work-orders/domain";
import { listWorkOrdersForView } from "@/server/work-orders";

export default async function WorkOrdersPage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const session = await requirePermission("work-orders.view");
  const filters = parseWorkOrderFilters(await searchParams);
  const workOrders = await listWorkOrdersForView(filters, session.user.id);

  return (
    <WorkOrderOperationsQueue
      filters={workOrders.filters}
      activeColumns={workOrders.activeColumns}
      rows={workOrders.rows}
      summary={workOrders.summary}
      pagination={workOrders.pagination}
      savedViews={workOrders.savedViews}
      facets={workOrders.facets}
    />
  );
}
