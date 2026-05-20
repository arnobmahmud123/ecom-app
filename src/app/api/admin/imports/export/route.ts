import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import * as XLSX from "xlsx";

import { requireAdmin } from "@/lib/auth/guards";
import {
  allBangladeshSources,
  bangladeshSourceLabels,
} from "@/lib/import/bangladesh-sources";
import { getBangladeshSourceDrilldown } from "@/server/queries";

const exportQuerySchema = z.object({
  source: z.enum(allBangladeshSources),
  type: z.enum(["products", "staging", "jobs"]),
  format: z.enum(["csv", "xlsx"]).default("csv"),
});

function escapeCsvCell(value: unknown) {
  const normalized = String(value ?? "");
  if (!/[",\n]/.test(normalized)) return normalized;
  return `"${normalized.replace(/"/g, '""')}"`;
}

function toCsv(rows: Array<Record<string, unknown>>) {
  if (!rows.length) return "";

  const headers = Object.keys(rows[0]);
  const lines = [
    headers.join(","),
    ...rows.map((row) => headers.map((header) => escapeCsvCell(row[header])).join(",")),
  ];

  return lines.join("\n");
}

export async function GET(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = exportQuerySchema.safeParse({
    source: req.nextUrl.searchParams.get("source"),
    type: req.nextUrl.searchParams.get("type"),
    format: req.nextUrl.searchParams.get("format") ?? "csv",
  });

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const { source, type, format } = parsed.data;
  const drilldown = await getBangladeshSourceDrilldown(source, {
    productTake: 5000,
    stagingTake: 5000,
    jobTake: 500,
  });

  const rows =
    type === "products"
      ? drilldown.products.map((row) => ({
          source: drilldown.label,
          productName: row.name,
          slug: row.slug,
          sku: row.sku,
          genericName: row.genericName,
          companyName: row.companyName,
          categoryName: row.categoryName,
          strength: row.strength ?? "",
          dosageForm: row.dosageForm ?? "",
          salePrice: row.salePrice,
          mrp: row.mrp,
          stock: row.stock,
          reviewStatus: row.contentReviewStatus,
          isActive: row.isActive ? "Yes" : "No",
          lastSyncedAt: row.lastSyncedAt.toISOString(),
          sourceUrl: row.sourceUrl ?? "",
        }))
      : type === "staging"
        ? drilldown.stagingHistory.map((row) => ({
            source: drilldown.label,
            brandName: row.brandName ?? "",
            genericName: row.genericName ?? "",
            companyName: row.companyName ?? "",
            status: row.status,
            createdAt: row.createdAt.toISOString(),
            reviewedAt: row.reviewedAt?.toISOString() ?? "",
            reviewNotes: row.reviewNotes ?? "",
            importedProductId: row.importedProductId ?? "",
            sourceUrl: row.sourceUrl,
          }))
        : drilldown.jobHistory.map((row) => ({
            source: drilldown.label,
            status: row.status,
            createdAt: row.createdAt.toISOString(),
            startedAt: row.startedAt?.toISOString() ?? "",
            finishedAt: row.finishedAt?.toISOString() ?? "",
            totalRecords: row.totalRecords,
            processed: row.processed,
            imported: row.imported,
            updated: row.updated,
            skipped: row.skipped,
            errors: row.errors,
            errorSummary: row.errorSummary ?? "",
          }));

  const dateToken = new Date().toISOString().slice(0, 10);

  if (format === "xlsx") {
    const workbook = XLSX.utils.book_new();
    const worksheet = XLSX.utils.json_to_sheet(rows);
    XLSX.utils.book_append_sheet(workbook, worksheet, type.toUpperCase());
    const output = XLSX.write(workbook, { bookType: "xlsx", type: "buffer" });

    return new NextResponse(output as BodyInit, {
      headers: {
        "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        "Content-Disposition": `attachment; filename="${source.toLowerCase()}-${type}-${dateToken}.xlsx"`,
        "X-Export-Source": bangladeshSourceLabels[source],
      },
    });
  }

  const csv = toCsv(rows);

  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="${source.toLowerCase()}-${type}-${dateToken}.csv"`,
      "X-Export-Source": bangladeshSourceLabels[source],
    },
  });
}
