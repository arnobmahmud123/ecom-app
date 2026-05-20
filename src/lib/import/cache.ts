import crypto from "node:crypto";

import type { ImportSource } from "@prisma/client";

import { prisma } from "@/lib/prisma";

export async function getCachedSource(url: string) {
  const cached = await prisma.sourceCache.findUnique({
    where: {
      url,
    },
  });

  if (!cached || !cached.expiresAt || cached.expiresAt < new Date()) {
    return null;
  }

  return cached;
}

export async function cacheSourcePayload({
  source,
  url,
  payload,
  etag,
  lastModified,
  ttlHours = 12,
}: {
  source: ImportSource;
  url: string;
  payload: unknown;
  etag?: string | null;
  lastModified?: string | null;
  ttlHours?: number;
}) {
  const contentHash = crypto.createHash("sha256").update(JSON.stringify(payload)).digest("hex");
  const expiresAt = new Date(Date.now() + ttlHours * 60 * 60 * 1000);

  return prisma.sourceCache.upsert({
    where: { url },
    update: {
      source,
      payload: payload as object,
      etag,
      lastModified,
      contentHash,
      fetchedAt: new Date(),
      expiresAt,
    },
    create: {
      source,
      url,
      payload: payload as object,
      etag,
      lastModified,
      contentHash,
      fetchedAt: new Date(),
      expiresAt,
    },
  });
}
