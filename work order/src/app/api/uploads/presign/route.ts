import { PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { z } from "zod";
import { NextResponse } from "next/server";

import { env, isDemoModeEnabled } from "@/lib/env";
import { s3 } from "@/lib/storage";
import { requireApiPermission } from "@/server/api-auth";
import { handleApiError } from "@/server/api-response";

const presignSchema = z.object({
  fileName: z.string().min(3),
  contentType: z.string().min(3),
  workOrderId: z.string().min(3)
});

export async function POST(request: Request) {
  try {
    const guard = await requireApiPermission("attachments.manage");

    if ("error" in guard) {
      return guard.error;
    }

    const payload = presignSchema.parse(await request.json());
    const key = `work-orders/${payload.workOrderId}/${crypto.randomUUID()}-${payload.fileName}`;

    if (isDemoModeEnabled()) {
      return NextResponse.json({
        message: "Generated demo presign payload.",
        data: {
          key,
          url: `${env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000"}/api/mock-upload/${key}`
        }
      });
    }

    const command = new PutObjectCommand({
      Bucket: env.S3_BUCKET,
      Key: key,
      ContentType: payload.contentType
    });

    const url = await getSignedUrl(s3, command, { expiresIn: 60 * 10 });

    return NextResponse.json({ data: { key, url } });
  } catch (error) {
    return handleApiError(error);
  }
}
