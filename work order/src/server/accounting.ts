import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { demoBillingRecords, demoClients, demoContractors, demoPayouts, demoWorkOrders } from "@/server/demo-data";

const clientMap = new Map(demoClients.map((client) => [client.id, client]));
const contractorMap = new Map(demoContractors.map((contractor) => [contractor.id, contractor]));

type ReceivableStatus =
  | "NOT_READY"
  | "DRAFT"
  | "READY_TO_INVOICE"
  | "INVOICED"
  | "PARTIALLY_PAID"
  | "PAID"
  | "VOID";

type PayableStatus =
  | "NOT_READY"
  | "READY_TO_PAY"
  | "PENDING"
  | "APPROVED"
  | "SCHEDULED"
  | "PAID"
  | "ON_HOLD"
  | "VOID";

type ProfitabilityStatus = "PROFITABLE" | "AT_RISK" | "LOSS" | "BREAK_EVEN";

const accountingWorkOrderInclude = {
  client: {
    select: {
      id: true,
      name: true,
      code: true
    }
  },
  currentContractor: {
    select: {
      id: true,
      companyName: true
    }
  },
  billingRecords: {
    orderBy: {
      createdAt: "desc"
    },
    take: 1
  },
  contractorPayouts: {
    orderBy: {
      createdAt: "desc"
    },
    take: 1,
    include: {
      contractor: {
        select: {
          id: true,
          companyName: true
        }
      }
    }
  }
} satisfies Prisma.WorkOrderInclude;

type DatabaseAccountingWorkOrder = Prisma.WorkOrderGetPayload<{
  include: typeof accountingWorkOrderInclude;
}>;

export type ReceivableViewRow = {
  id: string;
  workOrderId: string;
  orderNumber: string;
  clientName: string;
  clientCode: string;
  workOrderStatus: string;
  receivableStatus: ReceivableStatus;
  invoiceNumber: string | null;
  subtotalCents: number;
  feesCents: number;
  deductionAmountCents: number;
  totalCents: number;
  outstandingCents: number;
  billedAt: string | null;
  dueAt: string | null;
  paidAt: string | null;
  readinessReason: string;
};

export type PayableViewRow = {
  id: string;
  workOrderId: string;
  orderNumber: string;
  contractorName: string;
  workOrderStatus: string;
  payableStatus: PayableStatus;
  referenceNumber: string | null;
  grossAmountCents: number;
  deductionAmountCents: number;
  amountCents: number;
  approvedAt: string | null;
  scheduledAt: string | null;
  paidAt: string | null;
  readinessReason: string;
};

export type WorkOrderProfitabilityRow = {
  id: string;
  workOrderId: string;
  orderNumber: string;
  clientName: string;
  contractorName: string;
  workOrderStatus: string;
  receivableStatus: ReceivableStatus;
  payableStatus: PayableStatus;
  billableCents: number;
  payableCents: number;
  profitCents: number;
  marginPercent: number | null;
  profitabilityStatus: ProfitabilityStatus;
};

export type AccountingSnapshot = {
  overview: {
    openReceivablesCents: number;
    openPayablesCents: number;
    projectedProfitCents: number;
    invoiceReadyCount: number;
    payoutReadyCount: number;
  };
  receivables: ReceivableViewRow[];
  payables: PayableViewRow[];
  profitability: WorkOrderProfitabilityRow[];
};

export type WorkOrderFinanceSummary = {
  workOrderId: string;
  receivable: ReceivableViewRow;
  payable: PayableViewRow;
  profitability: WorkOrderProfitabilityRow;
};

export async function getAccountingSnapshot(): Promise<AccountingSnapshot> {
  const rows = isDemoModeEnabled()
    ? demoWorkOrders.map((workOrder) => buildDemoAccountingRow(workOrder))
    : (await prisma.workOrder.findMany({
        include: accountingWorkOrderInclude,
        orderBy: {
          orderNumber: "asc"
        }
      })).map((workOrder) => buildDatabaseAccountingRow(workOrder));

  const receivables = rows.map((row) => row.receivable).filter((row) => row.totalCents > 0);
  const payables = rows
    .map((row) => row.payable)
    .filter((row) => row.contractorName !== "Unassigned" || row.amountCents > 0);
  const profitability = rows.map((row) => row.profitability);
  receivables.sort(compareReceivables);
  payables.sort(comparePayables);
  profitability.sort(compareProfitability);

  return {
    overview: {
      openReceivablesCents: receivables
        .filter((row) => !["PAID", "VOID", "NOT_READY"].includes(row.receivableStatus))
        .reduce((sum, row) => sum + row.outstandingCents, 0),
      openPayablesCents: payables
        .filter((row) => !["PAID", "VOID", "NOT_READY"].includes(row.payableStatus))
        .reduce((sum, row) => sum + row.amountCents, 0),
      projectedProfitCents: profitability.reduce((sum, row) => sum + row.profitCents, 0),
      invoiceReadyCount: receivables.filter((row) => row.receivableStatus === "READY_TO_INVOICE").length,
      payoutReadyCount: payables.filter((row) => row.payableStatus === "READY_TO_PAY").length
    },
    receivables,
    payables,
    profitability
  };
}

