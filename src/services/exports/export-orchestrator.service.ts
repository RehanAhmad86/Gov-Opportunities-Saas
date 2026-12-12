import mongoose from "mongoose";
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import {
  assertQuotaAllowance,
  getUserEntitlementSummary,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import { AuthError, getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { formatCompactUsd } from "@/lib/formatting/display";
import {
  ExportLogModel,
  type PdfQuotaKey,
  type PdfTemplateType,
} from "@/models/ExportLog";
import { OpportunityModel, type OpportunityDoc } from "@/models/Opportunity";
import { PipelineItemModel, type PipelineItemDoc } from "@/models/PipelineItem";
import { SecurityAuditLogModel } from "@/models/SecurityAuditLog";
import { UserModel } from "@/models/User";
import {
  buildBriefTargetFromDocs,
  buildComparisonMatrixPdf,
  buildOpportunityPacketPdf,
  buildPipelineStatusPdf,
  buildReadinessChecklistPdf,
  type CompareProgramRow,
  type GeneratedPdfResult,
} from "@/services/exports/pdf-generator.service";
import { listAndSeedReadinessItems } from "@/services/workspace/readiness.service";
import type { ExportLogDTO } from "@/types/workspace";

const USAGE_FIELD_BY_QUOTA: Record<
  PdfQuotaKey,
  | "usage.pdfReportsUsedThisWindow"
  | "usage.pdfBriefsUsedThisWindow"
  | "usage.pdfComparesUsedThisWindow"
> = {
  pdfReport: "usage.pdfReportsUsedThisWindow",
  pdfBrief: "usage.pdfBriefsUsedThisWindow",
  pdfCompare: "usage.pdfComparesUsedThisWindow",
};

function formatUtcShort(value: Date | string | null | undefined): string {
  if (!value) return "Rolling / Ongoing";
  const d = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(d.getTime())) return "Rolling / Ongoing";
  return d.toISOString().slice(0, 10);
}

async function resolveTargetForId(params: {
  userId: string;
  idOrSlug: string;
}): Promise<{
  pipelineItem: (PipelineItemDoc & { _id: unknown }) | null;
  opportunity: (OpportunityDoc & { _id: unknown }) | null;
}> {
  const { userId, idOrSlug } = params;
  const isObjId = mongoose.Types.ObjectId.isValid(idOrSlug);

  if (isObjId) {
    // 1. Check user's own PipelineItem first (strict { _id, userId } IDOR check!)
    const ownPipe = await PipelineItemModel.findOne({
      _id: idOrSlug,
      userId,
    }).lean();
    if (ownPipe) {
      let linkedOpp: (OpportunityDoc & { _id: unknown }) | null = null;
      if (ownPipe.opportunityId) {
        linkedOpp = (await OpportunityModel.findById(
          ownPipe.opportunityId
        ).lean()) as (OpportunityDoc & { _id: unknown }) | null;
      }
      return {
        pipelineItem: ownPipe as PipelineItemDoc & { _id: unknown },
        opportunity: linkedOpp,
      };
    }

    // 2. Otherwise check public Opportunity catalog by _id
    const catOpp = await OpportunityModel.findById(idOrSlug).lean();
    if (catOpp) {
      const matchingPipe = await PipelineItemModel.findOne({
        userId,
        opportunityId: catOpp._id,
      }).lean();
      return {
        pipelineItem:
          (matchingPipe as (PipelineItemDoc & { _id: unknown }) | null) ?? null,
        opportunity: catOpp as OpportunityDoc & { _id: unknown },
      };
    }

    // Never reveal whether another user owns that PipelineItem _id
    throw new AuthError("Requested grant or pipeline item was not found.", 404);
  }

  // 3. Slug lookup in Opportunity catalog
  const slugOpp = await OpportunityModel.findOne({ slug: idOrSlug }).lean();
  if (!slugOpp) {
    throw new AuthError("Requested grant or pipeline item was not found.", 404);
  }

  const matchingPipe = await PipelineItemModel.findOne({
    userId,
    opportunityId: slugOpp._id,
  }).lean();

  return {
    pipelineItem:
      (matchingPipe as (PipelineItemDoc & { _id: unknown }) | null) ?? null,
    opportunity: slugOpp as OpportunityDoc & { _id: unknown },
  };
}

async function prepareAuthorizedExportContext(params: {
  quotaKey: PdfQuotaKey;
  ipHash: string;
}) {
  await connectToDatabase();

  const initialSession = await getCurrentUser();
  if (!initialSession) {
    throw new AuthError("Please sign in to export PDFs.", 401);
  }

  await refreshUsageWindowIfExpired(initialSession.user.id);
  const refreshedSession = (await getCurrentUser()) ?? initialSession;
  const user = refreshedSession.user;

  // Enforce 20 PDF exports / hour per user to prevent CPU saturation
  const rl = await checkRateLimit({
    key: `pdf_export:${user.id}`,
    maxAttempts: 20,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    throw new AuthError(
      `PDF rate limit reached. Please wait ${rl.retryAfterSeconds}s before exporting again.`,
      429
    );
  }

  const quota = assertQuotaAllowance(user, params.quotaKey, 1);
  const summary = getUserEntitlementSummary(user);

  return { user, quota, tier: summary.tier, entitlements: summary.entitlements, ipHash: params.ipHash };
}

async function recordSuccessfulExport(params: {
  userId: string;
  templateType: PdfTemplateType;
  quotaKey: PdfQuotaKey;
  result: GeneratedPdfResult;
  filtersSummary: string;
  ipHash: string;
  userAgentSummary: string;
}): Promise<void> {
  const usageIncField = USAGE_FIELD_BY_QUOTA[params.quotaKey];
  const now = new Date();

  await Promise.all([
    UserModel.updateOne(
      { _id: params.userId },
      {
        $inc: { [usageIncField]: 1 },
        $set: { "usage.lastPdfExportAt": now },
      }
    ),
    ExportLogModel.create({
      userId: params.userId,
      templateType: params.templateType,
      quotaKey: params.quotaKey,
      filename: params.result.filename,
      titleSummary: params.result.titleSummary.slice(0, 195),
      itemCount: params.result.itemCount,
      targetIds: params.result.targetIds.slice(0, 50),
      filtersSummary: params.filtersSummary.slice(0, 295),
      byteSize: params.result.buffer.byteLength,
      status: "generated",
    }),
    SecurityAuditLogModel.create({
      userId: params.userId,
      actorId: params.userId,
      eventType: "EXPORT_PDF",
      resourceType: params.templateType,
      resourceId: params.result.targetIds.slice(0, 4).join(","),
      ipHash: params.ipHash,
      userAgentSummary: params.userAgentSummary,
      metadata: {
        filename: params.result.filename,
        itemCount: params.result.itemCount,
        byteSize: params.result.buffer.byteLength,
      },
    }),
  ]);
}

export async function generateAuthorizedPipelinePdf(params: {
  stages: string[];
  categories: string[];
  includeNotes: boolean;
  ipHash: string;
  userAgentSummary: string;
}): Promise<GeneratedPdfResult> {
  const ctx = await prepareAuthorizedExportContext({
    quotaKey: "pdfReport",
    ipHash: params.ipHash,
  });

  const query: Record<string, unknown> = { userId: ctx.user.id };
  if (params.stages.length > 0) {
    query.stage = { $in: params.stages };
  }
  if (params.categories.length > 0) {
    query.primaryCategory = { $in: params.categories };
  }

  const items = await PipelineItemModel.find(query)
    .sort({ priority: 1, customDeadlineAt: 1, updatedAt: -1 })
    .lean();

  const filterParts: string[] = [];
  if (params.stages.length > 0) filterParts.push(`Stages: ${params.stages.join(", ")}`);
  if (params.categories.length > 0) filterParts.push(`Categories: ${params.categories.join(", ")}`);
  const filtersSummary =
    filterParts.length > 0 ? filterParts.join(" | ") : "All saved stages & categories";

  const result = await buildPipelineStatusPdf({
    userName: ctx.user.fullName,
    planTier: ctx.user.planSnapshot.tier,
    items: items as Array<PipelineItemDoc & { _id: unknown }>,
    filtersSummary,
    includeNotes: params.includeNotes,
  });

  await recordSuccessfulExport({
    userId: ctx.user.id,
    templateType: "pipeline",
    quotaKey: "pdfReport",
    result,
    filtersSummary,
    ipHash: ctx.ipHash,
    userAgentSummary: params.userAgentSummary,
  });

  return result;
}

export async function generateAuthorizedOpportunityPdf(params: {
  idOrSlug: string;
  ipHash: string;
  userAgentSummary: string;
}): Promise<GeneratedPdfResult> {
  const ctx = await prepareAuthorizedExportContext({
    quotaKey: "pdfBrief",
    ipHash: params.ipHash,
  });

  const resolved = await resolveTargetForId({
    userId: ctx.user.id,
    idOrSlug: params.idOrSlug,
  });

  const target = buildBriefTargetFromDocs(resolved);
  const result = await buildOpportunityPacketPdf({
    userName: ctx.user.fullName,
    planTier: ctx.user.planSnapshot.tier,
    target,
  });

  await recordSuccessfulExport({
    userId: ctx.user.id,
    templateType: "opportunity",
    quotaKey: "pdfBrief",
    result,
    filtersSummary: `Single Packet: ${params.idOrSlug}`,
    ipHash: ctx.ipHash,
    userAgentSummary: params.userAgentSummary,
  });

  return result;
}

export async function generateAuthorizedComparePdf(params: {
  ids: string[];
  ipHash: string;
  userAgentSummary: string;
}): Promise<GeneratedPdfResult> {
  const ctx = await prepareAuthorizedExportContext({
    quotaKey: "pdfCompare",
    ipHash: params.ipHash,
  });

  if (params.ids.length > ctx.entitlements.compareMaxItems) {
    throw new AuthError(
      `Your ${ctx.tier.toUpperCase()} plan supports comparing up to ${ctx.entitlements.compareMaxItems} programs at once.`,
      403
    );
  }

  const rows: CompareProgramRow[] = [];
  for (const idOrSlug of params.ids) {
    const resolved = await resolveTargetForId({
      userId: ctx.user.id,
      idOrSlug,
    });
    const { pipelineItem, opportunity } = resolved;
    const catCode =
      pipelineItem?.primaryCategory ?? opportunity?.primaryCategory ?? "01";
    const catMeta = getRegisteredCategoryByCode(catCode);

    const benefitRange =
      opportunity?.benefitAmount?.displayText ||
      (pipelineItem?.estimatedAwardUsd
        ? `Est. ${formatCompactUsd(pipelineItem.estimatedAwardUsd)}`
        : "Varies / Check agency portal");

    const statesList = opportunity?.geography?.states ?? [];
    const statesSummary =
      statesList.length > 0
        ? `${statesList.slice(0, 6).join(", ")}${statesList.length > 6 ? ` +${statesList.length - 6}` : ""}`
        : opportunity?.geography?.scope || "See agency rules";

    const docs =
      pipelineItem?.checklistItems?.length
        ? pipelineItem.checklistItems.map((c) => c.label)
        : opportunity?.requiredDocuments ?? [];

    rows.push({
      id: String(pipelineItem?._id ?? opportunity?._id ?? idOrSlug),
      title: pipelineItem?.title || opportunity?.title || "Program",
      department:
        pipelineItem?.department || opportunity?.department || "See official portal",
      categoryTitle: catMeta ? catMeta.title : `Category ${catCode}`,
      governmentLevel: (opportunity?.geography?.level || "Federal / State")
        .replace(/_/g, " ")
        .replace(/\b[a-z]/g, (c) => c.toUpperCase()),
      statesSummary,
      status: (opportunity?.status || "Tracked")
        .replace(/_/g, " ")
        .replace(/\b[a-z]/g, (c) => c.toUpperCase()),
      aidTypeLabel:
        (pipelineItem?.isLoanNotGrant ?? opportunity?.isLoanNotGrant)
          ? "REPAYABLE LOAN"
          : "Grant / Non-Repayable Aid",
      isLoanNotGrant: Boolean(
        pipelineItem?.isLoanNotGrant ?? opportunity?.isLoanNotGrant
      ),
      benefitRange,
      closeDateText: formatUtcShort(
        pipelineItem?.customDeadlineAt ??
          pipelineItem?.agencyCloseDate ??
          opportunity?.dates?.closeDate
      ),
      eligibilitySummary:
        opportunity?.eligibility?.summary ||
        opportunity?.eligibility?.incomeRequirements ||
        "Check full eligibility terms on official portal.",
      docsSummary:
        docs.length > 0
          ? `${docs.length} docs (${docs.slice(0, 3).join("; ")}${docs.length > 3 ? "; ..." : ""})`
          : "See agency checklist",
      pipelineStageText: pipelineItem
        ? `Stage: ${pipelineItem.stage} (${pipelineItem.checklistItems.filter((c) => c.completed).length}/${pipelineItem.checklistItems.length} docs)`
        : "Not yet saved to pipeline",
      officialUrl:
        opportunity?.officialApplicationUrl ||
        pipelineItem?.officialUrl ||
        opportunity?.officialSourceUrl ||
        "",
    });
  }

  const result = await buildComparisonMatrixPdf({
    userName: ctx.user.fullName,
    planTier: ctx.user.planSnapshot.tier,
    programs: rows,
  });

  await recordSuccessfulExport({
    userId: ctx.user.id,
    templateType: "compare",
    quotaKey: "pdfCompare",
    result,
    filtersSummary: `Compared ${rows.length} programs`,
    ipHash: ctx.ipHash,
    userAgentSummary: params.userAgentSummary,
  });

  return result;
}

export async function generateAuthorizedReadinessPdf(params: {
  ipHash: string;
  userAgentSummary: string;
}): Promise<GeneratedPdfResult> {
  const ctx = await prepareAuthorizedExportContext({
    quotaKey: "pdfBrief",
    ipHash: params.ipHash,
  });

  if (ctx.entitlements.readinessTrackerLevel === "none") {
    throw new AuthError(
      "Document Readiness PDF exports require a Basic ($19)+ membership plan.",
      403
    );
  }

  const data = await listAndSeedReadinessItems(ctx.user);
  const readyCount = data.items.filter((i) => i.status === "ready").length;
  const result = await buildReadinessChecklistPdf({
    userName: ctx.user.fullName,
    planTier: ctx.user.planSnapshot.tier,
    accessLevel: data.level,
    items: data.items,
  });

  await recordSuccessfulExport({
    userId: ctx.user.id,
    templateType: "readiness",
    quotaKey: "pdfBrief",
    result,
    filtersSummary: `${readyCount}/${data.items.length} documents ready (${data.level})`,
    ipHash: ctx.ipHash,
    userAgentSummary: params.userAgentSummary,
  });

  return result;
}

export async function listUserExportLogs(
  userId: string,
  limit = 25
): Promise<ExportLogDTO[]> {
  await connectToDatabase();
  const docs = await ExportLogModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .lean();

  return docs.map((d) => ({
    id: String(d._id),
    templateType: d.templateType,
    quotaKey: d.quotaKey,
    filename: d.filename,
    titleSummary: d.titleSummary || d.filename,
    itemCount: d.itemCount,
    filtersSummary: d.filtersSummary || "",
    byteSize: d.byteSize,
    status: d.status,
    createdAt: new Date(d.createdAt).toISOString(),
  }));
}
