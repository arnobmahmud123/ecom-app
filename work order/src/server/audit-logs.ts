import type { Prisma } from "@prisma/client";

import { prisma } from "@/lib/db";
import { isDemoModeEnabled } from "@/lib/env";
import { demoAuditLogs, demoUsers, demoWorkOrders } from "@/server/demo-data";

const userMap = new Map(demoUsers.map((user) => [user.id, user]));
const workOrderMap = new Map(demoWorkOrders.map((workOrder) => [workOrder.id, workOrder]));

export type AuditLogListItem = {
  id: string;
  actorName: string;
  workOrderId: string | null;
  orderNumber: string;
  entityType: string;
  entityId: string;
  action: string;
  summary: string;
  metadata: Record<string, unknown> | null;
  createdAt: string;
};

type AuditLogFilters = {
  entityType?: string;
  entityId?: string;
  workOrderId?: string;
};

type AuditLogWriter = {
  auditLog: {
    create(args: Prisma.AuditLogCreateArgs): Promise<unknown>;
  };
};

export async function listAuditLogsForView(filters?: AuditLogFilters): Promise<AuditLogListItem[]> {
  if (isDemoModeEnabled()) {
    return demoAuditLogs
      .filter((log) => matchesAuditFilters(log, filters))
      .map((log) => ({
        id: log.id,
        actorName: log.actorId ? userMap.get(log.actorId)?.name ?? "Unknown user" : "System",
        workOrderId: log.workOrderId ?? null,
        orderNumber: log.workOrderId ? workOrderMap.get(log.workOrderId)?.orderNumber ?? "N/A" : "N/A",
        entityType: log.entityType,
        entityId: log.entityId,
        action: log.action,
        summary: log.summary,
        metadata: log.metadata ?? null,
        createdAt: log.createdAt
      }))
      .sort((left, right) => right.createdAt.localeCompare(left.createdAt));
  }

  const logs = await prisma.auditLog.findMany({
    where: buildAuditWhere(filters),
    include: {
      actor: {
        select: {
          id: true,
          name: true
        }
      },
      workOrder: {
        select: {
          id: true,
          orderNumber: true
        }
      }
    },
    orderBy: {
      createdAt: "desc"
    }
  });

  return logs.map((log) => ({
    id: log.id,
    actorName: log.actor?.name ?? "System",
    workOrderId: log.workOrderId ?? null,
    orderNumber: log.workOrder?.orderNumber ?? "N/A",
    entityType: log.entityType,
    entityId: log.entityId,
    action: log.action,
    summary: log.summary,
    metadata: isJsonObject(log.metadata) ? log.metadata : null,
    createdAt: log.createdAt.toISOString()
  }));
}

export async function listAuditLogsForEntity(entityType: string, entityId: string) {
  return listAuditLogsForView({ entityType, entityId });
}

export async function recordAuditLog(writer: AuditLogWriter, data: Prisma.AuditLogUncheckedCreateInput) {
  return writer.auditLog.create({
    data
  });
}

function buildAuditWhere(filters?: AuditLogFilters): Prisma.AuditLogWhereInput {
  if (!filters) {
    return {};
  }

  const where: Prisma.AuditLogWhereInput = {};

  if (filters.entityType) {
    where.entityType = filters.entityType;
  }

  if (filters.entityId) {
    where.entityId = filters.entityId;
  }

  if (filters.workOrderId) {
    where.workOrderId = filters.workOrderId;
  }

  return where;
}

function matchesAuditFilters(
  log: (typeof demoAuditLogs)[number],
  filters?: AuditLogFilters
) {
  if (!filters) {
    return true;
  }

  if (filters.entityType && log.entityType !== filters.entityType) {
    return false;
  }

  if (filters.entityId && log.entityId !== filters.entityId) {
    return false;
  }

  if (filters.workOrderId && log.workOrderId !== filters.workOrderId) {
    return false;
  }

  return true;
}

function isJsonObject(value: Prisma.JsonValue | null): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}
