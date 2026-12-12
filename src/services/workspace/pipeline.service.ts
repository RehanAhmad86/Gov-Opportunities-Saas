import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { getAppealGuideForCategory } from "@/config/compliance/appeal-windows";
import { hasPaidPlanAccess } from "@/lib/auth/content-access";
import { assertQuotaAllowance } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  CreatePipelineItemInput,
  UpdatePipelineItemInput,
} from "@/lib/validation/phase4-schemas";
import { OpportunityModel } from "@/models/Opportunity";
import {
  PipelineItemModel,
  type DenialReasonCode,
  type PipelinePriority,
  type PipelineStage,
} from "@/models/PipelineItem";
import { UserModel } from "@/models/User";
import type { AuthUserDTO } from "@/types/auth";
import type { ChecklistItemDTO, PipelineItemDTO } from "@/types/workspace";

const TRACK_B_ORG_CATEGORIES = new Set(["10", "11", "13"]);

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null;
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function serializeChecklist(raw: unknown): ChecklistItemDTO[] {
  if (!Array.isArray(raw)) return [];
  return raw.map((item) => {
    const row = item as Record<string, unknown>;
    return {
      id: String(row.id ?? randomUUID()),
      label: String(row.label ?? ""),
      required: Boolean(row.required ?? true),
      completed: Boolean(row.completed),
      completedAt: toIsoOrNull(row.completedAt),
    };
  });
}

export function serializePipelineItem(
  doc: Record<string, unknown>,
  appealNavigatorEnabled = true
): PipelineItemDTO {
  const stage = (doc.stage as PipelineStage) ?? "shortlisted";
  const primaryCategory = String(doc.primaryCategory ?? "01");

  return {
    id: String(doc._id),
    opportunityId: doc.opportunityId ? String(doc.opportunityId) : null,
    sourceType:
      (doc.sourceType as PipelineItemDTO["sourceType"]) ?? "catalog",
    title: String(doc.title ?? ""),
    slug: String(doc.slug ?? ""),
    department: String(doc.department ?? ""),
    primaryCategory,
    officialUrl: String(doc.officialUrl ?? ""),
    isLoanNotGrant: Boolean(doc.isLoanNotGrant),
    estimatedAwardUsd:
      typeof doc.estimatedAwardUsd === "number" ? doc.estimatedAwardUsd : null,
    actualAwardUsd:
      typeof doc.actualAwardUsd === "number" ? doc.actualAwardUsd : null,
    agencyCloseDate: toIsoOrNull(doc.agencyCloseDate),
    customDeadlineAt: toIsoOrNull(doc.customDeadlineAt),
    remindMeAt: toIsoOrNull(doc.remindMeAt),
    stage,
    priority: (doc.priority as PipelinePriority) ?? "medium",
    submittedAt: toIsoOrNull(doc.submittedAt),
    decisionAt: toIsoOrNull(doc.decisionAt),
    awardedAt: toIsoOrNull(doc.awardedAt),
    denialReasonCode: (doc.denialReasonCode as DenialReasonCode) ?? "",
    appealDeadlineAt: toIsoOrNull(doc.appealDeadlineAt),
    checklistItems: serializeChecklist(doc.checklistItems),
    portalSubmissionRef: String(doc.portalSubmissionRef ?? ""),
    notes: String(doc.notes ?? ""),
    updatedAt: toIsoOrNull(doc.updatedAt) ?? new Date().toISOString(),
    appealGuide:
      stage === "archived" && appealNavigatorEnabled
        ? getAppealGuideForCategory(primaryCategory)
        : null,
  };
}

function buildStarterChecklist(
  requiredDocuments: string[] | undefined,
  primaryCategory: string
): Array<{ id: string; label: string; required: boolean; completed: boolean }> {
  const items: Array<{
    id: string;
    label: string;
    required: boolean;
    completed: boolean;
  }> = [];

  if (TRACK_B_ORG_CATEGORIES.has(primaryCategory)) {
    items.push(
      {
        id: randomUUID(),
        label: "Confirm active 12-char SAM.gov UEI & EBiz POC AOR role",
        required: true,
        completed: false,
      },
      {
        id: randomUUID(),
        label: "Verify IRS EIN / 501(c)(3) letter and Grants.gov filenames (<50 chars)",
        required: true,
        completed: false,
      }
    );
  }

  const docs = (requiredDocuments ?? []).slice(0, 6);
  for (const label of docs) {
    items.push({
      id: randomUUID(),
      label: label.slice(0, 220),
      required: true,
      completed: false,
    });
  }

  if (items.length === 0) {
    items.push(
      {
        id: randomUUID(),
        label: "Review official agency eligibility & residency criteria",
        required: true,
        completed: false,
      },
      {
        id: randomUUID(),
        label: "Prepare photo ID & current income/entity documentation",
        required: true,
        completed: false,
      }
    );
  }

  return items;
}