export async function getWorkOrderFinanceSummary(workOrderId: string): Promise<WorkOrderFinanceSummary | null> {
  if (isDemoModeEnabled()) {
    const workOrder = demoWorkOrders.find((item) => item.id === workOrderId);

    if (!workOrder) {
      return null;
    }

    const financeRow = buildDemoAccountingRow(workOrder);
    return {
      workOrderId: financeRow.receivable.workOrderId,
      receivable: financeRow.receivable,
      payable: financeRow.payable,
      profitability: financeRow.profitability
    };
  }

  const workOrder = await prisma.workOrder.findUnique({
    where: { id: workOrderId },
    include: accountingWorkOrderInclude
  });

  if (!workOrder) {
    return null;
  }

  const financeRow = buildDatabaseAccountingRow(workOrder);

  return {
    workOrderId: financeRow.receivable.workOrderId,
    receivable: financeRow.receivable,
    payable: financeRow.payable,
    profitability: financeRow.profitability
  };
}

type CombinedAccountingRow = {
  receivable: ReceivableViewRow;
  payable: PayableViewRow;
  profitability: WorkOrderProfitabilityRow;
};

function buildDemoAccountingRow(workOrder: (typeof demoWorkOrders)[number]): CombinedAccountingRow {
  const client = clientMap.get(workOrder.clientId);
  const contractor = workOrder.currentContractorId ? contractorMap.get(workOrder.currentContractorId) : null;
  const billing = demoBillingRecords.find((record) => record.workOrderId === workOrder.id) ?? null;
  const payout = demoPayouts.find((record) => record.workOrderId === workOrder.id) ?? null;
  const payableContractorName = payout
    ? contractorMap.get(payout.contractorId)?.companyName ?? contractor?.companyName ?? "Unassigned"
    : contractor?.companyName ?? "Unassigned";

  const receivable = resolveReceivable({
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    workOrderStatus: workOrder.status,
    clientName: client?.name ?? "Unknown client",
    clientCode: client?.code ?? "N/A",
    approvedAmountCents: workOrder.approvedAmountCents ?? null,
    estimatedAmountCents: workOrder.estimatedAmountCents ?? null,
    invoicedAmountCents: workOrder.invoicedAmountCents ?? null,
    finalSubmittedAt: workOrder.finalSubmittedAt ?? null,
    completedAt: workOrder.completedAt ?? null,
    billingRecord: billing
      ? {
          invoiceNumber: billing.invoiceNumber ?? null,
          status: billing.status,
          subtotalCents: billing.subtotalCents,
          feesCents: billing.feesCents,
          deductionAmountCents: billing.deductionAmountCents,
          totalCents: billing.totalCents,
          billedAt: billing.billedAt ?? null,
          dueAt: billing.dueAt ?? null,
          paidAt: billing.paidAt ?? null,
          notes: billing.notes ?? null
        }
      : null
  });

  const payable = resolvePayable({
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    workOrderStatus: workOrder.status,
    contractorName: payableContractorName,
    payoutAmountCents: workOrder.payoutAmountCents ?? null,
    finalSubmittedAt: workOrder.finalSubmittedAt ?? null,
    completedAt: workOrder.completedAt ?? null,
    payoutRecord: payout
      ? {
          referenceNumber: payout.referenceNumber ?? null,
          status: payout.status,
          grossAmountCents: payout.grossAmountCents ?? null,
          deductionAmountCents: payout.deductionAmountCents,
          amountCents: payout.amountCents,
          approvedAt: payout.approvedAt ?? null,
          scheduledAt: payout.scheduledAt ?? null,
          paidAt: payout.paidAt ?? null,
          notes: payout.notes ?? null
        }
      : null
  });

  return {
    receivable,
    payable,
    profitability: buildProfitabilityRow({
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      clientName: client?.name ?? "Unknown client",
      contractorName: payableContractorName,
      workOrderStatus: workOrder.status,
      receivable,
      payable
    })
  };
}

