import bcrypt from "bcryptjs";

import { Prisma, PrismaClient } from "@prisma/client";

import { permissionCatalog, roleCatalog, roles as roleCodes, type AppRole, type PermissionCode } from "@/lib/rbac";
import {
  demoClientSyncLogs,
  demoInvoices,
  demoPropertyHistoryEvents,
  demoPropertyProfiles,
  demoWorkOrderDocuments,
  demoWorkOrderServices,
  demoWorkOrderTasks
} from "@/server/work-order-casefile-data";
import {
  demoAttachments,
  demoAuditLogs,
  demoBillingRecords,
  demoClients,
  demoContractors,
  demoImportBatches,
  demoNotifications,
  demoPhotos,
  demoPayouts,
  demoUsers,
  demoWorkOrders
} from "@/server/demo-data";
import { demoWorkOrderSavedViews } from "@/server/work-order-queue-data";

const prisma = new PrismaClient();
const propertyProfileByReference = new Map(
  demoPropertyProfiles.map((profile) => [profile.propertyReference, profile])
);

function toJsonInput(value: unknown): Prisma.InputJsonValue {
  return value as Prisma.InputJsonValue;
}

function toNullableJsonInput(value: unknown): Prisma.InputJsonValue | Prisma.NullableJsonNullValueInput | undefined {
  if (value === null || value === undefined) {
    return Prisma.JsonNull;
  }

  return value as Prisma.InputJsonValue;
}

async function seedRolesAndPermissions() {
  const permissionIds = new Map<PermissionCode, string>();
  const roleIds = new Map<AppRole, string>();

  for (const roleCode of roleCodes) {
    const definition = roleCatalog[roleCode];
    const role = await prisma.role.upsert({
      where: { code: roleCode },
      update: {
        name: definition.name,
        description: definition.description,
        isSystem: true
      },
      create: {
        code: roleCode,
        name: definition.name,
        description: definition.description,
        isSystem: true
      }
    });

    roleIds.set(roleCode, role.id);
  }

  for (const [permissionCode, definition] of Object.entries(permissionCatalog) as [
    PermissionCode,
    (typeof permissionCatalog)[PermissionCode]
  ][]) {
    const permission = await prisma.permission.upsert({
      where: { code: permissionCode },
      update: {
        name: definition.name,
        category: definition.category,
        description: definition.description
      },
      create: {
        code: permissionCode,
        name: definition.name,
        category: definition.category,
        description: definition.description
      }
    });

    permissionIds.set(permissionCode, permission.id);
  }

  for (const roleCode of roleCodes) {
    const roleId = roleIds.get(roleCode);

    if (!roleId) {
      continue;
    }

    const allowedPermissionIds = (Object.entries(permissionCatalog) as [
      PermissionCode,
      (typeof permissionCatalog)[PermissionCode]
    ][])
      .filter(([, definition]) => (definition.roles as readonly AppRole[]).includes(roleCode))
      .map(([permissionCode]) => permissionIds.get(permissionCode))
      .filter((permissionId): permissionId is string => Boolean(permissionId));

    if (allowedPermissionIds.length === 0) {
      await prisma.rolePermission.deleteMany({
        where: { roleId }
      });
      continue;
    }

    await prisma.rolePermission.deleteMany({
      where: {
        roleId,
        permissionId: {
          notIn: allowedPermissionIds
        }
      }
    });

    for (const permissionId of allowedPermissionIds) {
      await prisma.rolePermission.upsert({
        where: {
          roleId_permissionId: {
            roleId,
            permissionId
          }
        },
        update: {},
        create: {
          roleId,
          permissionId
        }
      });
    }
  }
}

async function seedUsers() {
  for (const user of demoUsers) {
    const passwordHash = await bcrypt.hash(user.password, 10);

    await prisma.user.upsert({
      where: { id: user.id },
      update: {
        email: user.email,
        name: user.name,
        passwordHash,
        status: "ACTIVE"
      },
      create: {
        id: user.id,
        email: user.email,
        name: user.name,
        passwordHash,
        status: "ACTIVE"
      }
    });

    const assignedRoleIds: string[] = [];

    for (const roleCode of user.roles) {
      const role = await prisma.role.findUniqueOrThrow({
        where: { code: roleCode }
      });

      assignedRoleIds.push(role.id);

      await prisma.userRole.upsert({
        where: {
          userId_roleId: {
            userId: user.id,
            roleId: role.id
          }
        },
        update: {},
        create: {
          userId: user.id,
          roleId: role.id
        }
      });
    }

    await prisma.userRole.deleteMany({
      where: {
        userId: user.id,
        roleId: {
          notIn: assignedRoleIds
        }
      }
    });
  }
}