async function syncPipelineCountOnUser(userId: string): Promise<void> {
  const count = await PipelineItemModel.countDocuments({ userId });
  await UserModel.updateOne(
    { _id: userId },
    { $set: { "usage.savedPipelineCount": count } }
  );
}

export async function listPipelineItems(
  userId: string,
  appealNavigatorEnabled = true
): Promise<PipelineItemDTO[]> {
  await connectToDatabase();
  const docs = await PipelineItemModel.find({ userId })
    .sort({ updatedAt: -1 })
    .lean();
  return (docs as Array<Record<string, unknown>>).map((d) =>
    serializePipelineItem(d, appealNavigatorEnabled)
  );
}

export async function createPipelineItem(
  user: AuthUserDTO,
  input: CreatePipelineItemInput,
  appealNavigatorEnabled = true
): Promise<PipelineItemDTO> {
  await connectToDatabase();

  if (input.opportunityId) {
    if (!Types.ObjectId.isValid(input.opportunityId)) {
      throw new AuthError("Invalid opportunityId format.", 400);
    }

    const opp = await OpportunityModel.findById(input.opportunityId).lean();
    if (!opp) {
      throw new AuthError("Referenced opportunity was not found.", 404);
    }

    const existing = await PipelineItemModel.findOne({
      userId: user.id,
      opportunityId: opp._id,
    }).lean();
    if (existing) {
      return serializePipelineItem(
        existing as unknown as Record<string, unknown>,
        appealNavigatorEnabled
      );
    }

    if (!hasPaidPlanAccess(user)) {
      throw new AuthError(
        "Upgrade to a paid plan to save catalog programs with official application links.",
        403
      );
    }

    assertQuotaAllowance(user, "pipeline", 1);

    const officialUrl =
      opp.officialApplicationUrl || opp.officialSourceUrl || "";
    const checklistItems = buildStarterChecklist(
      opp.requiredDocuments ?? undefined,
      opp.primaryCategory
    );

    const created = await PipelineItemModel.create({
      userId: user.id,
      opportunityId: opp._id,
      sourceType: "catalog",
      title: opp.title,
      slug: opp.slug,
      department: opp.department,
      primaryCategory: opp.primaryCategory,
      officialUrl,
      isLoanNotGrant: Boolean(opp.isLoanNotGrant),
      estimatedAwardUsd:
        opp.benefitAmount?.maxAmount ?? opp.benefitAmount?.minAmount ?? null,
      agencyCloseDate: opp.dates?.closeDate ?? null,
      customDeadlineAt:
        opp.dates?.closeDate ??
        (input.customDeadlineAt ? new Date(input.customDeadlineAt) : null),
      remindMeAt: input.remindMeAt ? new Date(input.remindMeAt) : null,
      stage: "shortlisted",
      priority: input.priority,
      checklistItems,
      notes: input.notes ?? "",
      stageHistory: [{ fromStage: "", toStage: "shortlisted", changedAt: new Date() }],
    });

    await syncPipelineCountOnUser(user.id);
    return serializePipelineItem(
      created.toObject() as unknown as Record<string, unknown>,
      appealNavigatorEnabled
    );
  }

  assertQuotaAllowance(user, "pipeline", 1);

  const deadline = input.customDeadlineAt
    ? new Date(input.customDeadlineAt)
    : null;
  if (deadline && Number.isNaN(deadline.getTime())) {
    throw new AuthError("Invalid customDeadlineAt date.", 400);
  }

  const remindDate = input.remindMeAt ? new Date(input.remindMeAt) : null;
  if (remindDate && Number.isNaN(remindDate.getTime())) {
    throw new AuthError("Invalid remindMeAt date.", 400);
  }

  const created = await PipelineItemModel.create({
    userId: user.id,
    sourceType: "manual_custom",
    title: input.title ?? "Custom Program",
    department: input.department ?? "",
    primaryCategory: input.primaryCategory ?? "01",
    officialUrl: input.officialUrl ?? "",
    isLoanNotGrant: Boolean(input.isLoanNotGrant),
    estimatedAwardUsd: input.estimatedAwardUsd ?? null,
    customDeadlineAt: deadline,
    remindMeAt: remindDate,
    stage: "shortlisted",
    priority: input.priority,
    checklistItems: buildStarterChecklist(
      undefined,
      input.primaryCategory ?? "01"
    ),
    notes: input.notes ?? "",
    stageHistory: [{ fromStage: "", toStage: "shortlisted", changedAt: new Date() }],
  });

  await syncPipelineCountOnUser(user.id);
  return serializePipelineItem(
    created.toObject() as unknown as Record<string, unknown>,
    appealNavigatorEnabled
  );
}

