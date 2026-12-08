import { isEmailVerificationEnabled } from "@/config/auth/security-policy";
import { maskEmail } from "@/lib/auth/identifiers";
import { getEffectivePlanTier } from "@/lib/auth/entitlements";
import { connectToDatabase } from "@/lib/db/mongodb";
import { OpportunityModel } from "@/models/Opportunity";
import { PolicyChangeAlertModel } from "@/models/PolicyChangeAlert";
import { NotificationLogModel } from "@/models/NotificationLog";
import { UserModel } from "@/models/User";
import {
  UserPreferenceModel,
  type DigestFrequency,
} from "@/models/UserPreference";
import {
  buildBrandedEmailHtml,
  resolveEmailProviderName,
  sendTransactionalEmail,
} from "@/services/notifications/email-provider";
import { rotateOrEnsureUnsubscribeToken } from "@/services/workspace/preferences.service";
import type { AlertMatchPreviewDTO, UserPreferenceDTO } from "@/types/preferences";

function buildOpportunityFilterFromPref(pref: {
  primaryState: string;
  additionalStates: string[];
  includeNationalFederal: boolean;
  categoryCodes: string[];
  entityTypes: string[];
  grantsOnly: boolean;
  govOnly: boolean;
  minAwardUsd: number | null;
}): Record<string, unknown> {
  const conds: Record<string, unknown>[] = [
    { status: { $in: ["open", "upcoming", "ongoing"] } },
  ];

  if (pref.categoryCodes.length > 0) {
    conds.push({
      $or: [
        { primaryCategory: { $in: pref.categoryCodes } },
        { crossListedCategories: { $in: pref.categoryCodes } },
      ],
    });
  }

  const states = Array.from(
    new Set([pref.primaryState, ...pref.additionalStates].filter(Boolean))
  );
  if (states.length > 0) {
    conds.push({
      "geography.states": {
        $in: pref.includeNationalFederal ? [...states, "ALL"] : states,
      },
    });
  }

  if (pref.entityTypes.length > 0) {
    conds.push({ audienceTypes: { $in: pref.entityTypes } });
  }
  if (pref.grantsOnly) {
    conds.push({ isLoanNotGrant: { $ne: true } });
  }
  if (pref.govOnly) {
    conds.push({ sourceClassification: "government" });
  }
  if (typeof pref.minAwardUsd === "number" && pref.minAwardUsd > 0) {
    conds.push({ "benefitAmount.maxAmount": { $gte: pref.minAwardUsd } });
  }

  return conds.length === 1 ? conds[0] : { $and: conds };
}