async function seedWorkOrderSavedViews() {
  for (const view of demoWorkOrderSavedViews) {
    await prisma.workOrderSavedView.upsert({
      where: { id: view.id },
      update: {
        userId: view.userId ?? null,
        name: view.name,
        description: view.description ?? null,
        isSystem: view.isSystem,
        isShared: view.isShared,
        filters: toJsonInput({
          tracker: view.tracker ?? "all",
          query: view.query ?? null,
          statuses: view.statuses ?? [],
          priorities: view.priorities ?? [],
          clientId: view.clientId ?? null,
          contractorId: view.contractorId ?? null,
          coordinatorId: view.coordinatorId ?? null,
          serviceType: view.serviceType ?? null,
          city: view.city ?? null,
          stateCode: view.stateCode ?? null,
          dueFrom: view.dueFrom ?? null,
          dueTo: view.dueTo ?? null,
          assignment: view.assignment ?? null,
          queue: view.queue ?? null,
          invoiceStatuses: view.invoiceStatuses ?? [],
          bidStatuses: view.bidStatuses ?? [],
          hasPhotos: view.hasPhotos ?? null,
          pageSize: view.pageSize ?? 25
        }),
        columns: toJsonInput(view.columns),
        sortBy: view.sortBy ?? null,
        sortDirection: view.sortDir ?? null
      },
      create: {
        id: view.id,
        userId: view.userId ?? null,
        name: view.name,
        description: view.description ?? null,
        isSystem: view.isSystem,
        isShared: view.isShared,
        filters: toJsonInput({
          tracker: view.tracker ?? "all",
          query: view.query ?? null,
          statuses: view.statuses ?? [],
          priorities: view.priorities ?? [],
          clientId: view.clientId ?? null,
          contractorId: view.contractorId ?? null,
          coordinatorId: view.coordinatorId ?? null,
          serviceType: view.serviceType ?? null,
          city: view.city ?? null,
          stateCode: view.stateCode ?? null,
          dueFrom: view.dueFrom ?? null,
          dueTo: view.dueTo ?? null,
          assignment: view.assignment ?? null,
          queue: view.queue ?? null,
          invoiceStatuses: view.invoiceStatuses ?? [],
          bidStatuses: view.bidStatuses ?? [],
          hasPhotos: view.hasPhotos ?? null,
          pageSize: view.pageSize ?? 25
        }),
        columns: toJsonInput(view.columns),
        sortBy: view.sortBy ?? null,
        sortDirection: view.sortDir ?? null
      }
    });
  }
}

async function seedClients() {
  for (const client of demoClients) {
    await prisma.client.upsert({
      where: { id: client.id },
      update: {
        code: client.code,
        slug: client.slug,
        name: client.name,
        status: client.status,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        billingEmail: client.billingEmail,
        requiresQc: client.requiresQc,
        defaultDueDays: client.defaultDueDays
      },
      create: {
        id: client.id,
        code: client.code,
        slug: client.slug,
        name: client.name,
        status: client.status,
        primaryContactName: client.primaryContactName,
        primaryContactEmail: client.primaryContactEmail,
        billingEmail: client.billingEmail,
        requiresQc: client.requiresQc,
        defaultDueDays: client.defaultDueDays
      }
    });

    for (const rule of client.rules) {
      await prisma.clientBusinessRule.upsert({
        where: { id: rule.id },
        update: {
          ruleType: rule.ruleType,
          name: rule.name,
          description: rule.description,
          config: toJsonInput(rule.config)
        },
        create: {
          id: rule.id,
          clientId: client.id,
          ruleType: rule.ruleType,
          name: rule.name,
          description: rule.description,
          config: toJsonInput(rule.config)
        }
      });
    }
  }

  await prisma.clientMembership.createMany({
    skipDuplicates: true,
    data: [
      { clientId: "clt_atlas_demo", userId: "usr_client_demo", label: "MCS" },
      { clientId: "clt_cascade_demo", userId: "usr_client_demo", label: "MCS" }
    ]
  });
}

