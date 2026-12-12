import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { connectToDatabase } from "@/lib/db/mongodb";
import { runCategory02Sync } from "@/services/ingestion/connectors/cat-02/run-cat02-sync";

function loadEnvLocal() {
  const envPath = resolve(process.cwd(), ".env.local");
  if (!existsSync(envPath)) return;
  const content = readFileSync(envPath, "utf8");
  for (const line of content.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eqIdx = trimmed.indexOf("=");
    if (eqIdx === -1) continue;
    const key = trimmed.slice(0, eqIdx).trim();
    let val = trimmed.slice(eqIdx + 1).trim();
    if (
      (val.startsWith('"') && val.endsWith('"')) ||
      (val.startsWith("'") && val.endsWith("'"))
    ) {
      val = val.slice(1, -1);
    }
    if (!process.env[key]) {
      process.env[key] = val;
    }
  }
}

function parseArg(prefix: string): string | undefined {
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

async function main() {
  loadEnvLocal();
  const dryRun = process.argv.includes("--dry-run");
  const sourceFilter = parseArg("--source=");
  const batchRaw = parseArg("--batch=");
  const batchNum = batchRaw ? Number(batchRaw) : undefined;
  const batchFilter =
    batchNum === 1 || batchNum === 2 || batchNum === 3 || batchNum === 4
      ? batchNum
      : undefined;

  console.log(
    `[sync-cat02] Starting sync (dryRun=${dryRun}, batch=${batchFilter ?? "all"}, source=${sourceFilter ?? "all"})`
  );

  await connectToDatabase();
  const results = await runCategory02Sync({
    dryRun,
    sourceFilter,
    batchFilter,
  });

  console.log(JSON.stringify(results, null, 2));

  const hasFailures = results.some((r) => r.status === "failed");
  process.exit(hasFailures ? 1 : 0);
}

main().catch((err) => {
  console.error("[sync-cat02] Fatal error:", err);
  process.exit(1);
});
