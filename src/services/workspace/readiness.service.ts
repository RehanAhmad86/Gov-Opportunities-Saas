import { Types } from "mongoose";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  ReadinessCreateInput,
  ReadinessUpdateInput,
} from "@/lib/validation/phase4-schemas";
import {
  DocumentReadinessModel,
  type ReadinessStatus,
  type ReadinessTrack,
} from "@/models/DocumentReadiness";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";
import type { DocumentReadinessDTO } from "@/types/workspace";

const HOUSEHOLD_SEED_ITEMS = [
  {
    itemKey: "paystubs_30d",
    label: "Last 30–60 Days of Paystubs (or SSA-1099 / Unemployment Letter)",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 7,
    notes: "Most state SNAP/LIHEAP offices reject paystubs older than 30 days.",
  },
  {
    itemKey: "photo_id",
    label: "Unexpired Government Photo ID",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Driver's license, state ID, or passport.",
  },
  {
    itemKey: "housing_utility_proof",
    label: "Signed Lease, Mortgage Statement & Latest Utility Bill",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 14,
    notes: "Needed for housing PHAs, LIHEAP, and FEMA occupancy proof.",
  },
  {
    itemKey: "fafsa_fsa_id",
    label: "StudentAid.gov FSA ID & Prior-Year Tax Transcript (Education)",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Keep FSA ID active ahead of Oct/state priority scholarship cutoffs.",
  },
];

const TRACK_B_ORG_SEED_ITEMS = [
  {
    itemKey: "irs_ein_determination",
    label: "IRS EIN Confirmation / 501(c)(3) Determination Letter",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Must match legal entity name registered in SAM.gov exactly.",
  },
  {
    itemKey: "sam_gov_uei",
    label: "SAM.gov 12-Character UEI Active & Annual Renewal Date",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 45,
    notes: "Allow 2–6 weeks for validation. Expired UEIs cause auto-rejection.",
  },
  {
    itemKey: "grants_gov_aor",
    label: "Login.gov Linked & EBiz POC Assigned AOR Submit Role",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 14,
    notes: "Do this 1–3 days after UEI activation before workspace deadlines.",
  },
  {
    itemKey: "pdf_filename_clean",
    label: "Attachment PDFs Checked (<50 chars, A–Z/0–9/-/_ only, zero spaces)",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 7,
    notes: "Verify all Grants.gov attachments cleanly before final upload.",
  },
];

function serializeReadinessItem(
  doc: Record<string, unknown>
): DocumentReadinessDTO {
  return {
    id: String(doc._id),
    track: (doc.track as ReadinessTrack) ?? "household",
    itemKey: String(doc.itemKey ?? ""),
    label: String(doc.label ?? ""),
    status: (doc.status as ReadinessStatus) ?? "missing",
    freshUntilDate: doc.freshUntilDate
      ? new Date(String(doc.freshUntilDate)).toISOString()
      : null,
    reminderDaysBefore: Number(doc.reminderDaysBefore ?? 14),
    lastVerifiedAt: doc.lastVerifiedAt
      ? new Date(String(doc.lastVerifiedAt)).toISOString()
      : null,
    notes: String(doc.notes ?? ""),
  };
}

function assertReadinessTrackAccess(
  user: AuthUserDTO,
  track?: ReadinessTrack
): "household" | "household_and_track_b" {
  const { tier, entitlements } = getUserEntitlementSummary(user);
  if (entitlements.readinessTrackerLevel === "none") {
    throw new AuthError(
      `Document Readiness & Expiry Tracking starts on Basic ($19/mo). Current tier: ${tier.toUpperCase()}.`,
      403
    );
  }
  if (
    track === "track_b_org" &&
    entitlements.readinessTrackerLevel !== "household_and_track_b"
  ) {
    throw new AuthError(
      "Track B Organization SAM.gov UEI & Grants.gov Readiness Console requires the Premium ($49/mo) tier.",
      403
    );
  }
  return entitlements.readinessTrackerLevel;
}

async function syncReadinessCount(userId: string): Promise<void> {
  const count = await DocumentReadinessModel.countDocuments({ userId });
  await UserModel.updateOne(
    { _id: userId },
    { $set: { "usage.readinessItemsCount": count } }
  );
}

export async function listAndSeedReadinessItems(
  user: AuthUserDTO
): Promise<{
  level: "household" | "household_and_track_b";
  items: DocumentReadinessDTO[];
}> {
  const level = assertReadinessTrackAccess(user);
  await connectToDatabase();

  const existingHousehold = await DocumentReadinessModel.countDocuments({
    userId: user.id,
    track: "household",
  });
  if (existingHousehold === 0) {
    await DocumentReadinessModel.insertMany(
      HOUSEHOLD_SEED_ITEMS.map((item) => ({
        userId: user.id,
        track: "household",
        ...item,
      })),
      { ordered: false }
    ).catch(() => {});
  }

  if (level === "household_and_track_b") {
    const existingOrg = await DocumentReadinessModel.countDocuments({
      userId: user.id,
      track: "track_b_org",
    });
    if (existingOrg === 0) {
      await DocumentReadinessModel.insertMany(
        TRACK_B_ORG_SEED_ITEMS.map((item) => ({
          userId: user.id,
          track: "track_b_org",
          ...item,
        })),
        { ordered: false }
      ).catch(() => {});
    }
  }

  await syncReadinessCount(user.id);
  const query =
    level === "household_and_track_b"
      ? { userId: user.id }
      : { userId: user.id, track: "household" as const };

  const docs = await DocumentReadinessModel.find(query)
    .sort({ track: 1, createdAt: 1 })
    .lean();

  return {
    level,
    items: (docs as Array<Record<string, unknown>>).map(serializeReadinessItem),
  };
}