async function seedContractors() {
  for (const contractor of demoContractors) {
    await prisma.contractor.upsert({
      where: { id: contractor.id },
      update: {
        userId: contractor.userId,
        companyName: contractor.companyName,
        contactName: contractor.contactName,
        email: contractor.email,
        phone: contractor.phone,
        status: contractor.status,
        city: contractor.city,
        stateCode: contractor.stateCode,
        postalCode: contractor.postalCode,
        score: contractor.score,
        ratingAverage: contractor.ratingAverage,
        ratingCount: contractor.ratingCount,
        onTimeRate: contractor.onTimeRate,
        qcPassRate: contractor.qcPassRate,
        callbackRate: contractor.callbackRate,
        averageTurnaroundHours: contractor.averageTurnaroundHours,
        maxActiveAssignments: contractor.maxActiveAssignments,
        acceptsRushOrders: contractor.acceptsRushOrders,
        acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
        isPreferred: contractor.isPreferred
      },
      create: {
        id: contractor.id,
        userId: contractor.userId,
        companyName: contractor.companyName,
        contactName: contractor.contactName,
        email: contractor.email,
        phone: contractor.phone,
        status: contractor.status,
        city: contractor.city,
        stateCode: contractor.stateCode,
        postalCode: contractor.postalCode,
        score: contractor.score,
        ratingAverage: contractor.ratingAverage,
        ratingCount: contractor.ratingCount,
        onTimeRate: contractor.onTimeRate,
        qcPassRate: contractor.qcPassRate,
        callbackRate: contractor.callbackRate,
        averageTurnaroundHours: contractor.averageTurnaroundHours,
        maxActiveAssignments: contractor.maxActiveAssignments,
        acceptsRushOrders: contractor.acceptsRushOrders,
        acceptsOccupiedProperties: contractor.acceptsOccupiedProperties,
        isPreferred: contractor.isPreferred
      }
    });

    for (const coverage of contractor.coverageAreas) {
      await prisma.contractorCoverageArea.upsert({
        where: { id: coverage.id },
        update: {
          stateCode: coverage.stateCode,
          county: coverage.county,
          postalCode: coverage.postalCode
        },
        create: {
          id: coverage.id,
          contractorId: contractor.id,
          stateCode: coverage.stateCode,
          county: coverage.county,
          postalCode: coverage.postalCode
        }
      });
    }

    for (const serviceCategory of contractor.serviceCategories) {
      await prisma.contractorServiceCategory.upsert({
        where: {
          contractorId_serviceType: {
            contractorId: contractor.id,
            serviceType: serviceCategory.serviceType
          }
        },
        update: {
          proficiency: serviceCategory.proficiency,
          isPrimary: serviceCategory.isPrimary
        },
        create: {
          id: serviceCategory.id,
          contractorId: contractor.id,
          serviceType: serviceCategory.serviceType,
          proficiency: serviceCategory.proficiency,
          isPrimary: serviceCategory.isPrimary
        }
      });
    }

    for (const document of contractor.complianceDocuments) {
      await prisma.contractorComplianceDocument.upsert({
        where: { id: document.id },
        update: {
          type: document.type,
          status: document.status,
          fileName: document.fileName,
          fileKey: document.fileKey,
          expiresAt: document.expiresAt ? new Date(document.expiresAt) : null,
          verifiedAt: document.verifiedAt ? new Date(document.verifiedAt) : null,
          notes: document.notes ?? null
        },
        create: {
          id: document.id,
          contractorId: contractor.id,
          type: document.type,
          status: document.status,
          fileName: document.fileName,
          fileKey: document.fileKey,
          expiresAt: document.expiresAt ? new Date(document.expiresAt) : null,
          verifiedAt: document.verifiedAt ? new Date(document.verifiedAt) : null,
          notes: document.notes ?? null
        }
      });
    }
  }
}

