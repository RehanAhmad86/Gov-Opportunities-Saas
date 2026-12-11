import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { syncCaliforniaGrantsPortal } from "../src/services/ingestion/connectors/universal/california-grants.adapter";
import { syncOpenDataStatePortals } from "../src/services/ingestion/connectors/universal/state-open-data-grants.adapter";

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

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  loadEnvFile(".env.production");

  const dryRun = process.argv.includes("--dry-run");
  const caOnly = process.argv.includes("--ca-only");
  const openDataOnly = process.argv.includes("--ny-md-or-only");

  const runCa = !openDataOnly;
  const runOpenData = !caOnly;

  console.log(
    `[sync-state-grants] Starting State Grants sync (dryRun=${dryRun}, ca=${runCa}, openDataNyMdOr=${runOpenData})...`
  );

  const caResult = runCa
    ? await syncCaliforniaGrantsPortal({ dryRun })
    : null;
  const openDataResult = runOpenData
    ? await syncOpenDataStatePortals({ dryRun })
    : null;

  console.log(JSON.stringify({ caResult, openDataResult }, null, 2));

  await mongoose.disconnect();
  const locked =
    Boolean(caResult?.skippedAlreadyRunning) ||
    Boolean(openDataResult?.skippedAlreadyRunning);
  process.exit(locked ? 2 : 0);
}

main().catch(async (err) => {
  console.error("[sync-state-grants] Fatal error:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
