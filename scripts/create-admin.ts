import { existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import mongoose from "mongoose";
import { isGrabGrantDomainEmail } from "../src/lib/auth/admin-policy";
import { hashPassword } from "../src/lib/auth/crypto";
import { connectToDatabase } from "../src/lib/db/mongodb";
import { UserModel } from "../src/models/User";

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

function parseArg(prefix: string): string {
  const found = process.argv.find((a) => a.startsWith(prefix));
  return found ? found.slice(prefix.length).trim() : "";
}

async function main() {
  loadEnvFile(".env.local");
  loadEnvFile(".env");
  loadEnvFile(".env.production");

  const email = parseArg("--email=").toLowerCase();
  const password = parseArg("--password=");
  const fullName = parseArg("--name=") || "GrabGrant Admin";

  if (!email || !isGrabGrantDomainEmail(email)) {
    throw new Error(
      "Usage: npx tsx scripts/create-admin.ts --email=name@grabgrant.com [--password=StrongPassword123!] [--name=\"Your Name\"]"
    );
  }

  await connectToDatabase();
  const existing = await UserModel.findOne({ email }).select("_id role email").lean();
  const now = new Date();

  if (existing) {
    const updateFields: Record<string, unknown> = {
      role: "admin",
      accountStatus: "active",
      emailVerifiedAt: now,
    };
    if (password) {
      if (password.length < 10) {
        throw new Error("Admin password must be at least 10 characters.");
      }
      updateFields.passwordHash = await hashPassword(password);
      updateFields.passwordChangedAt = now;
    }

    await UserModel.updateOne({ _id: existing._id }, { $set: updateFields });
    console.log(
      `[create-admin] Promoted existing @grabgrant.com account "${email}" to role="admin".`
    );
  } else {
    if (!password || password.length < 10) {
      throw new Error(
        "Creating a new admin requires --password=... (minimum 10 characters)."
      );
    }
    const passwordHash = await hashPassword(password);
    const displayName = fullName.split(/\s+/)[0] || "Admin";
    await UserModel.create({
      fullName,
      displayName,
      email,
      primaryContactChannel: "email",
      passwordHash,
      passwordChangedAt: now,
      emailVerifiedAt: now,
      acceptedTermsAt: now,
      acceptedPrivacyAt: now,
      termsVersion: "2026-01",
      nonConsultancyAckAt: now,
      role: "admin",
      accountStatus: "active",
      planSnapshot: {
        tier: "premium",
        status: "active",
        billingInterval: "annual",
        provider: "manual",
        cancelAtPeriodEnd: false,
      },
      usage: {
        windowStartAt: now,
        windowEndsAt: new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000),
      },
    });
    console.log(
      `[create-admin] Created new @grabgrant.com admin account "${email}".`
    );
  }

  await mongoose.disconnect();
}

main().catch(async (err) => {
  console.error("[create-admin] Error:", err instanceof Error ? err.message : err);
  try {
    await mongoose.disconnect();
  } catch {
    // ignore disconnect errors
  }
  process.exit(1);
});
