import { Types } from "mongoose";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  ReadinessCreateInput,
  ReadinessQuizSyncInput,
  ReadinessUpdateInput,
} from "@/lib/validation/phase4-schemas";
import {
  DocumentReadinessModel,
  type ReadinessStatus,
  type ReadinessTrack,
} from "@/models/DocumentReadiness";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";
import type {
  DocumentReadinessDTO,
  ReadinessCustomFieldDTO,
} from "@/types/workspace";

const HOUSEHOLD_SEED_ITEMS = [
  {
    itemKey: "paystubs_30d",
    label: "Last 30–60 Days of Paystubs (or SSA-1099 / Unemployment Letter)",
    categoryTag: "Income",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 7,
    notes: "Most state SNAP/LIHEAP offices reject paystubs older than 30 days.",
  },
  {
    itemKey: "photo_id",
    label: "Unexpired Government Photo ID",
    categoryTag: "Identity",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Driver's license, state ID, or passport.",
  },
  {
    itemKey: "housing_utility_proof",
    label: "Signed Lease, Mortgage Statement & Latest Utility Bill",
    categoryTag: "Housing",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 14,
    notes: "Needed for housing PHAs, LIHEAP, and FEMA occupancy proof.",
  },
  {
    itemKey: "fafsa_fsa_id",
    label: "StudentAid.gov FSA ID & Prior-Year Tax Transcript (Education)",
    categoryTag: "Program Specific",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Keep FSA ID active ahead of Oct/state priority scholarship cutoffs.",
  },
];

const TRACK_B_ORG_SEED_ITEMS = [
  {
    itemKey: "irs_ein_determination",
    label: "IRS EIN Confirmation / 501(c)(3) Determination Letter",
    categoryTag: "Legal",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 30,
    notes: "Must match legal entity name registered in SAM.gov exactly.",
  },
  {
    itemKey: "sam_gov_uei",
    label: "SAM.gov 12-Character UEI Active & Annual Renewal Date",
    categoryTag: "Registrations",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 45,
    notes: "Allow 2–6 weeks for validation. Expired UEIs cause auto-rejection.",
  },
  {
    itemKey: "grants_gov_aor",
    label: "Login.gov Linked & EBiz POC Assigned AOR Submit Role",
    categoryTag: "Registrations",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 14,
    notes: "Do this 1–3 days after UEI activation before workspace deadlines.",
  },
  {
    itemKey: "pdf_filename_clean",
    label: "Attachment PDFs Checked (<50 chars, A–Z/0–9/-/_ only, zero spaces)",
    categoryTag: "Submission",
    status: "missing" as ReadinessStatus,
    reminderDaysBefore: 7,
    notes: "Verify all portal attachments cleanly before final upload.",
  },
];

const MAX_READINESS_ITEMS_PER_USER = 120;

function sanitizeCustomFields(
  raw: unknown
): ReadinessCustomFieldDTO[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((entry) => {
      const rec = entry as Record<string, unknown>;
      return {
        label: String(rec?.label ?? "").trim().slice(0, 60),
        value: String(rec?.value ?? "").trim().slice(0, 160),
      };
    })
    .filter((f) => f.label.length > 0)
    .slice(0, 10);
}