async function seedImportsAndWorkOrders() {
  for (const batch of demoImportBatches) {
    await prisma.importBatch.upsert({
      where: { id: batch.id },
      update: {
        clientId: batch.clientId,
        createdById: batch.createdById,
        source: batch.source,
        fileName: batch.fileName,
        status: batch.status,
        totalRecords: batch.totalRecords,
        successfulRecords: batch.successfulRecords,
        failedRecords: batch.failedRecords
      },
      create: {
        id: batch.id,
        clientId: batch.clientId,
        createdById: batch.createdById,
        source: batch.source,
        fileName: batch.fileName,
        status: batch.status,
        totalRecords: batch.totalRecords,
        successfulRecords: batch.successfulRecords,
        failedRecords: batch.failedRecords
      }
    });
  }

  for (const workOrder of demoWorkOrders) {
    const propertyProfile = workOrder.propertyReference
      ? propertyProfileByReference.get(workOrder.propertyReference)
      : undefined;

    await prisma.workOrder.upsert({
      where: { id: workOrder.id },
      update: {
        orderNumber: workOrder.orderNumber,
        externalRef: workOrder.externalRef,
        clientId: workOrder.clientId,
        importBatchId: workOrder.importBatchId ?? null,
        createdById: workOrder.createdById,
        importedById: workOrder.importedById,
        processorId: workOrder.processorId,
        coordinatorId: workOrder.coordinatorId ?? null,
        currentContractorId: workOrder.currentContractorId ?? null,
        address1: workOrder.address1,
        city: workOrder.city,
        stateCode: workOrder.stateCode,
        postalCode: workOrder.postalCode,
        propertyReference: workOrder.propertyReference ?? null,
        propertyType: workOrder.propertyType,
        occupancyStatus: workOrder.occupancyStatus,
        serviceType: workOrder.serviceType,
        priority: workOrder.priority,
        status: workOrder.status,
        loanNumber: propertyProfile?.loanNumber ?? null,
        etaAt: workOrder.etaAt ? new Date(workOrder.etaAt) : null,
        clientDueDate: workOrder.clientDueDate ? new Date(workOrder.clientDueDate) : null,
        contractorDueDate: workOrder.contractorDueDate ? new Date(workOrder.contractorDueDate) : null,
        estimatedAmountCents: workOrder.estimatedAmountCents ?? null,
        approvedAmountCents: workOrder.approvedAmountCents ?? null,
        invoicedAmountCents: workOrder.invoicedAmountCents ?? null,
        payoutAmountCents: workOrder.payoutAmountCents ?? null,
        instructions: workOrder.instructions ?? null,
        latestSubmissionAt: workOrder.latestSubmissionAt ? new Date(workOrder.latestSubmissionAt) : null,
        completedAt: workOrder.completedAt ? new Date(workOrder.completedAt) : null,
        finalSubmittedAt: workOrder.finalSubmittedAt ? new Date(workOrder.finalSubmittedAt) : null
      },
      create: {
        id: workOrder.id,
        orderNumber: workOrder.orderNumber,
        externalRef: workOrder.externalRef,
        clientId: workOrder.clientId,
        importBatchId: workOrder.importBatchId ?? null,
        createdById: workOrder.createdById,
        importedById: workOrder.importedById,
        processorId: workOrder.processorId,
        coordinatorId: workOrder.coordinatorId ?? null,
        currentContractorId: workOrder.currentContractorId ?? null,
        address1: workOrder.address1,
        city: workOrder.city,
        stateCode: workOrder.stateCode,
        postalCode: workOrder.postalCode,
        propertyReference: workOrder.propertyReference ?? null,
        propertyType: workOrder.propertyType,
        occupancyStatus: workOrder.occupancyStatus,
        serviceType: workOrder.serviceType,
        priority: workOrder.priority,
        status: workOrder.status,
        loanNumber: propertyProfile?.loanNumber ?? null,
        etaAt: workOrder.etaAt ? new Date(workOrder.etaAt) : null,
        clientDueDate: workOrder.clientDueDate ? new Date(workOrder.clientDueDate) : null,
        contractorDueDate: workOrder.contractorDueDate ? new Date(workOrder.contractorDueDate) : null,
        estimatedAmountCents: workOrder.estimatedAmountCents ?? null,
        approvedAmountCents: workOrder.approvedAmountCents ?? null,
        invoicedAmountCents: workOrder.invoicedAmountCents ?? null,
        payoutAmountCents: workOrder.payoutAmountCents ?? null,
        instructions: workOrder.instructions ?? null,
        latestSubmissionAt: workOrder.latestSubmissionAt ? new Date(workOrder.latestSubmissionAt) : null,
        completedAt: workOrder.completedAt ? new Date(workOrder.completedAt) : null,
        finalSubmittedAt: workOrder.finalSubmittedAt ? new Date(workOrder.finalSubmittedAt) : null
      }
    });

    for (const event of workOrder.timeline) {
      await prisma.workOrderStatusHistory.upsert({
        where: { id: event.id },
        update: {
          changedById: event.changedById,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          reason: event.reason,
          createdAt: new Date(event.createdAt)
        },
        create: {
          id: event.id,
          workOrderId: workOrder.id,
          changedById: event.changedById,
          fromStatus: event.fromStatus,
          toStatus: event.toStatus,
          reason: event.reason,
          createdAt: new Date(event.createdAt)
        }
      });
    }

    for (const note of workOrder.notes) {
      await prisma.workOrderNote.upsert({
        where: { id: note.id },
        update: {
          authorId: note.authorId,
          parentId: note.parentId ?? null,
          subject: note.subject ?? null,
          kind: note.kind ?? "NOTE",
          visibility: note.visibility,
          body: note.body,
          createdAt: new Date(note.createdAt)
        },
        create: {
          id: note.id,
          workOrderId: workOrder.id,
          authorId: note.authorId,
          parentId: note.parentId ?? null,
          subject: note.subject ?? null,
          kind: note.kind ?? "NOTE",
          visibility: note.visibility,
          body: note.body,
          createdAt: new Date(note.createdAt)
        }
      });
    }

    for (const assignment of workOrder.assignments) {
      await prisma.workOrderAssignment.upsert({
        where: { id: assignment.id },
        update: {
          contractorId: assignment.contractorId,
          assignedById: assignment.assignedById,
          sequence: assignment.sequence,
          status: assignment.status,
          assignedAt: new Date(assignment.assignedAt),
          acceptedAt: assignment.acceptedAt ? new Date(assignment.acceptedAt) : null,
          dueAt: assignment.dueAt ? new Date(assignment.dueAt) : null,
          message: assignment.message ?? null,
          reason: assignment.reason ?? null
        },
        create: {
          id: assignment.id,
          workOrderId: workOrder.id,
          contractorId: assignment.contractorId,
          assignedById: assignment.assignedById,
          sequence: assignment.sequence,
          status: assignment.status,
          assignedAt: new Date(assignment.assignedAt),
          acceptedAt: assignment.acceptedAt ? new Date(assignment.acceptedAt) : null,
          dueAt: assignment.dueAt ? new Date(assignment.dueAt) : null,
          message: assignment.message ?? null,
          reason: assignment.reason ?? null
        }
      });
    }

    for (const bid of workOrder.bids) {
      await prisma.bid.upsert({
        where: { id: bid.id },
        update: {
          contractorId: bid.contractorId,
          createdById: bid.createdById ?? null,
          reviewedById: bid.reviewedById ?? null,
          parentBidId: bid.parentBidId ?? null,
          type: bid.type,
          status: bid.status,
          internalReviewStatus: bid.internalReviewStatus,
          clientSubmissionStatus: bid.clientSubmissionStatus,
          amountCents: bid.amountCents,
          reason: bid.reason ?? null,
          internalReviewNote: bid.internalReviewNote ?? null,
          clientSubmissionNote: bid.clientSubmissionNote ?? null,
          thresholdAmountCents: bid.thresholdAmountCents ?? null,
          requiresClientApproval: bid.requiresClientApproval,
          clientReference: bid.clientReference ?? null,
          createdAt: new Date(bid.createdAt),
          submittedAt: new Date(bid.submittedAt),
          reviewedAt: bid.reviewedAt ? new Date(bid.reviewedAt) : null,
          clientSubmittedAt: bid.clientSubmittedAt ? new Date(bid.clientSubmittedAt) : null,
          clientRespondedAt: bid.clientRespondedAt ? new Date(bid.clientRespondedAt) : null
        },
        create: {
          id: bid.id,
          workOrderId: workOrder.id,
          contractorId: bid.contractorId,
          createdById: bid.createdById ?? null,
          reviewedById: bid.reviewedById ?? null,
          parentBidId: bid.parentBidId ?? null,
          type: bid.type,
          status: bid.status,
          internalReviewStatus: bid.internalReviewStatus,
          clientSubmissionStatus: bid.clientSubmissionStatus,
          amountCents: bid.amountCents,
          reason: bid.reason ?? null,
          internalReviewNote: bid.internalReviewNote ?? null,
          clientSubmissionNote: bid.clientSubmissionNote ?? null,
          thresholdAmountCents: bid.thresholdAmountCents ?? null,
          requiresClientApproval: bid.requiresClientApproval,
          clientReference: bid.clientReference ?? null,
          createdAt: new Date(bid.createdAt),
          submittedAt: new Date(bid.submittedAt),
          reviewedAt: bid.reviewedAt ? new Date(bid.reviewedAt) : null,
          clientSubmittedAt: bid.clientSubmittedAt ? new Date(bid.clientSubmittedAt) : null,
          clientRespondedAt: bid.clientRespondedAt ? new Date(bid.clientRespondedAt) : null
        }
      });

      for (const [index, lineItem] of bid.lineItems.entries()) {
        await prisma.bidLineItem.upsert({
          where: { id: lineItem.id },
          update: {
            lineCode: lineItem.lineCode,
            description: lineItem.description,
            quantity: lineItem.quantity,
            unitPriceCents: lineItem.unitPriceCents,
            totalPriceCents: lineItem.totalPriceCents,
            sortOrder: index
          },
          create: {
            id: lineItem.id,
            bidId: bid.id,
            lineCode: lineItem.lineCode,
            description: lineItem.description,
            quantity: lineItem.quantity,
            unitPriceCents: lineItem.unitPriceCents,
            totalPriceCents: lineItem.totalPriceCents,
            sortOrder: index
          }
        });
      }
    }

    for (const review of workOrder.qcReviews) {
      await prisma.qCReview.upsert({
        where: { id: review.id },
        update: {
          reviewerId: review.reviewerId,
          status: review.status,
          score: review.score ?? null,
          summary: review.summary ?? null,
          checklist: toNullableJsonInput(review.checklist)
        },
        create: {
          id: review.id,
          workOrderId: workOrder.id,
          reviewerId: review.reviewerId,
          status: review.status,
          score: review.score ?? null,
          summary: review.summary ?? null,
          checklist: toNullableJsonInput(review.checklist)
        }
      });
    }
  }
}

