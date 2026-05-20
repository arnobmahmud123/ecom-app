import { spawn } from "node:child_process";
import path from "node:path";

import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { requireAdmin } from "@/lib/auth/guards";
import {
  bangladeshSourceLabels,
  focusedBangladeshSources,
} from "@/lib/import/bangladesh-sources";

export const runtime = "nodejs";

const sourceActionSchema = z.object({
  source: z.enum(focusedBangladeshSources),
  action: z.enum(["POSTIMPORT", "IMPORT", "REVIEW_QUEUE", "ACTIVATE"]),
});

function buildCommandForAction(source: (typeof focusedBangladeshSources)[number], action: z.infer<typeof sourceActionSchema>["action"]) {
  const root = process.cwd();

  switch (action) {
    case "POSTIMPORT":
      return {
        scriptPath: path.join(root, "scripts/postimport-bangladesh.ts"),
        args: [`--sources=${source.toLowerCase()}`, "--limit=5000", "--batchSize=3", "--delayMs=300"],
      };
    case "IMPORT":
      return {
        scriptPath: path.join(root, "scripts/import-bangladesh-medicines.ts"),
        args: [`--sources=${source.toLowerCase()}`, "--limit=5000", "--batchSize=3", "--delayMs=300"],
      };
    case "REVIEW_QUEUE":
      return {
        scriptPath: path.join(root, "scripts/build-indications-review-queue.ts"),
        args: [`--sources=${source.toLowerCase()}`],
      };
    case "ACTIVATE":
      return {
        scriptPath: path.join(root, "scripts/activate-bangladesh-products.ts"),
        args: [`--sources=${source.toLowerCase()}`, "--limit=5000"],
      };
  }
}

export async function POST(req: NextRequest) {
  const guard = await requireAdmin();
  if (guard.error) return guard.error;

  const parsed = sourceActionSchema.safeParse(await req.json());
  if (!parsed.success) {
    return NextResponse.json({ message: "Validation failed", issues: parsed.error.issues }, { status: 400 });
  }

  const { source, action } = parsed.data;
  const command = buildCommandForAction(source, action);

  const child = spawn(process.execPath, ["--import", "tsx", command.scriptPath, ...command.args], {
    cwd: process.cwd(),
    env: process.env,
    detached: true,
    stdio: "ignore",
  });

  child.unref();

  return NextResponse.json(
    {
      queued: true,
      source,
      label: bangladeshSourceLabels[source],
      action,
      message: `${action} queued for ${bangladeshSourceLabels[source]}.`,
    },
    { status: 202 },
  );
}