export async function getAlertMatchPreview(
  pref: UserPreferenceDTO
): Promise<AlertMatchPreviewDTO> {
  await connectToDatabase();

  const oppFilter = buildOpportunityFilterFromPref(pref);
  const now = new Date();
  const maxDays =
    pref.notifyDeadlineDaysBefore.length > 0
      ? Math.max(...pref.notifyDeadlineDaysBefore)
      : 14;
  const deadlineHorizon = new Date(
    now.getTime() + maxDays * 24 * 60 * 60 * 1000
  );

  const deadlineFilter: Record<string, unknown> = {
    $and: [
      oppFilter,
      { "dates.closeDate": { $gte: now, $lte: deadlineHorizon } },
    ],
  };

  const alertFilter: Record<string, unknown> =
    pref.categoryCodes.length > 0
      ? { primaryCategory: { $in: pref.categoryCodes } }
      : {};

  const [
    matchingOpportunitiesCount,
    upcomingDeadlinesCount,
    policyAlertsCount,
    rawOpps,
    rawAlerts,
  ] = await Promise.all([
    OpportunityModel.countDocuments(oppFilter),
    OpportunityModel.countDocuments(deadlineFilter),
    pref.notifyPolicyChanges
      ? PolicyChangeAlertModel.countDocuments(alertFilter)
      : Promise.resolve(0),
    OpportunityModel.find(oppFilter)
      .sort({ "dates.closeDate": 1, lastVerifiedAt: -1 })
      .limit(6)
      .select(
        "slug title primaryCategory dates.closeDate isLoanNotGrant officialApplicationUrl officialSourceUrl"
      )
      .lean(),
    pref.notifyPolicyChanges
      ? PolicyChangeAlertModel.find(alertFilter)
          .sort({ publicationDate: -1 })
          .limit(4)
          .select("documentNumber title agencySlug primaryCategory publicationDate htmlUrl")
          .lean()
      : Promise.resolve([]),
  ]);

  return {
    matchingOpportunitiesCount,
    upcomingDeadlinesCount,
    policyAlertsCount,
    sampleOpportunities: (rawOpps as Array<Record<string, unknown>>).map((o) => {
      const dates = (o.dates as Record<string, unknown> | undefined) ?? {};
      return {
        id: String(o._id),
        slug: String(o.slug ?? ""),
        title: String(o.title ?? ""),
        primaryCategory: String(o.primaryCategory ?? ""),
        closeDate: dates.closeDate
          ? new Date(String(dates.closeDate)).toISOString()
          : null,
        isLoanNotGrant: Boolean(o.isLoanNotGrant),
        officialUrl: String(
          o.officialApplicationUrl || o.officialSourceUrl || ""
        ),
      };
    }),
    samplePolicyAlerts: (rawAlerts as Array<Record<string, unknown>>).map(
      (a) => ({
        documentNumber: String(a.documentNumber ?? ""),
        title: String(a.title ?? ""),
        agencySlug: String(a.agencySlug ?? ""),
        primaryCategory: String(a.primaryCategory ?? ""),
        publicationDate: a.publicationDate
          ? new Date(String(a.publicationDate)).toISOString()
          : "",
        htmlUrl: String(a.htmlUrl ?? ""),
      })
    ),
  };
}

function minIntervalMsForFrequency(freq: DigestFrequency): number {
  switch (freq) {
    case "realtime":
      return 60 * 60 * 1000;
    case "daily":
      return 22 * 60 * 60 * 1000;
    case "weekly":
      return 6 * 24 * 60 * 60 * 1000;
    case "monthly":
      return 28 * 24 * 60 * 60 * 1000;
    case "paused":
      return Number.POSITIVE_INFINITY;
  }
}

function buildDedupeBucket(freq: DigestFrequency, now: Date): string {
  const iso = now.toISOString();
  if (freq === "realtime") return iso.slice(0, 13); // YYYY-MM-DDTHH
  if (freq === "daily") return iso.slice(0, 10); // YYYY-MM-DD
  if (freq === "monthly") return iso.slice(0, 7); // YYYY-MM
  // Weekly bucket
  const startOfYear = new Date(Date.UTC(now.getUTCFullYear(), 0, 1));
  const weekNum = Math.ceil(
    ((now.getTime() - startOfYear.getTime()) / 86400000 +
      startOfYear.getUTCDay() +
      1) /
      7
  );
  return `${now.getUTCFullYear()}-W${String(weekNum).padStart(2, "0")}`;
}