function buildDatabaseAccountingRow(workOrder: DatabaseAccountingWorkOrder): CombinedAccountingRow {
  const billing = workOrder.billingRecords[0] ?? null;
  const payout = workOrder.contractorPayouts[0] ?? null;
  const payableContractorName = payout?.contractor.companyName ?? workOrder.currentContractor?.companyName ?? "Unassigned";

  const receivable = resolveReceivable({
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    workOrderStatus: workOrder.status,
    clientName: workOrder.client.name,
    clientCode: workOrder.client.code,
    approvedAmountCents: workOrder.approvedAmountCents,
    estimatedAmountCents: workOrder.estimatedAmountCents,
    invoicedAmountCents: workOrder.invoicedAmountCents,
    finalSubmittedAt: workOrder.finalSubmittedAt?.toISOString() ?? null,
    completedAt: workOrder.completedAt?.toISOString() ?? null,
    billingRecord: billing
      ? {
          invoiceNumber: billing.invoiceNumber,
          status: billing.status,
          subtotalCents: billing.subtotalCents,
          feesCents: billing.feesCents,
          deductionAmountCents: billing.deductionAmountCents,
          totalCents: billing.totalCents,
          billedAt: billing.billedAt?.toISOString() ?? null,
          dueAt: billing.dueAt?.toISOString() ?? null,
          paidAt: billing.paidAt?.toISOString() ?? null,
          notes: billing.notes
        }
      : null
  });

  const payable = resolvePayable({
    workOrderId: workOrder.id,
    orderNumber: workOrder.orderNumber,
    workOrderStatus: workOrder.status,
    contractorName: payableContractorName,
    payoutAmountCents: workOrder.payoutAmountCents,
    finalSubmittedAt: workOrder.finalSubmittedAt?.toISOString() ?? null,
    completedAt: workOrder.completedAt?.toISOString() ?? null,
    payoutRecord: payout
      ? {
          referenceNumber: payout.referenceNumber,
          status: payout.status,
          grossAmountCents: payout.grossAmountCents,
          deductionAmountCents: payout.deductionAmountCents,
          amountCents: payout.amountCents,
          approvedAt: payout.approvedAt?.toISOString() ?? null,
          scheduledAt: payout.scheduledAt?.toISOString() ?? null,
          paidAt: payout.paidAt?.toISOString() ?? null,
          notes: payout.notes
        }
      : null
  });

  return {
    receivable,
    payable,
    profitability: buildProfitabilityRow({
      workOrderId: workOrder.id,
      orderNumber: workOrder.orderNumber,
      clientName: workOrder.client.name,
      contractorName: payableContractorName,
      workOrderStatus: workOrder.status,
      receivable,
      payable
    })
  };
}

function resolveReceivable(input: {
  workOrderId: string;
  orderNumber: string;
  workOrderStatus: string;
  clientName: string;
  clientCode: string;
  approvedAmountCents: number | null;
  estimatedAmountCents: number | null;
  invoicedAmountCents: number | null;
  finalSubmittedAt: string | null;
  completedAt: string | null;
  billingRecord: {
    invoiceNumber: string | null;
    status: "DRAFT" | "READY_TO_INVOICE" | "INVOICED" | "PARTIALLY_PAID" | "PAID" | "VOID";
    subtotalCents: number;
    feesCents: number;
    deductionAmountCents: number;
    totalCents: number;
    billedAt: string | null;
    dueAt: string | null;
    paidAt: string | null;
    notes: string | null;
  } | null;
}): ReceivableViewRow {
  const subtotalCents =
    input.billingRecord?.subtotalCents ??
    input.invoicedAmountCents ??
    input.approvedAmountCents ??
    input.estimatedAmountCents ??
    0;
  const feesCents = input.billingRecord?.feesCents ?? 0;
  const deductionAmountCents = input.billingRecord?.deductionAmountCents ?? 0;
  const totalCents = input.billingRecord?.totalCents ?? Math.max(0, subtotalCents + feesCents - deductionAmountCents);
  const receivableStatus = input.billingRecord?.status ?? getDerivedReceivableStatus(input.workOrderStatus, input.finalSubmittedAt, input.completedAt, totalCents);
  const outstandingCents = receivableStatus === "PAID" || receivableStatus === "VOID" ? 0 : totalCents;

  return {
    id: `receivable_${input.workOrderId}`,
    workOrderId: input.workOrderId,
    orderNumber: input.orderNumber,
    clientName: input.clientName,
    clientCode: input.clientCode,
    workOrderStatus: input.workOrderStatus,
    receivableStatus,
    invoiceNumber: input.billingRecord?.invoiceNumber ?? null,
    subtotalCents,
    feesCents,
    deductionAmountCents,
    totalCents,
    outstandingCents,
    billedAt: input.billingRecord?.billedAt ?? null,
    dueAt: input.billingRecord?.dueAt ?? null,
    paidAt: input.billingRecord?.paidAt ?? null,
    readinessReason:
      input.billingRecord?.notes ??
      getReceivableReason(receivableStatus, input.workOrderStatus)
  };
}

