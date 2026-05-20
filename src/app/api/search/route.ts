import { NextRequest, NextResponse } from "next/server";

import { searchPublishedMedicineCatalog } from "@/lib/catalog/search";
import { prisma } from "@/lib/prisma";

export async function GET(req: NextRequest) {
  const q = req.nextUrl.searchParams.get("q")?.trim() ?? "";

  if (q.length < 2) {
    return NextResponse.json({ results: [] });
  }

  const [legacyResults, catalogResults] = await Promise.all([
    prisma.product.findMany({
      where: {
        isActive: true,
        OR: [
          { name: { contains: q, mode: "insensitive" } },
          { strength: { contains: q, mode: "insensitive" } },
          { dosageForm: { contains: q, mode: "insensitive" } },
          { searchKeywords: { contains: q, mode: "insensitive" } },
          { company: { name: { contains: q, mode: "insensitive" } } },
          { generic: { name: { contains: q, mode: "insensitive" } } },
          { brand: { name: { contains: q, mode: "insensitive" } } },
        ],
      },
      include: {
        generic: true,
        company: true,
        brand: true,
      },
      take: 20,
      orderBy: {
        updatedAt: "desc",
      },
    }),
    searchPublishedMedicineCatalog({
      q,
      page: 1,
      pageSize: 20,
    }),
  ]);

  const results = [
    ...legacyResults.map((item) => ({
      id: item.id,
      name: item.name,
      slug: item.slug,
      generic: item.generic.name,
      company: item.company.name,
      dosageForm: item.dosageForm,
      strength: item.strength,
      salePrice: item.salePrice,
      prescriptionRequired: item.prescriptionRequired,
      referenceOnly: false,
    })),
    ...catalogResults.items
      .filter((item) => !legacyResults.some((legacy) => legacy.id === item.legacyProductId || legacy.slug === item.slug))
      .map((item) => ({
        id: item.legacyProductId ?? item.id,
        name: item.canonicalName,
        slug: item.slug,
        generic: item.generic.name,
        company: item.manufacturer.name,
        dosageForm: item.dosageForm,
        strength: item.strength,
        salePrice: item.price?.salePrice ?? null,
        prescriptionRequired: item.prescriptionRequired,
        referenceOnly: !item.legacyProductId,
      })),
  ].slice(0, 20);

  return NextResponse.json({
    results,
  });
}
