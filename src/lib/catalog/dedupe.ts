import type { MedicineCatalog, PrismaClient } from "@prisma/client";
import type { Prisma } from "@prisma/client";

import { buildMedicineDuplicateKey, type MedicineIdentityInput, makeNormalizedIdentity } from "@/lib/catalog/normalize";

type PrismaLike = PrismaClient | Prisma.TransactionClient;

export function buildDuplicateCandidatePayload(input: MedicineIdentityInput) {
  return makeNormalizedIdentity(input);
}

export async function findCatalogDuplicate(prisma: PrismaLike, input: MedicineIdentityInput | string) {
  const duplicateKey = typeof input === "string" ? input : buildMedicineDuplicateKey(input);
  if (!duplicateKey) return null;

  return prisma.medicineCatalog.findUnique({
    where: {
      duplicateKey,
    },
    include: {
      manufacturer: true,
      generic: true,
      brand: true,
      images: {
        orderBy: [{ isPrimary: "desc" }, { createdAt: "asc" }],
        take: 2,
      },
      price: true,
      inventory: true,
    },
  });
}

export function summarizeCatalogChanges(
  existing: Pick<MedicineCatalog, "description" | "indications" | "pharmacology" | "dosageAdministration" | "contraindications" | "interactions" | "pregnancyLactation" | "precautionsWarnings" | "therapeuticClass" | "storageConditions" | "packSize" | "prescriptionRequired" | "strength" | "dosageForm" | "canonicalName">,
  incoming: {
    canonicalName: string;
    strength?: string | null;
    dosageForm?: string | null;
    packSize?: string | null;
    description?: string | null;
    indications?: string | null;
    pharmacology?: string | null;
    dosageAdministration?: string | null;
    contraindications?: string | null;
    interactions?: string | null;
    pregnancyLactation?: string | null;
    precautionsWarnings?: string | null;
    therapeuticClass?: string | null;
    storageConditions?: string | null;
    prescriptionRequired: boolean;
  },
) {
  const changedFields = [
    "canonicalName",
    "strength",
    "dosageForm",
    "packSize",
    "description",
    "indications",
    "pharmacology",
    "dosageAdministration",
    "contraindications",
    "interactions",
    "pregnancyLactation",
    "precautionsWarnings",
    "therapeuticClass",
    "storageConditions",
    "prescriptionRequired",
  ].filter((field) => {
    const previous = String(existing[field as keyof typeof existing] ?? "").trim();
    const next = String(incoming[field as keyof typeof incoming] ?? "").trim();
    return previous !== next;
  });

  return changedFields.length ? changedFields : null;
}
