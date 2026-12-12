import { randomUUID } from "node:crypto";
import { Types } from "mongoose";
import { getAppealGuideForCategory } from "@/config/compliance/appeal-windows";
import { getRegisteredCategoryByCode } from "@/config/categories/category-registry";
import { checkRateLimit } from "@/lib/auth/csrf-and-ratelimit";
import {
  assertQuotaAllowance,
  getEffectivePlanTier,
  refreshUsageWindowIfExpired,
} from "@/lib/auth/entitlements";
import { AuthError, getCurrentUser } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  AdminFulfillRequestInput,
  CreateMissingGrantRequestInput,
} from "@/lib/validation/phase6-schemas";
import {
  MissingGrantRequestModel,
  type ApplicantProfile,
  type ConciergeRequestStatus,
} from "@/models/MissingGrantRequest";
import { OpportunityModel } from "@/models/Opportunity";
import {
  PipelineItemModel,
  type PipelinePriority,
} from "@/models/PipelineItem";
import { SecurityAuditLogModel } from "@/models/SecurityAuditLog";
import { SITE_ORIGIN } from "@/lib/seo/indexability";
import { UserModel } from "@/models/User";
import {
  buildBrandedEmailHtml,
  getSupportInboxEmail,
  sendTransactionalEmail,
} from "@/services/notifications/email-provider";
import { serializePipelineItem } from "@/services/workspace/pipeline.service";
import type { AuthUserDTO } from "@/types/auth";
import type {
  AdminRequestQueueItemDTO,
  CuratedOptionDTO,
  MissingGrantRequestDTO,
  PipelineItemDTO,
} from "@/types/workspace";