function serializeReadinessItem(
  doc: Record<string, unknown>
): DocumentReadinessDTO {
  return {
    id: String(doc._id),
    track: (doc.track as ReadinessTrack) ?? "household",
    itemKey: String(doc.itemKey ?? ""),
    label: String(doc.label ?? ""),
    categoryTag: String(doc.categoryTag ?? ""),
    requiredFor: String(doc.requiredFor ?? ""),
    isCustom: Boolean(doc.isCustom ?? false),
    status: (doc.status as ReadinessStatus) ?? "missing",
    freshUntilDate: doc.freshUntilDate
      ? new Date(String(doc.freshUntilDate)).toISOString()
      : null,
    reminderDaysBefore: Number(doc.reminderDaysBefore ?? 14),
    lastVerifiedAt: doc.lastVerifiedAt
      ? new Date(String(doc.lastVerifiedAt)).toISOString()
      : null,
    notes: String(doc.notes ?? ""),
    customFields: sanitizeCustomFields(doc.customFields),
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
      "Organization SAM.gov UEI & Grants.gov Readiness Console requires the Premium ($49/mo) tier.",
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

function buildCustomItemKey(label: string): string {
  const slug = label
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
  const rand = Math.random().toString(36).slice(2, 7);
  return `custom_${slug || "doc"}_${rand}`.slice(0, 60);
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
        isCustom: false,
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
          isCustom: false,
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

  const currentCount = await DocumentReadinessModel.countDocuments({
    userId: user.id,
  });
  if (currentCount >= MAX_READINESS_ITEMS_PER_USER) {
    throw new AuthError(
      `Maximum of ${MAX_READINESS_ITEMS_PER_USER} readiness items reached.`,
      400
    );
  }

  const resolvedKey = input.itemKey?.trim() || buildCustomItemKey(input.label);

  const existing = await DocumentReadinessModel.findOne({
    userId: user.id,
    track: input.track,
    itemKey: resolvedKey,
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
    itemKey: resolvedKey,
    label: input.label,
    categoryTag: input.categoryTag ?? "Custom",
    requiredFor: input.requiredFor ?? "",
    isCustom: true,
    status: input.status,
    freshUntilDate,
    reminderDaysBefore: input.reminderDaysBefore,
    lastVerifiedAt: input.status === "ready" ? new Date() : null,
    notes: input.notes,
    customFields: sanitizeCustomFields(input.customFields),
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

  if (patch.label !== undefined) {
    doc.label = patch.label;
  }
  if (patch.categoryTag !== undefined) {
    doc.categoryTag = patch.categoryTag;
  }
  if (patch.requiredFor !== undefined) {
    doc.requiredFor = patch.requiredFor;
  }
  if (patch.status !== undefined) {
    doc.status = patch.status;
    if (patch.status === "ready") {
      doc.lastVerifiedAt = new Date();
    }
  }
  if (patch.freshUntilDate !== undefined) {
    if (patch.freshUntilDate) {
      const parsedDate = new Date(patch.freshUntilDate);
      if (Number.isNaN(parsedDate.getTime())) {
        throw new AuthError("Invalid freshUntilDate.", 400);
      }
      doc.freshUntilDate = parsedDate;
    } else {
      doc.freshUntilDate = null;
    }
  }
  if (patch.reminderDaysBefore !== undefined) {
    doc.reminderDaysBefore = patch.reminderDaysBefore;
  }
  if (patch.notes !== undefined) {
    doc.notes = patch.notes;
  }
  if (patch.customFields !== undefined) {
    doc.set("customFields", sanitizeCustomFields(patch.customFields));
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

export async function syncQuizAnswersToReadiness(
  user: AuthUserDTO,
  input: ReadinessQuizSyncInput
): Promise<DocumentReadinessDTO[]> {
  const level = assertReadinessTrackAccess(user, input.track);
  await connectToDatabase();

  const now = new Date();

  for (const ans of input.answers) {
    const nextStatus: ReadinessStatus = ans.ready ? "ready" : "missing";
    await DocumentReadinessModel.findOneAndUpdate(
      { userId: user.id, track: input.track, itemKey: ans.itemKey },
      {
        $set: {
          status: nextStatus,
          ...(ans.ready ? { lastVerifiedAt: now } : {}),
        },
        $setOnInsert: {
          userId: user.id,
          track: input.track,
          itemKey: ans.itemKey,
          label: ans.label,
          categoryTag: ans.categoryTag || "",
          requiredFor: "",
          isCustom: false,
          reminderDaysBefore: 14,
          notes: ans.notes || "",
          customFields: [],
        },
      },
      { upsert: true, new: true }
    );
  }

  await syncReadinessCount(user.id);

  const query =
    level === "household_and_track_b"
      ? { userId: user.id }
      : { userId: user.id, track: "household" as const };
  const docs = await DocumentReadinessModel.find(query)
    .sort({ track: 1, createdAt: 1 })
    .lean();

  return (docs as Array<Record<string, unknown>>).map(serializeReadinessItem);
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
