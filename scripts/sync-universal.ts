import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { runUniversalCatchAllSweep } from "../src/services/ingestion/connectors/universal/universal-grants-sweep.adapter";

function loadEnvFile(filename: string) {
  const envPath = resolve(process.cwd(), filename);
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

function parseIntArg(prefix: string): number | undefined {
  const found = process.argv.find((a) => a.startsWith(prefix));
  if (!found) return undefined;
  const num = Number(found.slice(prefix.length));
  return Number.isFinite(num) && num > 0 ? Math.floor(num) : undefined;
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  loadEnvFile(".env.production");

  const dryRun = process.argv.includes("--dry-run");
  const maxNewGrantsGov = parseIntArg("--max-grantsgov=") ?? 1000;
  const maxNewSamAln = parseIntArg("--max-sam-aln=") ?? 1500;

  console.log(
    `[sync-universal] Starting universal Grants.gov + SAM ALN catch-all sweep (dryRun=${dryRun}, maxNewGrantsGov=${maxNewGrantsGov}, maxNewSamAln=${maxNewSamAln})...`
  );

  const result = await runUniversalCatchAllSweep({
    dryRun,
    maxNewGrantsGov,
    maxNewSamAln,
  });

  console.log(JSON.stringify(result, null, 2));
  await mongoose.disconnect();
  process.exit(result.skippedAlreadyRunning ? 2 : 0);
}

main().catch(async (err) => {
  console.error("[sync-universal] Fatal error:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
