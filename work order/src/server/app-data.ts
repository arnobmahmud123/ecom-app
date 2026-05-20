import { demoAuditLogs, demoBillingRecords, demoClients, demoContractors, demoNotifications, demoPayouts, demoSummary, demoUsers, demoWorkOrders } from "@/server/demo-data";

export function centsToDollars(cents: number | null | undefined) {
  return (cents ?? 0) / 100;
}

export const userMap = new Map(demoUsers.map((user) => [user.id, user]));
export const clientMap = new Map(demoClients.map((client) => [client.id, client]));
export const contractorMap = new Map(demoContractors.map((contractor) => [contractor.id, contractor]));

export function listClients() {
  return demoClients.map((client) => ({
    ...client,
    workOrderCount: demoWorkOrders.filter((workOrder) => workOrder.clientId === client.id).length,
    activeOrders: demoWorkOrders.filter(
      (workOrder) => workOrder.clientId === client.id && !["COMPLETED", "CANCELLED"].includes(workOrder.status)
    ).length
  }));
}

export function getClientById(id: string) {
  const client = demoClients.find((item) => item.id === id);

  if (!client) {
    return null;
  }

  return {
    ...client,
    workOrders: demoWorkOrders.filter((workOrder) => workOrder.clientId === id)
  };
}

export function listContractors() {
  return demoContractors.map((contractor) => ({
    ...contractor,
    activeAssignments: demoWorkOrders.filter((workOrder) => workOrder.currentContractorId === contractor.id).length
  }));
}

export function getContractorById(id: string) {
  const contractor = demoContractors.find((item) => item.id === id);

  if (!contractor) {
    return null;
  }

  return {
    ...contractor,
    workOrders: demoWorkOrders.filter((workOrder) => workOrder.currentContractorId === id)
  };
}

export function listWorkOrders() {
  return demoWorkOrders.map((workOrder) => ({
    ...workOrder,
    clientName: clientMap.get(workOrder.clientId)?.name ?? "Unknown client",
    contractorName: workOrder.currentContractorId
      ? contractorMap.get(workOrder.currentContractorId)?.companyName ?? "Unassigned"
      : "Unassigned",
    timelineCount: workOrder.timeline.length,
    photoCount: 0,
    bidCount: workOrder.bids.length
  }));
}

export function getWorkOrderById(id: string) {
  const workOrder = demoWorkOrders.find((item) => item.id === id);

  if (!workOrder) {
    return null;
  }

  return {
    ...workOrder,
    client: clientMap.get(workOrder.clientId),
    contractor: workOrder.currentContractorId ? contractorMap.get(workOrder.currentContractorId) : null,
    notes: workOrder.notes.map((note) => ({
      ...note,
      authorName: userMap.get(note.authorId)?.name ?? "Unknown"
    })),
    timeline: workOrder.timeline.map((item) => ({
      ...item,
      actorName: item.changedById ? userMap.get(item.changedById)?.name : undefined
    }))
  };
}

export function listBids() {
  return demoWorkOrders.flatMap((workOrder) =>
    workOrder.bids.map((bid) => ({
      ...bid,
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      contractorName: contractorMap.get(bid.contractorId)?.companyName ?? "Unknown contractor"
    }))
  );
}

export function listQcQueue() {
  return demoWorkOrders.flatMap((workOrder) =>
    workOrder.qcReviews.map((review) => ({
      ...review,
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      reviewerName: userMap.get(review.reviewerId)?.name ?? "Unknown reviewer"
    }))
  );
}

export function listNotifications() {
  return demoNotifications.map((notification) => ({
    ...notification,
    userName: userMap.get(notification.userId)?.name ?? "Unknown user",
    orderNumber: notification.workOrderId
      ? demoWorkOrders.find((workOrder) => workOrder.id === notification.workOrderId)?.orderNumber ?? "N/A"
      : "N/A"
  }));
}

export function listAuditLogs() {
  return demoAuditLogs.map((log) => ({
    ...log,
    actorName: log.actorId ? userMap.get(log.actorId)?.name ?? "System" : "System",
    orderNumber: log.workOrderId
      ? demoWorkOrders.find((workOrder) => workOrder.id === log.workOrderId)?.orderNumber ?? "N/A"
      : "N/A"
  }));
}

export function listUsers() {
  return demoUsers.map((user) => ({
    ...user,
    roleLabel: user.roles.join(", ")
  }));
}

