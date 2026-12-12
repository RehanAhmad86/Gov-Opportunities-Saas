import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { runCategory01Sync } from "@/services/ingestion/connectors/cat-01/run-cat01-sync";

function loadEnvLocal(): void {
  const envPath = path.resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;

  const content = readFileSync(envPath, "utf8");
  for (const rawLine of content.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    const eqIndex = line.indexOf("=");
    if (eqIndex <= 0) continue;
    const key = line.slice(0, eqIndex).trim();
    const val = line.slice(eqIndex + 1).trim();
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

async function main(): Promise<void> {
  loadEnvLocal();

  const args = process.argv.slice(2);
  const dryRun = args.includes("--dry-run");
  const sourceArg = args.find((a) => a.startsWith("--source="));
  const sourceFilter = sourceArg ? sourceArg.slice("--source=".length) : undefined;
  const batchArg = args.find((a) => a.startsWith("--batch="));
  const batchRaw = batchArg ? Number(batchArg.slice("--batch=".length)) : undefined;
  const batchFilter =
    batchRaw === 1 || batchRaw === 2 || batchRaw === 3 || batchRaw === 4
      ? batchRaw
      : undefined;

  console.log(
    `[sync-cat01] Starting sync (dryRun=${dryRun}, batch=${batchFilter ?? "all"}, source=${sourceFilter ?? "all"})`
  );

  await connectToDatabase();
  const results = await runCategory01Sync({
    dryRun,
    sourceFilter,
    batchFilter,
  });

  console.log(JSON.stringify(results, null, 2));

  const hasFailure = results.some((r) => r.status === "failed");
  await mongoose.disconnect();
  process.exit(hasFailure ? 1 : 0);
}

main().catch(async (err) => {
  console.error("[sync-cat01] Fatal error:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