function resolvePayable(input: {
  workOrderId: string;
  orderNumber: string;
  workOrderStatus: string;
  contractorName: string;
  payoutAmountCents: number | null;
  finalSubmittedAt: string | null;
  completedAt: string | null;
  payoutRecord: {
    referenceNumber: string | null;
    status: "PENDING" | "APPROVED" | "SCHEDULED" | "PAID" | "ON_HOLD" | "VOID";
    grossAmountCents: number | null;
    deductionAmountCents: number;
    amountCents: number;
    approvedAt: string | null;
    scheduledAt: string | null;
    paidAt: string | null;
    notes: string | null;
  } | null;
}): PayableViewRow {
  const grossAmountCents = input.payoutRecord?.grossAmountCents ?? input.payoutAmountCents ?? 0;
  const deductionAmountCents = input.payoutRecord?.deductionAmountCents ?? 0;
  const amountCents = input.payoutRecord?.amountCents ?? Math.max(0, grossAmountCents - deductionAmountCents);
  const payableStatus = input.payoutRecord?.status ?? getDerivedPayableStatus(input.workOrderStatus, input.finalSubmittedAt, input.completedAt, amountCents, input.contractorName);

  return {
    id: `payable_${input.workOrderId}`,
    workOrderId: input.workOrderId,
    orderNumber: input.orderNumber,
    contractorName: input.contractorName,
    workOrderStatus: input.workOrderStatus,
    payableStatus,
    referenceNumber: input.payoutRecord?.referenceNumber ?? null,
    grossAmountCents,
    deductionAmountCents,
    amountCents,
    approvedAt: input.payoutRecord?.approvedAt ?? null,
    scheduledAt: input.payoutRecord?.scheduledAt ?? null,
    paidAt: input.payoutRecord?.paidAt ?? null,
    readinessReason:
      input.payoutRecord?.notes ??
      getPayableReason(payableStatus, input.workOrderStatus, input.contractorName)
  };
}

function buildProfitabilityRow(input: {
  workOrderId: string;
  orderNumber: string;
  clientName: string;
  contractorName: string;
  workOrderStatus: string;
  receivable: ReceivableViewRow;
  payable: PayableViewRow;
}): WorkOrderProfitabilityRow {
  const billableCents = input.receivable.totalCents;
  const payableCents = input.payable.amountCents;
  const profitCents = billableCents - payableCents;
  const marginPercent = billableCents > 0 ? profitCents / billableCents : null;

  return {
    id: `profit_${input.workOrderId}`,
    workOrderId: input.workOrderId,
    orderNumber: input.orderNumber,
    clientName: input.clientName,
    contractorName: input.contractorName,
    workOrderStatus: input.workOrderStatus,
    receivableStatus: input.receivable.receivableStatus,
    payableStatus: input.payable.payableStatus,
    billableCents,
    payableCents,
    profitCents,
    marginPercent,
    profitabilityStatus: getProfitabilityStatus(profitCents, marginPercent)
  };
}

function getDerivedReceivableStatus(
  workOrderStatus: string,
  finalSubmittedAt: string | null,
  completedAt: string | null,
  totalCents: number
): ReceivableStatus {
  if (totalCents <= 0) {
    return "NOT_READY";
  }

  if (completedAt || finalSubmittedAt || ["CLIENT_SUBMITTED", "COMPLETED"].includes(workOrderStatus)) {
    return "READY_TO_INVOICE";
  }

  return "NOT_READY";
}

