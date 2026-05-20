import { NextRequest, NextResponse } from "next/server";

import { searchPublishedMedicineCatalog } from "@/lib/catalog/search";
import { catalogSearchSchema } from "@/lib/validators/catalog";

export async function GET(req: NextRequest) {
  const params = Object.fromEntries(req.nextUrl.searchParams.entries());
  const parsed = catalogSearchSchema.safeParse(params);

  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const result = await searchPublishedMedicineCatalog(parsed.data);
  return NextResponse.json(result);
}