export async function runScheduledAlertDigestBatch(params?: {
  dryRun?: boolean;
  targetUserId?: string;
  baseUrl?: string;
}): Promise<{
  evaluated: number;
  sent: number;
  skippedDuplicateOrWindow: number;
  failed: number;
}> {
  await connectToDatabase();

  const baseUrl = (
    params?.baseUrl ||
    process.env.NEXT_PUBLIC_APP_URL ||
    "http://localhost:3000"
  ).replace(/\/$/, "");

  const prefQuery: Record<string, unknown> = {
    emailEnabled: true,
    digestFrequency: { $ne: "paused" },
  };
  if (params?.targetUserId) {
    prefQuery.userId = params.targetUserId;
  }

  const prefs = await UserPreferenceModel.find(prefQuery).lean();
  const now = new Date();

  let evaluated = 0;
  let sent = 0;
  let skippedDuplicateOrWindow = 0;
  let failed = 0;

  for (const pref of prefs) {
    evaluated += 1;
    const freq = (pref.digestFrequency as DigestFrequency) ?? "monthly";
    const minInterval = minIntervalMsForFrequency(freq);
    const lastSentMs = pref.lastDigestSentAt
      ? new Date(pref.lastDigestSentAt).getTime()
      : 0;
    if (lastSentMs && now.getTime() - lastSentMs < minInterval) {
      skippedDuplicateOrWindow += 1;
      continue;
    }

    const userDoc = await UserModel.findById(pref.userId).lean();
    if (
      !userDoc ||
      userDoc.accountStatus !== "active" ||
      !userDoc.email ||
      (isEmailVerificationEnabled() && !userDoc.emailVerifiedAt)
    ) {
      skippedDuplicateOrWindow += 1;
      continue;
    }

    const effectiveTier = getEffectivePlanTier({
      id: String(userDoc._id),
      planSnapshot: {
        tier: userDoc.planSnapshot?.tier ?? "free",
        status: userDoc.planSnapshot?.status ?? "none",
        billingInterval: userDoc.planSnapshot?.billingInterval ?? null,
        currentPeriodEnd: userDoc.planSnapshot?.currentPeriodEnd
          ? new Date(userDoc.planSnapshot.currentPeriodEnd).toISOString()
          : null,
        cancelAtPeriodEnd: Boolean(userDoc.planSnapshot?.cancelAtPeriodEnd),
      },
    } as never);

    if (effectiveTier === "guest") {
      skippedDuplicateOrWindow += 1;
      continue;
    }

    const preview = await getAlertMatchPreview({
      userId: String(pref.userId),
      primaryState: String(pref.primaryState ?? ""),
      additionalStates: pref.additionalStates ?? [],
      county: String(pref.county ?? ""),
      zip: String(pref.zip ?? ""),
      includeNationalFederal: Boolean(pref.includeNationalFederal ?? true),
      categoryCodes: pref.categoryCodes ?? [],
      entityTypes: (pref.entityTypes as never) ?? [],
      applicantTrack: (pref.applicantTrack as never) ?? "",
      grantsOnly: Boolean(pref.grantsOnly),
      govOnly: Boolean(pref.govOnly),
      minAwardUsd: typeof pref.minAwardUsd === "number" ? pref.minAwardUsd : null,
      savedFinderPresets: [],
      emailEnabled: true,
      digestFrequency: freq,
      preferredSendHourLocal: Number(pref.preferredSendHourLocal ?? 9),
      notifyNewMatchingGrants: Boolean(pref.notifyNewMatchingGrants ?? true),
      notifyDeadlineDaysBefore: pref.notifyDeadlineDaysBefore ?? [14, 3],
      notifyPolicyChanges: Boolean(pref.notifyPolicyChanges ?? true),
      notifyRuleUpdates: Boolean(pref.notifyRuleUpdates ?? true),
      lastDigestSentAt: null,
      updatedAt: now.toISOString(),
    });

    if (
      preview.sampleOpportunities.length === 0 &&
      preview.samplePolicyAlerts.length === 0
    ) {
      skippedDuplicateOrWindow += 1;
      continue;
    }

    const dedupeBucket = buildDedupeBucket(freq, now);
    const subject = `GrabGrant Digest: ${preview.matchingOpportunitiesCount} matching programs & ${preview.upcomingDeadlinesCount} closing soon`;

    if (params?.dryRun) {
      sent += 1;
      continue;
    }

    try {
      await NotificationLogModel.create({
        userId: userDoc._id,
        triggerType: "digest",
        resourceId: "preference_digest",
        dedupeBucket,
        channel: "email",
        recipientMasked: maskEmail(userDoc.email) ?? "",
        subject,
        provider: resolveEmailProviderName(),
        status: "queued",
        sentAt: now,
      });
    } catch (err) {
      // Unique index collision => already delivered for this cadence window
      const code = (err as { code?: number })?.code;
      if (code === 11000) {
        skippedDuplicateOrWindow += 1;
        continue;
      }
      failed += 1;
      continue;
    }

    try {
      const unsubToken = await rotateOrEnsureUnsubscribeToken(
        String(userDoc._id)
      );
      const unsubUrl = `${baseUrl}/api/notifications/unsubscribe?token=${encodeURIComponent(unsubToken)}`;
      const lines = preview.sampleOpportunities.map(
        (o) => `- ${o.title} (${o.isLoanNotGrant ? "Loan" : "Aid/Grant"}): ${o.officialUrl}`
      );
      const alertLines = preview.samplePolicyAlerts.map(
        (a) => `- [${a.agencySlug}] ${a.title}: ${a.htmlUrl}`
      );

      const textBody = [
        `Hi ${userDoc.fullName || "there"},`,
        "",
        `Here is your GrabGrant digest (${preview.matchingOpportunitiesCount} total matches, ${preview.upcomingDeadlinesCount} upcoming deadlines):`,
        "",
        ...lines,
        ...(alertLines.length > 0
          ? ["", "Recent Policy Alerts:", ...alertLines]
          : []),
        "",
        "Direct official .gov links only — GrabGrant never charges filing fees.",
        `Manage alerts: ${baseUrl}/dashboard/preferences`,
        `One-click unsubscribe: ${unsubUrl}`,
      ].join("\n");

      const htmlBody = buildBrandedEmailHtml({
        eyebrow: "Scheduled Program & Deadline Digest",
        heading: `${preview.matchingOpportunitiesCount} Matching Aid Programs`,
        bodyHtml: `<p style="margin:0 0 14px;">Hi ${userDoc.fullName || "there"},</p>
<p style="margin:0 0 14px;">Here is your GrabGrant digest (<strong>${preview.matchingOpportunitiesCount}</strong> matching programs, <strong>${preview.upcomingDeadlinesCount}</strong> closing soon):</p>
<ul style="margin:0 0 18px;padding-left:20px;">${preview.sampleOpportunities
          .map(
            (o) =>
              `<li style="margin:6px 0;"><a href="${o.officialUrl}" style="color:#5c371d;font-weight:600;">${o.title}</a> (${o.isLoanNotGrant ? "Repayable Loan" : "Aid/Grant"})</li>`
          )
          .join("")}</ul>
${
  preview.samplePolicyAlerts.length > 0
    ? `<p style="margin:0 0 8px;"><strong>Recent Policy Alerts:</strong></p><ul style="margin:0 0 18px;padding-left:20px;">${preview.samplePolicyAlerts
        .map(
          (a) =>
            `<li style="margin:6px 0;"><a href="${a.htmlUrl}" style="color:#5c371d;">${a.title}</a> (${a.agencySlug})</li>`
        )
        .join("")}</ul>`
    : ""
}
<p style="margin:0;"><a href="${baseUrl}/dashboard/preferences" style="display:inline-block;background-color:#5c371d;color:#ffffff;text-decoration:none;font-weight:600;font-size:13px;padding:10px 20px;border-radius:9999px;">Manage Alert Preferences</a></p>`,
        footerHtml: `Official portals prioritized — GrabGrant never charges filing fees. <a href="${baseUrl}/dashboard/preferences" style="color:#5c371d;">Manage preferences</a> &middot; <a href="${unsubUrl}" style="color:#5c371d;">Unsubscribe</a>`,
      });

      const res = await sendTransactionalEmail({
        to: userDoc.email,
        subject,
        text: textBody,
        html: htmlBody,
      });

      await NotificationLogModel.updateOne(
        {
          userId: userDoc._id,
          triggerType: "digest",
          resourceId: "preference_digest",
          dedupeBucket,
        },
        {
          $set: {
            status: "sent",
            providerMessageId: res.messageId || "",
            sentAt: new Date(),
          },
        }
      );

      await UserPreferenceModel.updateOne(
        { _id: pref._id },
        { $set: { lastDigestSentAt: now } }
      );
      sent += 1;
    } catch (sendErr) {
      failed += 1;
      await NotificationLogModel.updateOne(
        {
          userId: userDoc._id,
          triggerType: "digest",
          resourceId: "preference_digest",
          dedupeBucket,
        },
        {
          $set: {
            status: "failed",
            errorSummary:
              sendErr instanceof Error ? sendErr.message : "Email send failed",
          },
        }
      );
    }
  }

  return { evaluated, sent, skippedDuplicateOrWindow, failed };
}