function getDerivedPayableStatus(
  workOrderStatus: string,
  finalSubmittedAt: string | null,
  completedAt: string | null,
  amountCents: number,
  contractorName: string
): PayableStatus {
  if (contractorName === "Unassigned" || amountCents <= 0) {
    return "NOT_READY";
  }

  if (completedAt || finalSubmittedAt || ["CLIENT_SUBMITTED", "COMPLETED"].includes(workOrderStatus)) {
    return "READY_TO_PAY";
  }

  return "NOT_READY";
}

function getReceivableReason(status: ReceivableStatus, workOrderStatus: string) {
  switch (status) {
    case "READY_TO_INVOICE":
      return "Final package is complete and ready for invoice release.";
    case "INVOICED":
      return "Invoice has been issued and payment is outstanding.";
    case "PARTIALLY_PAID":
      return "Partial client payment received; balance still open.";
    case "PAID":
      return "Receivable fully collected.";
    case "VOID":
      return "Receivable was voided from billing.";
    default:
      return `Work order is ${workOrderStatus.replaceAll("_", " ").toLowerCase()} and not yet invoice-ready.`;
  }
}

function getPayableReason(status: PayableStatus, workOrderStatus: string, contractorName: string) {
  switch (status) {
    case "READY_TO_PAY":
      return "Work order is finance-eligible and can move into contractor payout.";
    case "PENDING":
      return "Payout record exists and is awaiting accountant action.";
    case "APPROVED":
      return "Payout approved and waiting to be scheduled.";
    case "SCHEDULED":
      return "Payout scheduled for disbursement.";
    case "PAID":
      return "Contractor payout completed.";
    case "ON_HOLD":
      return "Payout is on hold pending operational or compliance review.";
    case "VOID":
      return "Payout was voided.";
    default:
      return contractorName === "Unassigned"
        ? "No contractor is assigned, so there is no payable yet."
        : `Work order is ${workOrderStatus.replaceAll("_", " ").toLowerCase()} and not yet payable-ready.`;
  }
}

function getProfitabilityStatus(profitCents: number, marginPercent: number | null): ProfitabilityStatus {
  if (profitCents < 0) {
    return "LOSS";
  }

  if (profitCents === 0) {
    return "BREAK_EVEN";
  }

  if (marginPercent !== null && marginPercent < 0.1) {
    return "AT_RISK";
  }

  return "PROFITABLE";
}

function compareReceivables(left: ReceivableViewRow, right: ReceivableViewRow) {
  const statusOrder: Record<ReceivableStatus, number> = {
    READY_TO_INVOICE: 0,
    INVOICED: 1,
    PARTIALLY_PAID: 2,
    DRAFT: 3,
    NOT_READY: 4,
    PAID: 5,
    VOID: 6
  };

  return (
    statusOrder[left.receivableStatus] - statusOrder[right.receivableStatus] ||
    compareNullableDate(left.dueAt, right.dueAt) ||
    left.orderNumber.localeCompare(right.orderNumber)
  );
}

function comparePayables(left: PayableViewRow, right: PayableViewRow) {
  const statusOrder: Record<PayableStatus, number> = {
    READY_TO_PAY: 0,
    PENDING: 1,
    APPROVED: 2,
    SCHEDULED: 3,
    ON_HOLD: 4,
    NOT_READY: 5,
    PAID: 6,
    VOID: 7
  };

  return (
    statusOrder[left.payableStatus] - statusOrder[right.payableStatus] ||
    compareNullableDate(left.approvedAt, right.approvedAt) ||
    left.orderNumber.localeCompare(right.orderNumber)
  );
}

function compareProfitability(left: WorkOrderProfitabilityRow, right: WorkOrderProfitabilityRow) {
  const statusOrder: Record<ProfitabilityStatus, number> = {
    LOSS: 0,
    AT_RISK: 1,
    BREAK_EVEN: 2,
    PROFITABLE: 3
  };

  return (
    statusOrder[left.profitabilityStatus] - statusOrder[right.profitabilityStatus] ||
    left.profitCents - right.profitCents ||
    left.orderNumber.localeCompare(right.orderNumber)
  );
}

function compareNullableDate(left: string | null, right: string | null) {
  if (!left && !right) {
    return 0;
  }

  if (!left) {
    return 1;
  }

  if (!right) {
    return -1;
  }

  return left.localeCompare(right);
}
