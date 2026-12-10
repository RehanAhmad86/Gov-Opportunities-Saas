import { createReadStream, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { createInterface } from "node:readline";
import mongoose from "mongoose";
import { connectToDatabase } from "../src/lib/db/mongodb";
import {
  buildRfpSlug,
  capRfpOverview,
  cleanText,
  mapRfpIndustryCategory,
  parseSamDate,
  resolveRfpState,
} from "../src/lib/rfps/normalize-rfp";
import { RfpModel } from "../src/models/Rfp";

const DEFAULT_JSONL_PATH = "C:\\Users\\PMLS\\Downloads\\sam_open_clean.jsonl";
const BATCH_SIZE = 500;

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

interface RawSamJsonlRecord {
  noticeId?: string;
  solicitationNumber?: string;
  title?: string;
  overview?: string;
  agency?: string;
  subTier?: string;
  office?: string;
  noticeType?: string;
  naicsCode?: string;
  setAsideCode?: string;
  setAside?: string;
  popCity?: string;
  popState?: string;
  popZip?: string;
  postedDate?: string;
  responseDeadline?: string;
  status?: string;
  primaryContact?: {
    name?: string;
    email?: string;
    phone?: string;
  };
  samUrl?: string;
  source?: string;
}

function parseArg(prefix: string): string | undefined {
  const match = process.argv.find((a) => a.startsWith(prefix));
  return match ? match.slice(prefix.length) : undefined;
}

function toBulkUpsertOp(raw: RawSamJsonlRecord) {
  const noticeId = cleanText(raw.noticeId);
  const title = cleanText(raw.title, 400);
  if (!noticeId || !title) {
    return null;
  }

  const solicitationNumber = cleanText(raw.solicitationNumber, 120);
  const slug = buildRfpSlug(title, noticeId);
  const overview = capRfpOverview(raw.overview, 1200);
  const naicsCode = cleanText(raw.naicsCode, 20);
  const industryCategory = mapRfpIndustryCategory(naicsCode, title);
  const { popState, stateName } = resolveRfpState(raw.popState);
  const postedDate = parseSamDate(raw.postedDate);
  const responseDeadline = parseSamDate(raw.responseDeadline);
  const status = cleanText(raw.status).toLowerCase() === "closed" ? "closed" : "open";

  const setDoc = {
    noticeId,
    solicitationNumber,
    title,
    slug,
    overview,
    agency: cleanText(raw.agency, 200),
    subTier: cleanText(raw.subTier, 200),
    office: cleanText(raw.office, 200),
    noticeType: cleanText(raw.noticeType, 80),
    naicsCode,
    industryCategory,
    setAsideCode: cleanText(raw.setAsideCode, 40),
    setAside: cleanText(raw.setAside, 200),
    popCity: cleanText(raw.popCity, 120),
    popState,
    stateName,
    popZip: cleanText(raw.popZip, 20),
    postedDate,
    responseDeadline,
    status,
    primaryContact: {
      name: cleanText(raw.primaryContact?.name, 240),
      email: cleanText(raw.primaryContact?.email, 160),
      phone: cleanText(raw.primaryContact?.phone, 60),
    },
    samUrl:
      cleanText(raw.samUrl, 400) ||
      `https://sam.gov/opp/${encodeURIComponent(noticeId)}/view`,
    source: cleanText(raw.source, 40) || "sam.gov",
  };

  return {
    updateOne: {
      filter: { noticeId },
      update: { $set: setDoc },
      upsert: true,
    },
  };
}

async function flushBatch(
  ops: Array<NonNullable<ReturnType<typeof toBulkUpsertOp>>>
) {
  if (ops.length === 0) return { upserted: 0, modified: 0, matched: 0 };
  const result = await RfpModel.bulkWrite(ops, { ordered: false });
  return {
    upserted: result.upsertedCount ?? 0,
    modified: result.modifiedCount ?? 0,
    matched: result.matchedCount ?? 0,
  };
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");

  const filePath = parseArg("--file=") || DEFAULT_JSONL_PATH;
  if (!existsSync(filePath)) {
    throw new Error(`Input JSONL file not found: ${filePath}`);
  }

  console.log(`[import-sam-open] Connecting to MongoDB...`);
  await connectToDatabase();

  console.log(`[import-sam-open] Syncing lean indexes on collection "rfps"...`);
  await RfpModel.syncIndexes();

  console.log(`[import-sam-open] Streaming records from ${filePath}...`);
  const stream = createReadStream(filePath, { encoding: "utf8" });
  const rl = createInterface({ input: stream, crlfDelay: Infinity });

  let linesRead = 0;
  let skipped = 0;
  let totalUpserted = 0;
  let totalModified = 0;
  let totalMatched = 0;
  let batchCount = 0;
  let batch: Array<NonNullable<ReturnType<typeof toBulkUpsertOp>>> = [];

  for await (const line of rl) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    linesRead++;

    let parsed: RawSamJsonlRecord;
    try {
      parsed = JSON.parse(trimmed) as RawSamJsonlRecord;
    } catch (err) {
      skipped++;
      console.warn(`[import-sam-open] Skipped malformed JSON line ${linesRead}:`, err);
      continue;
    }

    const op = toBulkUpsertOp(parsed);
    if (!op) {
      skipped++;
      continue;
    }

    batch.push(op);
    if (batch.length >= BATCH_SIZE) {
      const res = await flushBatch(batch);
      totalUpserted += res.upserted;
      totalModified += res.modified;
      totalMatched += res.matched;
      batchCount++;
      console.log(
        `[import-sam-open] Batch ${batchCount}: processed ${linesRead} lines (upserted=${totalUpserted}, modified=${totalModified})`
      );
      batch = [];
    }
  }

  if (batch.length > 0) {
    const res = await flushBatch(batch);
    totalUpserted += res.upserted;
    totalModified += res.modified;
    totalMatched += res.matched;
    batchCount++;
  }

  const db = mongoose.connection.db;
  if (!db) {
    throw new Error("MongoDB database handle is unavailable.");
  }

  const totalDocs = await RfpModel.countDocuments({});
  const openDocs = await RfpModel.countDocuments({ status: "open" });
  const collStats = await db.command({ collStats: "rfps" });
  const samples = await RfpModel.find({}, { slug: 1, title: 1, noticeId: 1 })
    .sort({ responseDeadline: 1 })
    .limit(5)
    .lean();

  const mb = (bytes: number | undefined) =>
    Number((((bytes ?? 0) as number) / (1024 * 1024)).toFixed(4));

  console.log("\n=== IMPORT SUMMARY ===");
  console.log(
    JSON.stringify(
      {
        linesRead,
        skipped,
        batchesExecuted: batchCount,
        upsertedCount: totalUpserted,
        modifiedCount: totalModified,
        matchedCount: totalMatched,
        rfpsCollectionCount: totalDocs,
        openRfpsCount: openDocs,
        collStatsMB: {
          sizeMB: mb(collStats.size),
          storageSizeMB: mb(collStats.storageSize),
          totalIndexSizeMB: mb(collStats.totalIndexSize),
          totalCombinedMB: Number(
            (mb(collStats.storageSize) + mb(collStats.totalIndexSize)).toFixed(4)
          ),
          indexSizesMB: Object.fromEntries(
            Object.entries(
              (collStats.indexSizes ?? {}) as Record<string, number>
            ).map(([k, v]) => [k, mb(v)])
          ),
        },
        sampleUrls: samples.map((s) => `/rfps/${s.slug}`),
      },
      null,
      2
    )
  );

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("[import-sam-open] Fatal error:", err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors on failure
  }
  process.exit(1);
});
