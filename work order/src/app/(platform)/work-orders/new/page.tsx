import { requirePermission } from "@/auth/access";
import { PageHeader } from "@/components/shared/page-header";
import { WorkOrderForm } from "@/features/work-orders/work-order-form";

export default async function NewWorkOrderPage() {
  await requirePermission("work-orders.create");

  return (
    <div className="space-y-6">
      <PageHeader
        title="Create Work Order"
        description="Manual intake scaffold for single-order creation. Import and automation flows share the same validation contract."
      />
      <WorkOrderForm />
    </div>
  );
}
