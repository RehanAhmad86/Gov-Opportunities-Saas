import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { sync50StateFoundations } from "../src/services/ingestion/connectors/cat-11/propublica-foundations.adapter";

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
  console.log(
    `[sync-foundations] Starting ProPublica 50-State Grantmaking Foundations sync (dryRun=${dryRun})...`
  );

  const result = await sync50StateFoundations({ dryRun });
  console.log(JSON.stringify(result, null, 2));

  await mongoose.disconnect();
  process.exit(result.skippedAlreadyRunning ? 2 : 0);
}

main().catch(async (err) => {
  console.error("[sync-foundations] Fatal error:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
