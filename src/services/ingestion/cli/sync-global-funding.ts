import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import mongoose from "mongoose";
import { connectToDatabase } from "@/lib/db/mongodb";
import { GlobalFundingOpportunityModel } from "@/models/GlobalFundingOpportunity";
import { syncActiveGlobalFunding } from "@/services/global-funding/global-funding-sync.service";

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
  const dryRun = process.argv.includes("--dry-run");
  console.log(
    `[sync-global-funding] Starting active-only sync (dryRun=${dryRun})`
  );

  const result = await syncActiveGlobalFunding({ dryRun });
  await connectToDatabase();
  if (!dryRun) {
    await GlobalFundingOpportunityModel.syncIndexes();
  }

  const [totalDocs, openDocs, pipelineDocs, samples] = await Promise.all([
    GlobalFundingOpportunityModel.countDocuments({}),
    GlobalFundingOpportunityModel.countDocuments({ fundingStatus: "open" }),
    GlobalFundingOpportunityModel.countDocuments({ fundingStatus: "pipeline" }),
    GlobalFundingOpportunityModel.find({})
      .select("slug title institution sourceLabel fundingStatus deadlineDate")
      .sort({ deadlineDate: -1 })
      .limit(5)
      .lean(),
  ]);

  const db = mongoose.connection.db;
  const stats = db
    ? await db.command({ collStats: "global_funding_opportunities" })
    : null;
  const toMb = (b: unknown) =>
    Number((Number(b ?? 0) / 1_048_576).toFixed(3));

  console.log("=== SYNC RESULT ===");
  console.log(JSON.stringify(result, null, 2));
  console.log("=== COLLECTION COUNTS ===");
  console.log(JSON.stringify({ totalDocs, openDocs, pipelineDocs }));
  console.log("=== COLLSTATS (MB) ===");
  console.log(
    JSON.stringify({
      sizeMB: toMb(stats?.size),
      storageSizeMB: toMb(stats?.storageSize),
      totalIndexSizeMB: toMb(stats?.totalIndexSize),
      avgObjSizeBytes: Number(stats?.avgObjSize ?? 0),
    })
  );
  console.log("=== SAMPLE ROUTES ===");
  for (const s of samples) {
    console.log(
      `/global-funding/${s.slug} | ${s.sourceLabel} | ${s.fundingStatus} | ${s.title}`
    );
  }

  await mongoose.disconnect();
  process.exit(0);
}

main().catch(async (err) => {
  console.error("[sync-global-funding] Fatal error:", err);
  await mongoose.disconnect().catch(() => {});
  process.exit(1);
});
