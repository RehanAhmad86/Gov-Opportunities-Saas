import { sha256Hex } from "@/lib/auth/crypto";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import { OpportunityModel } from "@/models/Opportunity";
import { PipelineItemModel } from "@/models/PipelineItem";
import { RenewalTrackerModel } from "@/models/RenewalTracker";
import { UserModel } from "@/models/User";
import { UserPreferenceModel } from "@/models/UserPreference";

function escapeIcsText(val: string): string {
  return val
    .replace(/\\/g, "\\\\")
    .replace(/\r?\n/g, "\\n")
    .replace(/,/g, "\\,")
    .replace(/;/g, "\\;");
}

function formatIcsDateOnly(d: Date): string {
  const y = d.getUTCFullYear();
  const m = String(d.getUTCMonth() + 1).padStart(2, "0");
  const day = String(d.getUTCDate()).padStart(2, "0");
  return `${y}${m}${day}`;
}

function formatIcsUtcStamp(d: Date): string {
  return d
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}Z$/, "Z");
}

export async function generateUserCalendarIcsFeed(
  rawToken: string,
  baseUrl: string
): Promise<string> {
  if (!rawToken || rawToken.length < 20) {
    throw new AuthError("Invalid calendar feed token.", 401);
  }

  await connectToDatabase();
  const tokenHash = sha256Hex(rawToken);
  const userDoc = await UserModel.findOne({
    "calendarFeed.tokenHash": tokenHash,
    "calendarFeed.enabled": true,
    accountStatus: "active",
  }).lean();

  if (!userDoc) {
    throw new AuthError("Calendar feed token is invalid or revoked.", 401);
  }

  const userDto = serializeAuthUser(
    userDoc as unknown as Record<string, unknown>
  );
  const { entitlements } = getUserEntitlementSummary(userDto);
  if (entitlements.icsFeedMode !== "live_feed") {
    throw new AuthError(
      "Active Professional or Premium plan required for live calendar feeds.",
      403
    );
  }

  const pref = await UserPreferenceModel.findOne({ userId: userDoc._id }).lean();
  const now = new Date();
  const horizon = new Date(now.getTime() + 90 * 24 * 60 * 60 * 1000);

  const conds: Record<string, unknown>[] = [
    { status: { $in: ["open", "upcoming", "ongoing"] } },
    { "dates.closeDate": { $gte: now, $lte: horizon } },
  ];

  if (pref?.categoryCodes && pref.categoryCodes.length > 0) {
    conds.push({
      $or: [
        { primaryCategory: { $in: pref.categoryCodes } },
        { crossListedCategories: { $in: pref.categoryCodes } },
      ],
    });
  }

  if (pref?.primaryState) {
    conds.push({
      "geography.states": { $in: [pref.primaryState, "ALL"] },
    });
  }
  if (pref?.grantsOnly) {
    conds.push({ isLoanNotGrant: { $ne: true } });
  }

  const [deadlines, pipelineDeadlines, renewals] = await Promise.all([
    OpportunityModel.find({ $and: conds })
      .sort({ "dates.closeDate": 1 })
      .limit(40)
      .select(
        "slug title department primaryCategory dates.closeDate officialApplicationUrl officialSourceUrl"
      )
      .lean(),
    PipelineItemModel.find({
      userId: userDoc._id,
      stage: { $nin: ["awarded", "archived"] },
      customDeadlineAt: { $gte: now, $lte: horizon },
    })
      .select("title department officialUrl customDeadlineAt")
      .lean(),
    RenewalTrackerModel.find({
      userId: userDoc._id,
      status: "active",
      nextRenewalDate: { $gte: now, $lte: horizon },
    })
      .select("programTitle isSamUei officialPortalUrl nextRenewalDate")
      .lean(),
  ]);

  const cleanBase = baseUrl.replace(/\/$/, "");
  const stamp = formatIcsUtcStamp(now);
  const events: string[] = [];

  for (const p of pipelineDeadlines) {
    if (!p.customDeadlineAt) continue;
    const d = new Date(p.customDeadlineAt);
    const nextDay = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    events.push(
      [
        "BEGIN:VEVENT",
        `UID:fga-pipe-${String(p._id)}@grabgrant.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${formatIcsDateOnly(d)}`,
        `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
        `SUMMARY:${escapeIcsText(`My Application Deadline: ${p.title}`)}`,
        `DESCRIPTION:${escapeIcsText(`Department: ${p.department || "Official Portal"}\nPortal: ${p.officialUrl}`)}`,
        `URL:${p.officialUrl || `${cleanBase}/dashboard/pipeline`}`,
        "END:VEVENT",
      ].join("\r\n")
    );
  }

  for (const r of renewals) {
    const d = new Date(r.nextRenewalDate);
    const nextDay = new Date(d.getTime() + 24 * 60 * 60 * 1000);
    events.push(
      [
        "BEGIN:VEVENT",
        `UID:fga-renew-${String(r._id)}@grabgrant.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${formatIcsDateOnly(d)}`,
        `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
        `SUMMARY:${escapeIcsText(`${r.isSamUei ? "SAM.gov UEI" : "Benefit"} Renewal: ${r.programTitle}`)}`,
        `DESCRIPTION:${escapeIcsText(`Recertification / renewal due. Portal: ${r.officialPortalUrl || cleanBase + "/dashboard/calculators"}`)}`,
        `URL:${r.officialPortalUrl || `${cleanBase}/dashboard/calculators`}`,
        "END:VEVENT",
      ].join("\r\n")
    );
  }

  for (const item of deadlines) {
    const closeDate = item.dates?.closeDate
      ? new Date(item.dates.closeDate)
      : null;
    if (!closeDate) continue;

    const nextDay = new Date(closeDate.getTime() + 24 * 60 * 60 * 1000);
    const officialUrl =
      item.officialApplicationUrl ||
      item.officialSourceUrl ||
      `${cleanBase}/opportunities/${item.slug}`;

    events.push(
      [
        "BEGIN:VEVENT",
        `UID:fga-opp-${String(item._id)}@grabgrant.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${formatIcsDateOnly(closeDate)}`,
        `DTEND;VALUE=DATE:${formatIcsDateOnly(nextDay)}`,
        `SUMMARY:${escapeIcsText(`Deadline: ${item.title}`)}`,
        `DESCRIPTION:${escapeIcsText(`Agency: ${item.department || "Official Portal"}\nOfficial Link: ${officialUrl}`)}`,
        `URL:${officialUrl}`,
        "END:VEVENT",
      ].join("\r\n")
    );
  }

  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//GrabGrant//Deadline Calendar Feed//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "X-WR-CALNAME:GrabGrant Deadlines & Alerts",
    ...events,
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