export async function createReadinessItem(
  user: AuthUserDTO,
  input: ReadinessCreateInput
): Promise<DocumentReadinessDTO> {
  assertReadinessTrackAccess(user, input.track);
  await connectToDatabase();

  const existing = await DocumentReadinessModel.findOne({
    userId: user.id,
    track: input.track,
    itemKey: input.itemKey,
  }).lean();
  if (existing) {
    throw new AuthError("A readiness item with that key already exists.", 409);
  }

  const freshUntilDate = input.freshUntilDate
    ? new Date(input.freshUntilDate)
    : null;
  if (freshUntilDate && Number.isNaN(freshUntilDate.getTime())) {
    throw new AuthError("Invalid freshUntilDate.", 400);
  }

  const created = await DocumentReadinessModel.create({
    userId: user.id,
    track: input.track,
    itemKey: input.itemKey,
    label: input.label,
    status: input.status,
    freshUntilDate,
    reminderDaysBefore: input.reminderDaysBefore,
    lastVerifiedAt: input.status === "ready" ? new Date() : null,
    notes: input.notes,
  });

  await syncReadinessCount(user.id);
  return serializeReadinessItem(
    created.toObject() as unknown as Record<string, unknown>
  );
}

export async function updateReadinessItem(
  user: AuthUserDTO,
  itemId: string,
  patch: ReadinessUpdateInput
): Promise<DocumentReadinessDTO> {
  if (!Types.ObjectId.isValid(itemId)) {
    throw new AuthError("Invalid readiness item id.", 400);
  }
  assertReadinessTrackAccess(user);
  await connectToDatabase();

  const doc = await DocumentReadinessModel.findOne({
    _id: itemId,
    userId: user.id,
  });
  if (!doc) {
    throw new AuthError("Readiness item not found.", 404);
  }

  assertReadinessTrackAccess(user, doc.track as ReadinessTrack);

  if (patch.status !== undefined) {
    doc.status = patch.status;
    if (patch.status === "ready") {
      doc.lastVerifiedAt = new Date();
    }
  }
  if (patch.freshUntilDate !== undefined) {
    doc.freshUntilDate = patch.freshUntilDate
      ? new Date(patch.freshUntilDate)
      : null;
  }
  if (patch.reminderDaysBefore !== undefined) {
    doc.reminderDaysBefore = patch.reminderDaysBefore;
  }
  if (patch.notes !== undefined) {
    doc.notes = patch.notes;
  }

  await doc.save();
  return serializeReadinessItem(
    doc.toObject() as unknown as Record<string, unknown>
  );
}

export async function deleteReadinessItem(
  user: AuthUserDTO,
  itemId: string
): Promise<void> {
  if (!Types.ObjectId.isValid(itemId)) {
    throw new AuthError("Invalid readiness item id.", 400);
  }
  assertReadinessTrackAccess(user);
  await connectToDatabase();

  const deleted = await DocumentReadinessModel.findOneAndDelete({
    _id: itemId,
    userId: user.id,
  }).lean();
  if (!deleted) {
    throw new AuthError("Readiness item not found.", 404);
  }
  await syncReadinessCount(user.id);
}

export function validateGrantsGovFilename(raw: string): {
  valid: boolean;
  issues: string[];
  suggested: string;
} {
  const trimmed = raw.trim();
  const issues: string[] = [];

  if (!trimmed) {
    issues.push("Filename cannot be empty.");
  }
  if (trimmed.length >= 50) {
    issues.push(`Length is ${trimmed.length} chars—must be strictly under 50 characters.`);
  }
  if (/\s/.test(trimmed)) {
    issues.push("Contains spaces—replace spaces with hyphens or underscores.");
  }
  if (/[^A-Za-z0-9._-]/.test(trimmed)) {
    issues.push("Contains disallowed special characters (use only A–Z, a–z, 0–9, ., -, _).");
  }
  if (!/\.pdf$/i.test(trimmed)) {
    issues.push("Grants.gov standard narrative attachments should end in .pdf.");
  }

  const base = trimmed
    .replace(/\s+/g, "_")
    .replace(/[^A-Za-z0-9._-]/g, "")
    .slice(0, 44);
  const suggested = base.toLowerCase().endsWith(".pdf")
    ? base
    : `${base.replace(/\.+$/, "") || "attachment"}.pdf`;

  return {
    valid: issues.length === 0,
    issues,
    suggested,
  };
}