export async function updatePipelineItem(
  userId: string,
  itemId: string,
  patch: UpdatePipelineItemInput,
  appealNavigatorEnabled = true
): Promise<PipelineItemDTO> {
  if (!Types.ObjectId.isValid(itemId)) {
    throw new AuthError("Invalid pipeline item id.", 400);
  }
  await connectToDatabase();

  // Strict IDOR protection: scope query to authenticated userId
  const item = await PipelineItemModel.findOne({ _id: itemId, userId });
  if (!item) {
    throw new AuthError("Pipeline item not found.", 404);
  }

  const now = new Date();
  if (patch.stage && patch.stage !== item.stage) {
    const prevStage = item.stage;
    item.stage = patch.stage;
    item.stageHistory.push({
      fromStage: prevStage,
      toStage: patch.stage,
      changedAt: now,
    });
    if (patch.stage === "submitted" && !item.submittedAt) {
      item.submittedAt = now;
    }
    if (patch.stage === "awarded") {
      item.decisionAt = item.decisionAt ?? now;
      item.awardedAt = item.awardedAt ?? now;
    }
    if (patch.stage === "archived") {
      item.decisionAt = item.decisionAt ?? now;
    }
  }

  if (patch.title !== undefined) item.title = patch.title;
  if (patch.department !== undefined) item.department = patch.department;
  if (patch.primaryCategory !== undefined) {
    item.primaryCategory = patch.primaryCategory;
  }
  if (patch.officialUrl !== undefined) item.officialUrl = patch.officialUrl;
  if (patch.isLoanNotGrant !== undefined) {
    item.isLoanNotGrant = patch.isLoanNotGrant;
  }
  if (patch.priority) item.priority = patch.priority;
  if (patch.estimatedAwardUsd !== undefined) {
    item.estimatedAwardUsd = patch.estimatedAwardUsd;
  }
  if (patch.actualAwardUsd !== undefined) {
    item.actualAwardUsd = patch.actualAwardUsd;
  }
  if (patch.customDeadlineAt !== undefined) {
    item.customDeadlineAt = patch.customDeadlineAt
      ? new Date(patch.customDeadlineAt)
      : null;
  }
  if (patch.remindMeAt !== undefined) {
    item.remindMeAt = patch.remindMeAt ? new Date(patch.remindMeAt) : null;
  }
  if (patch.submittedAt !== undefined) {
    item.submittedAt = patch.submittedAt ? new Date(patch.submittedAt) : null;
  }
  if (patch.decisionAt !== undefined) {
    item.decisionAt = patch.decisionAt ? new Date(patch.decisionAt) : null;
  }
  if (patch.awardedAt !== undefined) {
    item.awardedAt = patch.awardedAt ? new Date(patch.awardedAt) : null;
  }
  if (patch.denialReasonCode !== undefined) {
    item.denialReasonCode = patch.denialReasonCode;
  }
  if (patch.appealDeadlineAt !== undefined) {
    item.appealDeadlineAt = patch.appealDeadlineAt
      ? new Date(patch.appealDeadlineAt)
      : null;
  }
  if (patch.portalSubmissionRef !== undefined) {
    item.portalSubmissionRef = patch.portalSubmissionRef;
  }
  if (patch.notes !== undefined) {
    item.notes = patch.notes;
  }
  if (patch.checklistItems !== undefined) {
    item.checklistItems.splice(0, item.checklistItems.length);
    for (const c of patch.checklistItems) {
      item.checklistItems.push({
        id: c.id,
        label: c.label,
        required: c.required,
        completed: c.completed,
        completedAt: c.completed
          ? c.completedAt
            ? new Date(c.completedAt)
            : now
          : null,
      });
    }
  }

  await item.save();
  return serializePipelineItem(
    item.toObject() as unknown as Record<string, unknown>,
    appealNavigatorEnabled
  );
}

export async function deletePipelineItem(
  userId: string,
  itemId: string
): Promise<void> {
  if (!Types.ObjectId.isValid(itemId)) {
    throw new AuthError("Invalid pipeline item id.", 400);
  }
  await connectToDatabase();

  const deleted = await PipelineItemModel.findOneAndDelete({
    _id: itemId,
    userId,
  }).lean();
  if (!deleted) {
    throw new AuthError("Pipeline item not found.", 404);
  }

  await syncPipelineCountOnUser(userId);
}