export function listRoles() {
  return [
    { id: "OWNER", users: 1, description: "Full platform and profit visibility." },
    { id: "CEO", users: 1, description: "Executive operations access and strategic reporting." },
    { id: "MD", users: 1, description: "Operational leadership and workload balancing." },
    { id: "ACCOUNTANT", users: 1, description: "Billing, payout, and margin tracking." },
    { id: "COORDINATOR", users: 1, description: "Assignment orchestration and contractor communication." },
    { id: "IMPORTER", users: 1, description: "Client intake and import operations." },
    { id: "PROCESSOR", users: 1, description: "Review, categorization, QC, and submission." },
    { id: "CLIENT_MCS", users: 1, description: "Client-facing status tracking and communication." },
    { id: "CONTRACTOR", users: 1, description: "External contractor portal access." }
  ];
}

export function getOwnerDashboard() {
  return {
    metrics: [
      { label: "Weekly revenue", value: centsToDollars(demoSummary.weeklyRevenueCents).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }), delta: "Margin trend +4.1%" },
      { label: "Weekly gross margin", value: centsToDollars(demoSummary.weeklyMarginCents).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }), delta: "National portfolio" },
      { label: "Open work orders", value: String(demoSummary.workOrdersOpen), delta: "All clients" },
      { label: "QC pass rate", value: `${Math.round(demoSummary.qcPassRate * 100)}%`, delta: "Last 30 days" }
    ],
    spotlight: demoWorkOrders.filter((workOrder) => ["REBID_REQUIRED", "REVISION_REQUIRED", "QC_REVIEW"].includes(workOrder.status))
  };
}

export function getRoleDashboard(role: string) {
  switch (role) {
    case "ACCOUNTANT":
      return {
        heading: "Billing and payout control",
        metrics: [
          { label: "Ready to invoice", value: `${demoBillingRecords.length}`, delta: "Completed orders in queue" },
          { label: "Approved payouts", value: `${demoPayouts.length}`, delta: "Awaiting disbursement" },
          { label: "Weekly margin", value: centsToDollars(demoSummary.weeklyMarginCents).toLocaleString("en-US", { style: "currency", currency: "USD", maximumFractionDigits: 0 }) }
        ]
      };
    case "COORDINATOR":
      return {
        heading: "Dispatch and contractor throughput",
        metrics: [
          { label: "Ready to assign", value: `${demoWorkOrders.filter((workOrder) => workOrder.status === "READY_TO_ASSIGN").length}`, delta: "Assignment queue" },
          { label: "Contractor acceptance", value: `${Math.round(demoSummary.contractorAcceptanceRate * 100)}%`, delta: "Last 7 days" },
          { label: "Preferred vendors", value: `${demoContractors.filter((contractor) => contractor.isPreferred).length}`, delta: "National roster" }
        ]
      };
    case "PROCESSOR":
      return {
        heading: "Review and QC control",
        metrics: [
          { label: "QC queue", value: `${listQcQueue().length}`, delta: "Needs attention today" },
          { label: "Rebid requests", value: `${demoWorkOrders.filter((workOrder) => workOrder.status === "REBID_REQUIRED").length}` },
          { label: "Revision requests", value: `${demoWorkOrders.filter((workOrder) => workOrder.status === "REVISION_REQUIRED").length}` }
        ]
      };
    case "IMPORTER":
      return {
        heading: "Inbound order intake",
        metrics: [
          { label: "Imported today", value: `${demoImportVolume()}`, delta: "Across active clients" },
          { label: "Import batches", value: "1", delta: "Atlas morning file" },
          { label: "Failed rows", value: "0", delta: "Current sample batch" }
        ]
      };
    case "CONTRACTOR":
      return {
        heading: "Field execution portal",
        metrics: [
          { label: "Assigned orders", value: `${demoWorkOrders.filter((workOrder) => workOrder.currentContractorId === "ctr_sunrise_demo").length}` },
          { label: "Accepted today", value: "2" },
          { label: "Pending revisions", value: `${demoWorkOrders.filter((workOrder) => workOrder.status === "REVISION_REQUIRED").length}` }
        ]
      };
    default:
      return {
        heading: "Operations overview",
        metrics: [
          { label: "Open work orders", value: `${demoSummary.workOrdersOpen}` },
          { label: "Average cycle", value: `${demoSummary.averageCycleDays} days` },
          { label: "QC pass rate", value: `${Math.round(demoSummary.qcPassRate * 100)}%` }
        ]
      };
  }
}

function demoImportVolume() {
  return demoWorkOrders.filter((workOrder) => workOrder.importedById === "usr_importer_demo").length;
}
