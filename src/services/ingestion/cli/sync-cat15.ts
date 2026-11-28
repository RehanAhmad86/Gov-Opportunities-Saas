import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { connectToDatabase } from "@/lib/db/mongodb";
import { runCategory15Sync } from "@/services/ingestion/connectors/cat-15/run-cat15-sync";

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
    if (!process.env[key]) process.env[key] = val;
  }
}

function parseArg(prefix: string): string | undefined {
  const arg = process.argv.find((a) => a.startsWith(prefix));
  return arg ? arg.slice(prefix.length) : undefined;
}

async function main() {
  loadEnvLocal();
  await connectToDatabase();

  const dryRun = process.argv.includes("--dry-run");
  const sourceFilter = parseArg("--source=");
  const batchArg = parseArg("--batch=");
  const batchFilter = batchArg ? (Number(batchArg) as 1 | 2 | 3 | 4) : undefined;

  console.log(
    `[sync-cat15] Starting sync (dryRun=${dryRun}, batch=${batchFilter ?? "all"}, source=${sourceFilter ?? "all"})`
  );

  const results = await runCategory15Sync({
    dryRun,
    sourceFilter,
    batchFilter,
  });

  console.log(JSON.stringify(results, null, 2));

  const hasFailures = results.some(
    (r) => r.status === "failed" || r.quarantinedCount > 0
  );
  if (hasFailures) {
    process.exitCode = 1;
  }
}

main()
  .then(() => {
    process.exit(process.exitCode ?? 0);
  })
  .catch((err) => {
    console.error("[sync-cat15] Fatal error:", err);
    process.exit(1);
  });