function toIsoOrNull(val: unknown): string | null {
  if (!val) return null;
  const d = new Date(String(val));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function serializeOption(raw: Record<string, unknown>): CuratedOptionDTO {
  return {
    id: String(raw.id ?? ""),
    title: String(raw.title ?? ""),
    administeringAgency: String(raw.administeringAgency ?? ""),
    officialUrl: String(raw.officialUrl ?? ""),
    primaryCategory: String(raw.primaryCategory ?? "01"),
    isLoanNotGrant: Boolean(raw.isLoanNotGrant),
    estimatedBenefitText: String(raw.estimatedBenefitText ?? ""),
    estimatedAmountUsd:
      typeof raw.estimatedAmountUsd === "number" ? raw.estimatedAmountUsd : null,
    eligibilityHighlight: String(raw.eligibilityHighlight ?? ""),
    deadlineDate: toIsoOrNull(raw.deadlineDate),
    importedPipelineItemId: raw.importedPipelineItemId
      ? String(raw.importedPipelineItemId)
      : null,
    promotedOpportunityId: raw.promotedOpportunityId
      ? String(raw.promotedOpportunityId)
      : null,
  };
}

export function serializeMissingGrantRequest(
  doc: Record<string, unknown>
): MissingGrantRequestDTO {
  const optionsRaw = Array.isArray(doc.curatedOptions) ? doc.curatedOptions : [];
  return {
    id: String(doc._id),
    title: String(doc.title ?? ""),
    applicantProfile: (doc.applicantProfile as ApplicantProfile) ?? "individual_family",
    state: String(doc.state ?? ""),
    countyOrCity: String(doc.countyOrCity ?? ""),
    zip: String(doc.zip ?? ""),
    categoryHints: Array.isArray(doc.categoryHints)
      ? doc.categoryHints.map(String)
      : [],
    needSummary: String(doc.needSummary ?? ""),
    targetAmountUsd:
      typeof doc.targetAmountUsd === "number" ? doc.targetAmountUsd : null,
    deadlineNeededBy: toIsoOrNull(doc.deadlineNeededBy),
    grantsOnlyRequired: Boolean(doc.grantsOnlyRequired),
    status: (doc.status as ConciergeRequestStatus) ?? "submitted",
    userPlanTierAtSubmit: String(doc.userPlanTierAtSubmit ?? "basic"),
    priorityWeight: Number(doc.priorityWeight ?? 1),
    curatedOptions: optionsRaw.map((o) =>
      serializeOption(o as Record<string, unknown>)
    ),
    staffResponseNote: String(doc.staffResponseNote ?? ""),
    fulfilledAt: toIsoOrNull(doc.fulfilledAt),
    createdAt: toIsoOrNull(doc.createdAt) ?? new Date().toISOString(),
    updatedAt: toIsoOrNull(doc.updatedAt) ?? new Date().toISOString(),
  };
}

export async function listMemberMissingGrantRequests(
  userId: string
): Promise<MissingGrantRequestDTO[]> {
  await connectToDatabase();
  const docs = await MissingGrantRequestModel.find({ userId })
    .sort({ createdAt: -1 })
    .limit(50)
    .lean();

  return (docs as Array<Record<string, unknown>>).map(serializeMissingGrantRequest);
}

export async function getMemberMissingGrantRequest(
  userId: string,
  requestId: string
): Promise<MissingGrantRequestDTO> {
  if (!Types.ObjectId.isValid(requestId)) {
    throw new AuthError("Invalid request id.", 400);
  }
  await connectToDatabase();
  const doc = await MissingGrantRequestModel.findOne({
    _id: requestId,
    userId,
  }).lean();
  if (!doc) {
    throw new AuthError("Request not found.", 404);
  }
  return serializeMissingGrantRequest(doc as unknown as Record<string, unknown>);
}

export async function createMemberMissingGrantRequest(params: {
  initialUser: AuthUserDTO;
  input: CreateMissingGrantRequestInput;
}): Promise<MissingGrantRequestDTO> {
  await connectToDatabase();
  await refreshUsageWindowIfExpired(params.initialUser.id);

  const refreshedSession = await getCurrentUser();
  const user = refreshedSession?.user ?? params.initialUser;

  const rl = await checkRateLimit({
    key: `concierge_req:${user.id}`,
    maxAttempts: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!rl.allowed) {
    throw new AuthError(
      `Hourly request limit reached. Try again in ${rl.retryAfterSeconds}s.`,
      429
    );
  }

  assertQuotaAllowance(user, "conciergeRequest", 1);

  const tier = getEffectivePlanTier(user);
  const priorityWeight =
    tier === "premium" ? 3 : tier === "professional" ? 2 : 1;

  let deadlineDate: Date | null = null;
  if (params.input.deadlineNeededBy) {
    deadlineDate = new Date(params.input.deadlineNeededBy);
    if (Number.isNaN(deadlineDate.getTime())) {
      throw new AuthError("Invalid deadlineNeededBy date.", 400);
    }
  }

  const now = new Date();
  const created = await MissingGrantRequestModel.create({
    userId: user.id,
    userPlanTierAtSubmit: tier === "guest" ? "free" : tier,
    priorityWeight,
    title: params.input.title,
    applicantProfile: params.input.applicantProfile,
    state: params.input.state,
    countyOrCity: params.input.countyOrCity,
    zip: params.input.zip,
    categoryHints: params.input.categoryHints,
    needSummary: params.input.needSummary,
    targetAmountUsd: params.input.targetAmountUsd,
    deadlineNeededBy: deadlineDate,
    grantsOnlyRequired: params.input.grantsOnlyRequired,
    status: "submitted",
  });

  await UserModel.updateOne(
    { _id: user.id },
    {
      $inc: { "usage.conciergeRequestsUsedThisWindow": 1 },
      $set: { "usage.lastConciergeRequestAt": now },
    }
  );

  const requestId = String(created._id);
  const configuredAppUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  const appUrl = configuredAppUrl
    ? configuredAppUrl.replace(/\/$/, "")
    : SITE_ORIGIN;
  const requesterName = (user.fullName || user.displayName || "Member").trim();
  const locationParts = [
    params.input.countyOrCity?.trim(),
    params.input.state,
    params.input.zip?.trim(),
  ].filter(Boolean);
  const locationText = locationParts.join(", ") || "United States";
  const targetAmountText =
    typeof params.input.targetAmountUsd === "number"
      ? `$${params.input.targetAmountUsd.toLocaleString("en-US")}`
      : "Not specified";
  const deadlineText = deadlineDate
    ? deadlineDate.toISOString().slice(0, 10)
    : "Flexible / Ongoing";

  // 1. Alert support/admin team about the new missing-grant research request
  const supportInbox = getSupportInboxEmail();
  void sendTransactionalEmail({
    to: supportInbox,
    ...(user.email ? { replyTo: user.email } : {}),
    subject: `[GrabGrant Research Request] ${params.input.title} (${tier.toUpperCase()})`,
    text: [
      `New Missing-Grant Concierge Request (${requestId})`,
      `Member: ${requesterName} (${user.email || user.phoneMasked || user.id})`,
      `Plan Tier: ${tier.toUpperCase()} (priority weight ${priorityWeight})`,
      `Title: ${params.input.title}`,
      `Profile: ${params.input.applicantProfile} | Location: ${locationText}`,
      `Target Amount: ${targetAmountText} | Needed By: ${deadlineText} | Grants Only: ${params.input.grantsOnlyRequired ? "Yes" : "No"}`,
      "",
      "Need Summary:",
      params.input.needSummary,
      "",
      `Review & fulfill: ${appUrl}/admin/requests`,
    ].join("\n"),
    html: buildBrandedEmailHtml({
      eyebrow: "New Concierge Research Queue Item",
      heading: params.input.title,
      bodyHtml: `<table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;">
        <tr><td style="padding:4px 0;color:#6e5a49;width:130px;">Request ID:</td><td style="padding:4px 0;font-family:monospace;color:#1f140e;">${escapeHtml(requestId)}</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Member:</td><td style="padding:4px 0;font-weight:600;color:#1f140e;">${escapeHtml(requesterName)} (${escapeHtml(user.email || user.phoneMasked || user.id)})</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Plan / Priority:</td><td style="padding:4px 0;color:#1f140e;">${escapeHtml(tier.toUpperCase())} (weight ${priorityWeight})</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Profile &amp; Scope:</td><td style="padding:4px 0;color:#1f140e;">${escapeHtml(params.input.applicantProfile)} · ${escapeHtml(locationText)}</td></tr>
        <tr><td style="padding:4px 0;color:#6e5a49;">Target / Deadline:</td><td style="padding:4px 0;color:#1f140e;">${escapeHtml(targetAmountText)} · ${escapeHtml(deadlineText)}${params.input.grantsOnlyRequired ? " · Grants only" : ""}</td></tr>
      </table>
      <div style="border-radius:12px;border:1px solid #efe5d7;background:#faf6f0;padding:14px 16px;margin-bottom:18px;color:#1f140e;">
        ${escapeHtml(params.input.needSummary).replace(/\n/g, "<br />")}
      </div>
      <p style="margin:0;"><a href="${escapeHtml(appUrl)}/admin/requests" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9999px;">Review in Admin Queue</a></p>`,
      footerHtml: user.email
        ? `Reply directly to contact ${escapeHtml(requesterName)} (${escapeHtml(user.email)}).`
        : undefined,
    }),
  }).catch((err) =>
    console.error("[concierge] admin submit alert failed:", err)
  );

  // 2. Send confirmation receipt to the member if email is linked
  if (user.email) {
    void sendTransactionalEmail({
      to: user.email,
      subject: `GrabGrant Received Your Research Request: ${params.input.title}`,
      text: [
        `Hi ${requesterName},`,
        "",
        `We received your custom grant research request (${requestId}):`,
        `Title: ${params.input.title}`,
        `Location: ${locationText}`,
        "",
        "Our research team checks official federal, state, county/city, and verified nonprofit sources and will email you as soon as matched portals are ready.",
        "",
        `Track status anytime: ${appUrl}/dashboard/requests`,
      ].join("\n"),
      html: buildBrandedEmailHtml({
        eyebrow: "Grant Research Request Received",
        heading: params.input.title,
        bodyHtml: `<p style="margin:0 0 14px;">Hi ${escapeHtml(requesterName)},</p>
        <p style="margin:0 0 14px;">We&apos;ve added your custom research request to our priority queue. Here is a summary for your records:</p>
        <table style="width:100%;border-collapse:collapse;margin-bottom:16px;font-size:13px;background:#faf6f0;border:1px solid #efe5d7;border-radius:12px;">
          <tr><td style="padding:8px 12px;color:#6e5a49;width:130px;">Reference ID:</td><td style="padding:8px 12px;font-family:monospace;color:#1f140e;">${escapeHtml(requestId)}</td></tr>
          <tr><td style="padding:8px 12px;color:#6e5a49;">Coverage:</td><td style="padding:8px 12px;color:#1f140e;">${escapeHtml(locationText)}</td></tr>
          <tr><td style="padding:8px 12px;color:#6e5a49;">Target / Needed By:</td><td style="padding:8px 12px;color:#1f140e;">${escapeHtml(targetAmountText)} · ${escapeHtml(deadlineText)}</td></tr>
        </table>
        <p style="margin:0 0 18px;">Our team verifies direct official government and nonprofit application links (never middleman fees) and will notify you as soon as matches are ready to import into your pipeline.</p>
        <p style="margin:0;"><a href="${escapeHtml(appUrl)}/dashboard/requests" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9999px;">Track Request Status</a></p>`,
      }),
    }).catch((err) =>
      console.error("[concierge] member receipt failed:", err)
    );
  }

  return serializeMissingGrantRequest(
    created.toObject() as unknown as Record<string, unknown>
  );
}

export async function importCuratedOptionToPipeline(params: {
  user: AuthUserDTO;
  requestId: string;
  optionId: string;
  priority: PipelinePriority;
  appealNavigatorEnabled: boolean;
}): Promise<PipelineItemDTO> {
  if (!Types.ObjectId.isValid(params.requestId)) {
    throw new AuthError("Invalid request id.", 400);
  }
  await connectToDatabase();

  const reqDoc = await MissingGrantRequestModel.findOne({
    _id: params.requestId,
    userId: params.user.id,
  });
  if (!reqDoc) {
    throw new AuthError("Missing-grant request not found.", 404);
  }

  const option = reqDoc.curatedOptions.find((o) => o.id === params.optionId);
  if (!option) {
    throw new AuthError("Curated option not found on this request.", 404);
  }

  // If already imported and still in user's pipeline, return cleanly
  if (option.importedPipelineItemId) {
    const existingPipe = await PipelineItemModel.findOne({
      _id: option.importedPipelineItemId,
      userId: params.user.id,
    }).lean();
    if (existingPipe) {
      return serializePipelineItem(
        existingPipe as unknown as Record<string, unknown>,
        params.appealNavigatorEnabled
      );
    }
  }

  assertQuotaAllowance(params.user, "pipeline", 1);

  const checklistItems = [
    {
      id: randomUUID(),
      label: option.eligibilityHighlight
        ? `Verify rule: ${option.eligibilityHighlight.slice(0, 190)}`
        : "Verify program eligibility requirements on official agency portal",
      required: true,
      completed: false,
    },
    {
      id: randomUUID(),
      label: "Gather photo ID, residency proof, and current income/entity docs",
      required: true,
      completed: false,
    },
  ];

  const createdPipe = await PipelineItemModel.create({
    userId: params.user.id,
    opportunityId: option.promotedOpportunityId ?? undefined,
    sourceType: "concierge_option",
    title: option.title,
    department: option.administeringAgency,
    primaryCategory: option.primaryCategory,
    officialUrl: option.officialUrl,
    isLoanNotGrant: Boolean(option.isLoanNotGrant),
    estimatedAwardUsd: option.estimatedAmountUsd ?? null,
    agencyCloseDate: option.deadlineDate ?? null,
    customDeadlineAt: option.deadlineDate ?? null,
    stage: "shortlisted",
    priority: params.priority,
    checklistItems,
    notes: `Sourced via Custom Request: ${reqDoc.title}${
      option.estimatedBenefitText ? ` | Benefit: ${option.estimatedBenefitText}` : ""
    }`,
    stageHistory: [{ fromStage: "", toStage: "shortlisted", changedAt: new Date() }],
  });

  option.importedPipelineItemId = createdPipe._id;
  await reqDoc.save();

  const pipelineCount = await PipelineItemModel.countDocuments({
    userId: params.user.id,
  });
  await UserModel.updateOne(
    { _id: params.user.id },
    { $set: { "usage.savedPipelineCount": pipelineCount } }
  );

  // Preserve unused-import clean check if appeal guide lookup is inside serializePipelineItem
  void getAppealGuideForCategory;

  return serializePipelineItem(
    createdPipe.toObject() as unknown as Record<string, unknown>,
    params.appealNavigatorEnabled
  );
}

export async function listAdminMissingGrantRequests(filters?: {
  status?: ConciergeRequestStatus | "all";
}): Promise<AdminRequestQueueItemDTO[]> {
  await connectToDatabase();
  const query: Record<string, unknown> = {};
  if (filters?.status && filters.status !== "all") {
    query.status = filters.status;
  }

  const docs = await MissingGrantRequestModel.find(query)
    .sort({ priorityWeight: -1, createdAt: 1 })
    .limit(100)
    .lean();

  const userIds = Array.from(new Set(docs.map((d) => String(d.userId))));
  const users = await UserModel.find({ _id: { $in: userIds } })
    .select("fullName email phoneE164")
    .lean();
  const userMap = new Map<
    string,
    {
      fullName?: string | null;
      email?: string | null;
      phoneE164?: string | null;
    }
  >();
  for (const u of users) {
    userMap.set(String(u._id), u);
  }

  return docs.map((d) => {
    const base = serializeMissingGrantRequest(
      d as unknown as Record<string, unknown>
    );
    const owner = userMap.get(String(d.userId));
    return {
      ...base,
      requesterName: owner?.fullName || "Member",
      requesterEmail: owner?.email || owner?.phoneE164 || "No email",
    };
  });
}

function slugifyTitle(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "")
    .slice(0, 64);
}

export async function adminFulfillMissingGrantRequest(params: {
  adminUser: AuthUserDTO;
  requestId: string;
  input: AdminFulfillRequestInput;
  ipHash: string;
  userAgentSummary: string;
}): Promise<MissingGrantRequestDTO> {
  if (!Types.ObjectId.isValid(params.requestId)) {
    throw new AuthError("Invalid request id.", 400);
  }
  await connectToDatabase();

  const reqDoc = await MissingGrantRequestModel.findById(params.requestId);
  if (!reqDoc) {
    throw new AuthError("Missing-grant request not found.", 404);
  }

  const existingById = new Map(
    reqDoc.curatedOptions.map((opt) => [opt.id, opt])
  );
  const now = new Date();
  let promotedAny = false;

  const updatedOptions = [];
  for (const rawOpt of params.input.curatedOptions) {
    const optId = rawOpt.id?.trim() || randomUUID();
    const prev = existingById.get(optId);
    let promotedOppId = prev?.promotedOpportunityId ?? null;

    let parsedDeadline: Date | null = null;
    if (rawOpt.deadlineDate) {
      const d = new Date(rawOpt.deadlineDate);
      if (!Number.isNaN(d.getTime())) parsedDeadline = d;
    }

    if (rawOpt.promoteToCatalog && !promotedOppId) {
      const catMeta = getRegisteredCategoryByCode(rawOpt.primaryCategory);
      const shortHex = randomUUID().slice(0, 8);
      const baseSlug = `${slugifyTitle(rawOpt.title)}-${reqDoc.state.toLowerCase()}-${shortHex}`;
      const isGov = /\.gov(\/|$)/i.test(rawOpt.officialUrl);

      const createdOpp = await OpportunityModel.create({
        canonicalKey: `concierge-${baseSlug}`,
        slug: baseSlug,
        sourceKey: "concierge_curated",
        externalId: `${reqDoc._id}-${optId}`,
        fieldOwnership: "curated",
        primaryCategory: rawOpt.primaryCategory,
        subsection: catMeta?.title || "Curated State & Local Aid",
        tags: ["concierge-verified", reqDoc.state.toLowerCase()],
        entityType: "programme",
        sourceClassification: isGov ? "government" : "nonprofit_community",
        title: rawOpt.title,
        summary:
          rawOpt.eligibilityHighlight ||
          `Curated ${reqDoc.state} assistance option verified by GrabGrant team.`,
        department: rawOpt.administeringAgency,
        geography: {
          country: "US",
          scope: `${reqDoc.state}${reqDoc.countyOrCity ? ` (${reqDoc.countyOrCity})` : ""}`,
          states: [reqDoc.state],
          level: "state",
        },
        audienceTypes: [reqDoc.applicantProfile],
        assistanceType: rawOpt.isLoanNotGrant ? "loan" : "grant",
        isLoanNotGrant: rawOpt.isLoanNotGrant,
        benefitAmount: {
          displayText:
            rawOpt.estimatedBenefitText ||
            (rawOpt.estimatedAmountUsd
              ? `Up to $${rawOpt.estimatedAmountUsd.toLocaleString("en-US")}`
              : "See official portal"),
          maxAmount: rawOpt.estimatedAmountUsd ?? null,
          kind: rawOpt.isLoanNotGrant ? "loan" : "grant",
        },
        eligibility: {
          summary: rawOpt.eligibilityHighlight || "Check official portal criteria.",
        },
        dates: {
          closeDate: parsedDeadline,
          isOngoing: !parsedDeadline,
        },
        status: "open",
        officialApplicationUrl: rawOpt.officialUrl,
        officialSourceUrl: rawOpt.officialUrl,
        dataQualityStatus: "verified",
        lastVerifiedAt: now,
      });

      promotedOppId = createdOpp._id;
      promotedAny = true;
    }

    updatedOptions.push({
      id: optId,
      title: rawOpt.title,
      administeringAgency: rawOpt.administeringAgency,
      officialUrl: rawOpt.officialUrl,
      primaryCategory: rawOpt.primaryCategory,
      isLoanNotGrant: rawOpt.isLoanNotGrant,
      estimatedBenefitText: rawOpt.estimatedBenefitText,
      estimatedAmountUsd: rawOpt.estimatedAmountUsd,
      eligibilityHighlight: rawOpt.eligibilityHighlight,
      deadlineDate: parsedDeadline,
      importedPipelineItemId: prev?.importedPipelineItemId ?? null,
      promotedOpportunityId: promotedOppId,
    });
  }

  const finalStatus: ConciergeRequestStatus =
    promotedAny && params.input.status === "options_sent"
      ? "added_to_catalog"
      : params.input.status;

  reqDoc.status = finalStatus;
  reqDoc.staffResponseNote = params.input.staffResponseNote;
  reqDoc.curatedOptions = updatedOptions as unknown as typeof reqDoc.curatedOptions;
  reqDoc.reviewedByAdminId = new Types.ObjectId(params.adminUser.id);
  if (["options_sent", "added_to_catalog", "closed_no_match"].includes(finalStatus)) {
    reqDoc.fulfilledAt = now;
  }
  await reqDoc.save();

  await SecurityAuditLogModel.create({
    userId: reqDoc.userId,
    actorId: params.adminUser.id,
    eventType: "ADMIN_ACTION",
    resourceType: "missing_grant_request",
    resourceId: String(reqDoc._id),
    ipHash: params.ipHash,
    userAgentSummary: params.userAgentSummary,
    metadata: {
      status: finalStatus,
      optionsCount: updatedOptions.length,
      promotedAny,
    },
  });

  // Notify requester by email cleanly if options were sent or case updated
  if (["options_sent", "added_to_catalog", "closed_no_match"].includes(finalStatus)) {
    const owner = await UserModel.findById(reqDoc.userId)
      .select("fullName email")
      .lean();
    if (owner?.email) {
      const appUrl =
        process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") ||
        "http://localhost:3000";
      const optionLines = updatedOptions
        .map(
          (o, idx) =>
            `${idx + 1}. ${o.title} (${o.administeringAgency}) - ${o.officialUrl}`
        )
        .join("\n");
      const optionHtml = updatedOptions
        .map(
          (o) =>
            `<li style="margin:6px 0"><strong>${escapeHtml(o.title)}</strong> (${escapeHtml(
              o.administeringAgency
            )}) — <a href="${escapeHtml(o.officialUrl)}">Official Portal</a></li>`
        )
        .join("");

      void sendTransactionalEmail({
        to: owner.email,
        subject: `GrabGrant Update on Your Grant Research Request: ${reqDoc.title}`,
        text: `Hi ${owner.fullName || "there"},\n\nYour custom aid research request (${reqDoc.title}) status is now: ${finalStatus}.\n\n${
          params.input.staffResponseNote ? `Researcher Note: ${params.input.staffResponseNote}\n\n` : ""
        }${optionLines ? `Matched Programs:\n${optionLines}\n\n` : ""}View & import directly into your pipeline: ${appUrl}/dashboard/requests\n\nOfficial links only - GrabGrant never charges filing fees.`,
        html: buildBrandedEmailHtml({
          eyebrow: "Grant Research Update",
          heading: reqDoc.title,
          bodyHtml: `<p style="margin:0 0 14px;">Hi ${escapeHtml(owner.fullName || "there")},</p>
            <p style="margin:0 0 14px;">Your custom aid research request (<strong>${escapeHtml(reqDoc.title)}</strong>) status is now <strong>${escapeHtml(finalStatus)}</strong>.</p>
            ${
              params.input.staffResponseNote
                ? `<p style="margin:0 0 14px;"><strong>Researcher Note:</strong> ${escapeHtml(
                    params.input.staffResponseNote
                  )}</p>`
                : ""
            }
            ${optionHtml ? `<ul style="margin:0 0 18px;padding-left:20px;">${optionHtml}</ul>` : ""}
            <p style="margin:0;"><a href="${escapeHtml(appUrl)}/dashboard/requests" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9999px;">Open Dashboard Requests</a></p>`,
        }),
      }).catch((err) => console.error("[concierge] email notify failed:", err));
    }
  }

  return serializeMissingGrantRequest(
    reqDoc.toObject() as unknown as Record<string, unknown>
  );
}