async function seedCaseFileData() {
  for (const service of demoWorkOrderServices) {
    await prisma.workOrderService.upsert({
      where: { id: service.id },
      update: {
        workOrderId: service.workOrderId,
        serviceType: service.serviceType,
        serviceName: service.serviceName,
        instructions: service.instructions ?? null,
        measurements: toJsonInput(service.measurements),
        quantity: service.quantity ?? null,
        unit: service.unit ?? null,
        notes: service.notes ?? null,
        status: service.status,
        bidAmountCents: service.bidAmountCents ?? null,
        clientAmountCents: service.clientAmountCents ?? null,
        contractorAmountCents: service.contractorAmountCents ?? null,
        completionState: service.completionState,
        officeResults: toJsonInput(service.officeResults),
        fieldResults: toJsonInput(service.fieldResults),
        sortOrder: service.sortOrder
      },
      create: {
        id: service.id,
        workOrderId: service.workOrderId,
        serviceType: service.serviceType,
        serviceName: service.serviceName,
        instructions: service.instructions ?? null,
        measurements: toJsonInput(service.measurements),
        quantity: service.quantity ?? null,
        unit: service.unit ?? null,
        notes: service.notes ?? null,
        status: service.status,
        bidAmountCents: service.bidAmountCents ?? null,
        clientAmountCents: service.clientAmountCents ?? null,
        contractorAmountCents: service.contractorAmountCents ?? null,
        completionState: service.completionState,
        officeResults: toJsonInput(service.officeResults),
        fieldResults: toJsonInput(service.fieldResults),
        sortOrder: service.sortOrder
      }
    });

    for (const requirement of service.requiredPhotoChecklist) {
      await prisma.workOrderServicePhotoRequirement.upsert({
        where: { id: requirement.id },
        update: {
          stage: requirement.stage,
          label: requirement.label,
          required: requirement.required,
          minCount: requirement.minCount,
          sortOrder: requirement.sortOrder
        },
        create: {
          id: requirement.id,
          serviceId: service.id,
          stage: requirement.stage,
          label: requirement.label,
          required: requirement.required,
          minCount: requirement.minCount,
          sortOrder: requirement.sortOrder
        }
      });
    }
  }

  for (const task of demoWorkOrderTasks) {
    await prisma.workOrderTask.upsert({
      where: { id: task.id },
      update: {
        workOrderId: task.workOrderId,
        createdById: task.createdById,
        assignedToId: task.assignedToId ?? null,
        title: task.title,
        description: task.description ?? null,
        status: task.status,
        priority: task.priority,
        dueAt: task.dueAt ? new Date(task.dueAt) : null,
        completedAt: task.completedAt ? new Date(task.completedAt) : null,
        createdAt: new Date(task.createdAt)
      },
      create: {
        id: task.id,
        workOrderId: task.workOrderId,
        createdById: task.createdById,
        assignedToId: task.assignedToId ?? null,
        title: task.title,
        description: task.description ?? null,
        status: task.status,
        priority: task.priority,
        dueAt: task.dueAt ? new Date(task.dueAt) : null,
        completedAt: task.completedAt ? new Date(task.completedAt) : null,
        createdAt: new Date(task.createdAt)
      }
    });
  }

  for (const document of demoWorkOrderDocuments) {
    await prisma.workOrderDocument.upsert({
      where: { id: document.id },
      update: {
        workOrderId: document.workOrderId,
        serviceId: document.serviceId ?? null,
        uploadedById: document.uploadedById,
        category: document.category,
        visibility: document.visibility,
        label: document.label ?? null,
        fileName: document.fileName,
        fileKey: document.fileKey,
        fileType: document.fileType ?? null,
        fileSize: document.fileSize ?? null,
        createdAt: new Date(document.createdAt)
      },
      create: {
        id: document.id,
        workOrderId: document.workOrderId,
        serviceId: document.serviceId ?? null,
        uploadedById: document.uploadedById,
        category: document.category,
        visibility: document.visibility,
        label: document.label ?? null,
        fileName: document.fileName,
        fileKey: document.fileKey,
        fileType: document.fileType ?? null,
        fileSize: document.fileSize ?? null,
        createdAt: new Date(document.createdAt)
      }
    });
  }

  for (const syncLog of demoClientSyncLogs) {
    await prisma.clientSyncLog.upsert({
      where: { id: syncLog.id },
      update: {
        workOrderId: syncLog.workOrderId,
        initiatedById: syncLog.initiatedById ?? null,
        type: syncLog.type,
        status: syncLog.status,
        requestSummary: toNullableJsonInput(syncLog.requestSummary),
        responseSummary: toNullableJsonInput(syncLog.responseSummary),
        exportReference: syncLog.exportReference ?? null,
        attemptedAt: new Date(syncLog.attemptedAt),
        completedAt: syncLog.completedAt ? new Date(syncLog.completedAt) : null,
        errorSummary: syncLog.errorSummary ?? null
      },
      create: {
        id: syncLog.id,
        workOrderId: syncLog.workOrderId,
        initiatedById: syncLog.initiatedById ?? null,
        type: syncLog.type,
        status: syncLog.status,
        requestSummary: toNullableJsonInput(syncLog.requestSummary),
        responseSummary: toNullableJsonInput(syncLog.responseSummary),
        exportReference: syncLog.exportReference ?? null,
        attemptedAt: new Date(syncLog.attemptedAt),
        completedAt: syncLog.completedAt ? new Date(syncLog.completedAt) : null,
        errorSummary: syncLog.errorSummary ?? null
      }
    });
  }

  for (const event of demoPropertyHistoryEvents) {
    await prisma.propertyHistoryEvent.upsert({
      where: { id: event.id },
      update: {
        workOrderId: event.workOrderId ?? null,
        propertyReference: event.propertyReference,
        referenceNumber: event.referenceNumber ?? null,
        eventType: event.eventType,
        serviceType: event.serviceType ?? null,
        status: event.status ?? null,
        contractorId: event.contractorId ?? null,
        summary: event.summary,
        note: event.note ?? null,
        createdAt: new Date(event.createdAt)
      },
      create: {
        id: event.id,
        workOrderId: event.workOrderId ?? null,
        propertyReference: event.propertyReference,
        referenceNumber: event.referenceNumber ?? null,
        eventType: event.eventType,
        serviceType: event.serviceType ?? null,
        status: event.status ?? null,
        contractorId: event.contractorId ?? null,
        summary: event.summary,
        note: event.note ?? null,
        createdAt: new Date(event.createdAt)
      }
    });
  }

  for (const invoice of demoInvoices) {
    await prisma.invoice.upsert({
      where: { id: invoice.id },
      update: {
        workOrderId: invoice.workOrderId,
        clientId: invoice.clientId,
        createdById: invoice.createdById ?? null,
        invoiceNumber: invoice.invoiceNumber ?? null,
        status: invoice.status,
        subtotalCents: invoice.subtotalCents,
        feesCents: invoice.feesCents,
        deductionAmountCents: invoice.deductionAmountCents,
        totalCents: invoice.totalCents,
        notes: invoice.notes ?? null,
        submittedAt: invoice.submittedAt ? new Date(invoice.submittedAt) : null,
        dueAt: invoice.dueAt ? new Date(invoice.dueAt) : null,
        paidAt: invoice.paidAt ? new Date(invoice.paidAt) : null
      },
      create: {
        id: invoice.id,
        workOrderId: invoice.workOrderId,
        clientId: invoice.clientId,
        createdById: invoice.createdById ?? null,
        invoiceNumber: invoice.invoiceNumber ?? null,
        status: invoice.status,
        subtotalCents: invoice.subtotalCents,
        feesCents: invoice.feesCents,
        deductionAmountCents: invoice.deductionAmountCents,
        totalCents: invoice.totalCents,
        notes: invoice.notes ?? null,
        submittedAt: invoice.submittedAt ? new Date(invoice.submittedAt) : null,
        dueAt: invoice.dueAt ? new Date(invoice.dueAt) : null,
        paidAt: invoice.paidAt ? new Date(invoice.paidAt) : null
      }
    });
  }
}

