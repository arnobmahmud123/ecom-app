import { S3Client } from "@aws-sdk/client-s3";

import { env } from "@/lib/env";

const globalForS3 = globalThis as unknown as {
  s3?: S3Client;
};

export const s3 =
  globalForS3.s3 ??
  new S3Client({
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION ?? "us-east-1",
    forcePathStyle: true,
    credentials:
      env.S3_ACCESS_KEY_ID && env.S3_SECRET_ACCESS_KEY
        ? {
            accessKeyId: env.S3_ACCESS_KEY_ID,
            secretAccessKey: env.S3_SECRET_ACCESS_KEY
          }
        : undefined
  });

if (process.env.NODE_ENV !== "production") {
  globalForS3.s3 = s3;
}
