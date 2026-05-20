import { notFound } from "next/navigation";

import { requirePermission } from "@/auth/access";
import { WorkOrderCaseFile } from "@/features/work-orders/work-order-case-file";
import { getWorkOrderFinanceSummary } from "@/server/accounting";
import { getAssignmentCandidatesForWorkOrder } from "@/server/contractors";
import {
  getWorkOrderDetailForView,
  listWorkOrderTaskAssigneesForView
} from "@/server/work-orders";

export default async function WorkOrderDetailPage({
  params
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await requirePermission("work-orders.view");
  const { id } = await params;
  const workOrder = await getWorkOrderDetailForView(id, session.user);

  if (!workOrder) {
    notFound();
  }

  const canManageNotes = session.user.permissions.includes("notes.manage");
  const canManageAttachments = session.user.permissions.includes("attachments.manage");
  const canManagePhotos = session.user.permissions.includes("photos.manage");
  const canAssign = session.user.permissions.includes("work-orders.assign");
  const canEdit = session.user.permissions.includes("work-orders.update");
  const canManageBids = session.user.permissions.includes("bids.manage");
  const canReviewQc = session.user.permissions.includes("qc.review");
  const canViewFinance = session.user.permissions.includes("accounting.view");
  const canManageAccounting = session.user.permissions.includes("accounting.manage");
  const canManageTasks = session.user.permissions.includes("tasks.manage");
  const canViewPropertyHistory = session.user.permissions.includes("property-history.view");
  const canViewClientSync = session.user.permissions.includes("client-sync.view");

  const [assignmentCandidates, finance, taskAssignees] = await Promise.all([
    canAssign ? getAssignmentCandidatesForWorkOrder(workOrder.id) : Promise.resolve(null),
    canViewFinance ? getWorkOrderFinanceSummary(workOrder.id) : Promise.resolve(null),
    canManageTasks ? listWorkOrderTaskAssigneesForView() : Promise.resolve([])
  ]);

  return (
    <WorkOrderCaseFile
      workOrder={workOrder}
      assignmentCandidates={assignmentCandidates?.candidates ?? []}
      taskAssignees={taskAssignees}
      finance={finance}
      canManageNotes={canManageNotes}
      canManageAttachments={canManageAttachments}
      canManagePhotos={canManagePhotos}
      canAssign={canAssign}
      canEdit={canEdit}
      canManageBids={canManageBids}
      canReviewQc={canReviewQc}
      canViewFinance={canViewFinance}
      canManageAccounting={canManageAccounting}
      canManageTasks={canManageTasks}
      canViewPropertyHistory={canViewPropertyHistory}
      canViewClientSync={canViewClientSync}
    />
  );
}