async function seedArtifacts() {
  for (const attachment of demoAttachments) {
    await prisma.attachment.upsert({
      where: { id: attachment.id },
      update: {
        workOrderId: attachment.workOrderId,
        noteId: attachment.noteId ?? null,
        uploadedById: attachment.uploadedById,
        category: attachment.category,
        fileName: attachment.fileName,
        fileKey: attachment.fileKey,
        fileType: attachment.fileType ?? null,
        fileSize: attachment.fileSize ?? null,
        createdAt: new Date(attachment.createdAt)
      },
      create: {
        id: attachment.id,
        workOrderId: attachment.workOrderId,
        noteId: attachment.noteId ?? null,
        uploadedById: attachment.uploadedById,
        category: attachment.category,
        fileName: attachment.fileName,
        fileKey: attachment.fileKey,
        fileType: attachment.fileType ?? null,
        fileSize: attachment.fileSize ?? null,
        createdAt: new Date(attachment.createdAt)
      }
    });
  }

  for (const photo of demoPhotos) {
    await prisma.photo.upsert({
      where: { id: photo.id },
      update: {
        workOrderId: photo.workOrderId,
        serviceId: photo.serviceId ?? null,
        contractorId: photo.contractorId ?? null,
        uploadedById: photo.uploadedById ?? null,
        category: photo.category,
        stage: photo.stage ?? null,
        label: photo.label ?? null,
        isLabeled: photo.isLabeled ?? false,
        fileName: photo.fileName,
        fileKey: photo.fileKey,
        caption: photo.caption ?? null,
        takenAt: photo.takenAt ? new Date(photo.takenAt) : null,
        metadata: toNullableJsonInput(photo.metadata),
        movedAt: null,
        createdAt: new Date(photo.createdAt)
      },
      create: {
        id: photo.id,
        workOrderId: photo.workOrderId,
        serviceId: photo.serviceId ?? null,
        contractorId: photo.contractorId ?? null,
        uploadedById: photo.uploadedById ?? null,
        category: photo.category,
        stage: photo.stage ?? null,
        label: photo.label ?? null,
        isLabeled: photo.isLabeled ?? false,
        fileName: photo.fileName,
        fileKey: photo.fileKey,
        caption: photo.caption ?? null,
        takenAt: photo.takenAt ? new Date(photo.takenAt) : null,
        metadata: toNullableJsonInput(photo.metadata),
        movedAt: null,
        createdAt: new Date(photo.createdAt)
      }
    });
  }

  for (const billing of demoBillingRecords) {
    await prisma.billingRecord.upsert({
      where: { id: billing.id },
      update: {
        clientId: billing.clientId,
        workOrderId: billing.workOrderId,
        createdById: billing.createdById ?? null,
        invoiceNumber: billing.invoiceNumber ?? null,
        status: billing.status,
        subtotalCents: billing.subtotalCents,
        feesCents: billing.feesCents,
        deductionAmountCents: billing.deductionAmountCents,
        totalCents: billing.totalCents,
        notes: billing.notes ?? null,
        billedAt: billing.billedAt ? new Date(billing.billedAt) : null,
        dueAt: billing.dueAt ? new Date(billing.dueAt) : null,
        paidAt: billing.paidAt ? new Date(billing.paidAt) : null
      },
      create: {
        id: billing.id,
        clientId: billing.clientId,
        workOrderId: billing.workOrderId,
        createdById: billing.createdById ?? null,
        invoiceNumber: billing.invoiceNumber ?? null,
        status: billing.status,
        subtotalCents: billing.subtotalCents,
        feesCents: billing.feesCents,
        deductionAmountCents: billing.deductionAmountCents,
        totalCents: billing.totalCents,
        notes: billing.notes ?? null,
        billedAt: billing.billedAt ? new Date(billing.billedAt) : null,
        dueAt: billing.dueAt ? new Date(billing.dueAt) : null,
        paidAt: billing.paidAt ? new Date(billing.paidAt) : null
      }
    });
  }

  for (const payout of demoPayouts) {
    await prisma.contractorPayout.upsert({
      where: { id: payout.id },
      update: {
        workOrderId: payout.workOrderId,
        contractorId: payout.contractorId,
        createdById: payout.createdById ?? null,
        status: payout.status,
        grossAmountCents: payout.grossAmountCents ?? null,
        deductionAmountCents: payout.deductionAmountCents,
        amountCents: payout.amountCents,
        referenceNumber: payout.referenceNumber ?? null,
        notes: payout.notes ?? null,
        approvedAt: payout.approvedAt ? new Date(payout.approvedAt) : null,
        scheduledAt: payout.scheduledAt ? new Date(payout.scheduledAt) : null,
        paidAt: payout.paidAt ? new Date(payout.paidAt) : null
      },
      create: {
        id: payout.id,
        workOrderId: payout.workOrderId,
        contractorId: payout.contractorId,
        createdById: payout.createdById ?? null,
        status: payout.status,
        grossAmountCents: payout.grossAmountCents ?? null,
        deductionAmountCents: payout.deductionAmountCents,
        amountCents: payout.amountCents,
        referenceNumber: payout.referenceNumber ?? null,
        notes: payout.notes ?? null,
        approvedAt: payout.approvedAt ? new Date(payout.approvedAt) : null,
        scheduledAt: payout.scheduledAt ? new Date(payout.scheduledAt) : null,
        paidAt: payout.paidAt ? new Date(payout.paidAt) : null
      }
    });
  }

  for (const notification of demoNotifications) {
    await prisma.notification.upsert({
      where: { id: notification.id },
      update: {
        userId: notification.userId,
        workOrderId: notification.workOrderId ?? null,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        channel: notification.channel,
        status: notification.status
      },
      create: {
        id: notification.id,
        userId: notification.userId,
        workOrderId: notification.workOrderId ?? null,
        type: notification.type,
        title: notification.title,
        body: notification.body,
        channel: notification.channel,
        status: notification.status
      }
    });
  }

  for (const audit of demoAuditLogs) {
    await prisma.auditLog.upsert({
      where: { id: audit.id },
      update: {
        actorId: audit.actorId ?? null,
        workOrderId: audit.workOrderId ?? null,
        entityType: audit.entityType,
        entityId: audit.entityId,
        action: audit.action,
        summary: audit.summary,
        metadata: toNullableJsonInput(audit.metadata),
        createdAt: new Date(audit.createdAt)
      },
      create: {
        id: audit.id,
        actorId: audit.actorId ?? null,
        workOrderId: audit.workOrderId ?? null,
        entityType: audit.entityType,
        entityId: audit.entityId,
        action: audit.action,
        summary: audit.summary,
        metadata: toNullableJsonInput(audit.metadata),
        createdAt: new Date(audit.createdAt)
      }
    });
  }
}

async function main() {
  await seedRolesAndPermissions();
  await seedUsers();
  await seedWorkOrderSavedViews();
  await seedClients();
  await seedContractors();
  await seedImportsAndWorkOrders();
  await seedCaseFileData();
  await seedArtifacts();
}

main()
  .then(async () => {
    await prisma.$disconnect();
  })
  .catch(async (error) => {
    console.error(error);
    await prisma.$disconnect();
    process.exit(1);
  });
