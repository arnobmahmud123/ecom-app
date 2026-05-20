import { spawn } from "node:child_process";
import path from "node:path";

import { focusedBangladeshSources } from "@/lib/import/bangladesh-sources";

function parseArgs() {
  return process.argv.slice(2).reduce(
    (acc, arg) => {
      if (!arg.startsWith("--")) return acc;
      const [key, rawValue] = arg.slice(2).split("=");
      acc[key] = rawValue ?? "true";
      return acc;
    },
    {} as Record<string, string>,
  );
}

function buildFlags(flags: Record<string, string | undefined>) {
  return Object.entries(flags)
    .filter(([, value]) => value && value.length > 0)
    .map(([key, value]) => `--${key}=${value}`);
}

async function runStep(label: string, scriptPath: string, args: string[]) {
  await new Promise<void>((resolve, reject) => {
    const child = spawn(process.execPath, ["--import", "tsx", scriptPath, ...args], {
      cwd: process.cwd(),
      env: process.env,
      stdio: "inherit",
    });

    child.on("error", reject);
    child.on("close", (code) => {
      if (code === 0) {
        resolve();
        return;
      }

      reject(new Error(`${label} failed with exit code ${code ?? 1}`));
    });
  });
}

async function main() {
  const args = parseArgs();
  const sources = (args.sources ?? focusedBangladeshSources.join(","))
    .split(",")
    .map((value) => value.trim().toUpperCase())
    .filter(Boolean)
    .join(",");
  const limit = args.limit ?? "1000";
  const batchSize = args.batchSize ?? "3";
  const delayMs = args.delayMs ?? "300";

  const root = process.cwd();
  const importScript = path.join(root, "scripts/import-bangladesh-medicines.ts");

  console.log(`Starting Bangladesh staged publish pipeline for ${sources}.`);

  await runStep(
    "Bangladesh staged import",
    importScript,
    buildFlags({
      sources,
      limit,
      batchSize,
      delayMs,
      approveAll: "true",
      publishApproved: "true",
    }),
  );

  console.log("Bangladesh staged publish pipeline completed.");
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
