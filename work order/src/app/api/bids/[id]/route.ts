import { NextResponse } from "next/server";

import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";
import { getBidDetailForView } from "@/server/bids";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const guard = await requireApiPermission("bids.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const { id } = await params;
    const bid = await getBidDetailForView(id, guard.session.user);

    if (!bid) {
      return NextResponse.json({ message: "Bid not found." }, { status: 404 });
    }

    return NextResponse.json({ data: bid });
  } catch (error) {
    return handleApiError(error);
  }
}
