import { randomUUID, timingSafeEqual } from "node:crypto";
import type { DigestCadence } from "@/config/billing/plan-entitlements";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import { generateSecureToken, hmacIdentifier, sha256Hex } from "@/lib/auth/crypto";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import {
  VALID_AUDIENCES_SET,
  VALID_US_STATES_SET,
  type CreateFinderPresetInput,
  type UpdatePreferenceInput,
} from "@/lib/validation/workspace-schemas";
import type { FinderGoalKey } from "@/lib/validation/platform-query-params";
import { UserModel } from "@/models/User";
import {
  APPLICANT_TRACKS,
  DIGEST_FREQUENCIES,
  UserPreferenceModel,
  type ApplicantTrack,
  type DigestFrequency,
} from "@/models/UserPreference";
import type { AuthUserDTO } from "@/types/auth";
import type { AudienceType, GovLevel } from "@/types/ingestion";
import type { SavedFinderPresetDTO, UserPreferenceDTO } from "@/types/preferences";

export const ALLOWED_FREQUENCIES_BY_CADENCE: Record<DigestCadence, Set<DigestFrequency>> = {
  none: new Set(["paused"]),
  monthly: new Set(["monthly", "paused"]),
  weekly: new Set(["weekly", "monthly", "paused"]),
  daily: new Set(["daily", "weekly", "monthly", "paused"]),
  realtime: new Set(["realtime", "daily", "weekly", "monthly", "paused"]),
};

const MAX_ALLOWABLE_FREQ_FOR_CADENCE: Record<DigestCadence, DigestFrequency> = {
  none: "paused",
  monthly: "monthly",
  weekly: "weekly",
  daily: "daily",
  realtime: "realtime",
};

export function resolveEffectiveDigestFrequency(
  saved: DigestFrequency,
  cadence: DigestCadence
): DigestFrequency {
  if (saved === "paused" || cadence === "none") return "paused";
  const allowed = ALLOWED_FREQUENCIES_BY_CADENCE[cadence];
  if (allowed.has(saved)) return saved;
  return MAX_ALLOWABLE_FREQ_FOR_CADENCE[cadence];
}

function serializePreset(raw: Record<string, unknown>): SavedFinderPresetDTO {
  return {
    id: String(raw.id ?? ""),
    name: String(raw.name ?? ""),
    q: String(raw.q ?? ""),
    state: String(raw.state ?? ""),
    goal: (raw.goal as FinderGoalKey) ?? "all",
    audience: (raw.audience as "" | AudienceType) ?? "",
    level: (raw.level as "" | GovLevel) ?? "",
    grantsOnly: Boolean(raw.grantsOnly),
    govOnly: Boolean(raw.govOnly),
    createdAt: raw.createdAt
      ? new Date(String(raw.createdAt)).toISOString()
      : new Date().toISOString(),
  };
}

const APPLICANT_TRACK_SET = new Set<string>(APPLICANT_TRACKS);
const DIGEST_FREQ_SET = new Set<string>(DIGEST_FREQUENCIES);

export function serializePreference(
  doc: Record<string, unknown>
): UserPreferenceDTO {
  const rawPresets = Array.isArray(doc.savedFinderPresets)
    ? (doc.savedFinderPresets as Array<Record<string, unknown>>)
    : [];

  const rawPrimary = String(doc.primaryState ?? "").trim().toUpperCase();
  const primaryState = VALID_US_STATES_SET.has(rawPrimary) ? rawPrimary : "";

  const additionalStates = Array.from(
    new Set(
      (Array.isArray(doc.additionalStates) ? doc.additionalStates : [])
        .map((s) => String(s ?? "").trim().toUpperCase())
        .filter((s) => VALID_US_STATES_SET.has(s) && s !== primaryState)
    )
  ).slice(0, 10);

  const rawZip = String(doc.zip ?? "").trim();
  const zip = /^\d{5}(-\d{4})?$/.test(rawZip) ? rawZip : "";

  const categoryCodes = Array.from(
    new Set(
      (Array.isArray(doc.categoryCodes) ? doc.categoryCodes : [])
        .map((c) => String(c ?? "").trim())
        .filter((c) => LIVE_CATEGORY_CODES.has(c))
    )
  );

  const entityTypes = Array.from(
    new Set(
      (Array.isArray(doc.entityTypes) ? doc.entityTypes : [])
        .map((a) => String(a ?? "").trim())
        .filter((a) => VALID_AUDIENCES_SET.has(a))
    )
  ) as AudienceType[];

  const rawTrack = String(doc.applicantTrack ?? "").trim();
  const applicantTrack = (
    APPLICANT_TRACK_SET.has(rawTrack) ? rawTrack : ""
  ) as ApplicantTrack;

  const rawFreq = String(doc.digestFrequency ?? "monthly").trim();
  const digestFrequency = (
    DIGEST_FREQ_SET.has(rawFreq) ? rawFreq : "monthly"
  ) as DigestFrequency;

  const rawDeadlines = (
    Array.isArray(doc.notifyDeadlineDaysBefore)
      ? doc.notifyDeadlineDaysBefore
      : [14, 3]
  )
    .map((d) => Number(d))
    .filter((d) => Number.isInteger(d) && d >= 1 && d <= 60);
  const notifyDeadlineDaysBefore = Array.from(
    new Set(rawDeadlines.length > 0 ? rawDeadlines : [14, 3])
  )
    .sort((a, b) => b - a)
    .slice(0, 5);

  const rawHour = Number(doc.preferredSendHourLocal ?? 9);
  const preferredSendHourLocal =
    Number.isInteger(rawHour) && rawHour >= 0 && rawHour <= 23 ? rawHour : 9;

  return {
    userId: String(doc.userId),
    primaryState,
    additionalStates,
    county: String(doc.county ?? "").trim().slice(0, 80),
    zip,
    includeNationalFederal: Boolean(doc.includeNationalFederal ?? true),
    includeRfpMatches: Boolean(doc.includeRfpMatches ?? false),
    categoryCodes,
    entityTypes,
    applicantTrack,
    grantsOnly: Boolean(doc.grantsOnly),
    govOnly: Boolean(doc.govOnly),
    minAwardUsd:
      typeof doc.minAwardUsd === "number" &&
      Number.isFinite(doc.minAwardUsd) &&
      doc.minAwardUsd >= 0
        ? doc.minAwardUsd
        : null,
    savedFinderPresets: rawPresets.map(serializePreset),
    emailEnabled: Boolean(doc.emailEnabled),
    digestFrequency,
    preferredSendHourLocal,
    notifyNewMatchingGrants: Boolean(doc.notifyNewMatchingGrants ?? true),
    notifyDeadlineDaysBefore,
    notifyPolicyChanges: Boolean(doc.notifyPolicyChanges ?? true),
    notifyRuleUpdates: Boolean(doc.notifyRuleUpdates ?? true),
    lastDigestSentAt: doc.lastDigestSentAt
      ? new Date(String(doc.lastDigestSentAt)).toISOString()
      : null,
    updatedAt: doc.updatedAt
      ? new Date(String(doc.updatedAt)).toISOString()
      : new Date().toISOString(),
  };
}

export async function getOrInitUserPreference(
  user: AuthUserDTO
): Promise<UserPreferenceDTO> {
  await connectToDatabase();

  let doc = await UserPreferenceModel.findOne({ userId: user.id }).lean();
  if (!doc) {
    const rawUnsub = generateSecureToken(24);
    const created = await UserPreferenceModel.create({
      userId: user.id,
      primaryState: user.homeState || "",
      categoryCodes: [],
      emailEnabled: false,
      digestFrequency: "monthly",
      unsubscribeTokenHash: sha256Hex(rawUnsub),
    });
    doc = created.toObject();
  }

  return serializePreference(doc as unknown as Record<string, unknown>);
}

export async function updateUserPreference(
  user: AuthUserDTO,
  input: UpdatePreferenceInput
): Promise<UserPreferenceDTO> {
  await connectToDatabase();
  await getOrInitUserPreference(user);

  const { tier, entitlements } = getUserEntitlementSummary(user);

  const isPausingOrDisabling =
    !input.emailEnabled || input.digestFrequency === "paused";
  let uniqueCategories = Array.from(new Set(input.categoryCodes));

  if (uniqueCategories.length > entitlements.preferenceCategoriesMax) {
    if (isPausingOrDisabling) {
      // Allow downgraded users to turn off or pause alerts cleanly without blocking save
      uniqueCategories = uniqueCategories.slice(
        0,
        entitlements.preferenceCategoriesMax
      );
    } else {
      throw new AuthError(
        `Your ${tier.toUpperCase()} tier supports up to ${entitlements.preferenceCategoriesMax} alert categories (selected ${uniqueCategories.length}). Trim categories or upgrade on /grants/pricing.`,
        403
      );
    }
  }

  const effectiveFrequency =
    !input.emailEnabled && input.digestFrequency !== "paused"
      ? resolveEffectiveDigestFrequency(
          input.digestFrequency,
          entitlements.emailDigestCadence
        )
      : input.digestFrequency;

  if (input.emailEnabled && effectiveFrequency === "paused") {
    throw new AuthError(
      "Choose Monthly, Weekly, Daily, or Real-Time frequency when scheduled digest emails are enabled.",
      400
    );
  }

  const allowedCadences =
    ALLOWED_FREQUENCIES_BY_CADENCE[entitlements.emailDigestCadence];
  if (!allowedCadences.has(effectiveFrequency)) {
    throw new AuthError(
      `"${effectiveFrequency}" alert frequency requires a higher membership tier (your ${tier.toUpperCase()} plan supports: ${Array.from(allowedCadences).join(", ")}).`,
      403
    );
  }

  const uniqueAdditionalStates = Array.from(
    new Set(
      input.additionalStates.filter((st) => st && st !== input.primaryState)
    )
  );
  const uniqueEntities = Array.from(new Set(input.entityTypes));
  const uniqueDeadlines = Array.from(
    new Set(input.notifyDeadlineDaysBefore)
  ).sort((a, b) => b - a);

  const updated = await UserPreferenceModel.findOneAndUpdate(
    { userId: user.id },
    {
      $set: {
        primaryState: input.primaryState,
        additionalStates: uniqueAdditionalStates,
        county: input.county,
        zip: input.zip,
        includeNationalFederal: input.includeNationalFederal,
        includeRfpMatches: input.includeRfpMatches,
        categoryCodes: uniqueCategories,
        entityTypes: uniqueEntities,
        applicantTrack: input.applicantTrack,
        grantsOnly: input.grantsOnly,
        govOnly: input.govOnly,
        minAwardUsd: input.minAwardUsd,
        emailEnabled: effectiveFrequency === "paused" ? false : input.emailEnabled,
        digestFrequency: effectiveFrequency,
        preferredSendHourLocal: input.preferredSendHourLocal,
        notifyNewMatchingGrants: input.notifyNewMatchingGrants,
        notifyDeadlineDaysBefore:
          uniqueDeadlines.length > 0 ? uniqueDeadlines : [14, 3],
        notifyPolicyChanges: input.notifyPolicyChanges,
        notifyRuleUpdates: input.notifyRuleUpdates,
      },
    },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AuthError("Failed to save preference profile.", 500);
  }

  return serializePreference(updated as unknown as Record<string, unknown>);
}

export async function saveFinderPreset(
  user: AuthUserDTO,
  input: CreateFinderPresetInput
): Promise<UserPreferenceDTO> {
  await connectToDatabase();
  const current = await getOrInitUserPreference(user);
  const { tier, entitlements } = getUserEntitlementSummary(user);

  if (
    entitlements.savedPresetsMax !== -1 &&
    current.savedFinderPresets.length >= entitlements.savedPresetsMax
  ) {
    throw new AuthError(
      `Preset limit reached (${current.savedFinderPresets.length}/${entitlements.savedPresetsMax}) on ${tier.toUpperCase()} plan. Remove an old preset or upgrade on /grants/pricing.`,
      403
    );
  }

  const preset = {
    id: randomUUID(),
    name: input.name,
    q: input.q,
    state: input.state,
    goal: input.goal,
    audience: input.audience,
    level: input.level,
    grantsOnly: input.grantsOnly,
    govOnly: input.govOnly,
    createdAt: new Date(),
  };

  const updated = await UserPreferenceModel.findOneAndUpdate(
    { userId: user.id },
    { $push: { savedFinderPresets: preset } },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AuthError("Unable to store preset.", 500);
  }

  return serializePreference(updated as unknown as Record<string, unknown>);
}

export async function deleteFinderPreset(
  userId: string,
  presetId: string
): Promise<UserPreferenceDTO> {
  await connectToDatabase();
  const updated = await UserPreferenceModel.findOneAndUpdate(
    { userId },
    { $pull: { savedFinderPresets: { id: presetId } } },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AuthError("Preference record not found.", 404);
  }

  return serializePreference(updated as unknown as Record<string, unknown>);
}

export async function rotateOrEnsureUnsubscribeToken(
  userId: string
): Promise<string> {
  // Stable HMAC-signed token so earlier emails stay clickable even after newer alerts send
  const sig = hmacIdentifier(`unsub:${userId}`).slice(0, 32);
  return `${userId}.${sig}`;
}

export async function processOneClickUnsubscribe(
  rawToken: string
): Promise<{ unsubscribed: boolean }> {
  if (!rawToken || rawToken.length < 20) {
    throw new AuthError("Invalid unsubscribe link.", 400);
  }
  await connectToDatabase();

  const dotIdx = rawToken.indexOf(".");
  if (dotIdx > 0) {
    const uid = rawToken.slice(0, dotIdx);
    const providedSig = rawToken.slice(dotIdx + 1);
    const expectedSig = hmacIdentifier(`unsub:${uid}`).slice(0, 32);
    const a = Buffer.from(providedSig, "utf8");
    const b = Buffer.from(expectedSig, "utf8");
    if (a.length === b.length && timingSafeEqual(a, b)) {
      await UserPreferenceModel.updateOne(
        { userId: uid },
        { $set: { emailEnabled: false, digestFrequency: "paused" } }
      );
      return { unsubscribed: true };
    }
  }

  const tokenHash = sha256Hex(rawToken);
  const updated = await UserPreferenceModel.findOneAndUpdate(
    { unsubscribeTokenHash: tokenHash },
    { $set: { emailEnabled: false, digestFrequency: "paused" } },
    { returnDocument: "after" }
  ).lean();

  if (!updated) {
    throw new AuthError("Unsubscribe link is invalid or expired.", 400);
  }
  return { unsubscribed: true };
}

export async function updateCalendarFeedSetting(params: {
  user: AuthUserDTO;
  action: "enable_or_rotate" | "disable";
  baseUrl: string;
}): Promise<{ enabled: boolean; feedUrl?: string }> {
  await connectToDatabase();

  if (params.action === "disable") {
    await UserModel.updateOne(
      { _id: params.user.id },
      {
        $set: {
          "calendarFeed.enabled": false,
          "calendarFeed.tokenHash": null,
          "calendarFeed.rotatedAt": new Date(),
        },
      }
    );
    return { enabled: false };
  }

  const { tier, entitlements } = getUserEntitlementSummary(params.user);
  if (entitlements.icsFeedMode !== "live_feed") {
    throw new AuthError(
      `Live .ics calendar feeds require Professional or Premium tier (current: ${tier.toUpperCase()}).`,
      403
    );
  }

  const rawToken = generateSecureToken(32);
  const tokenHash = sha256Hex(rawToken);
  await UserModel.updateOne(
    { _id: params.user.id },
    {
      $set: {
        "calendarFeed.enabled": true,
        "calendarFeed.tokenHash": tokenHash,
        "calendarFeed.rotatedAt": new Date(),
      },
    }
  );

  const feedUrl = `${params.baseUrl.replace(/\/$/, "")}/api/calendar/${encodeURIComponent(rawToken)}`;
  return { enabled: true, feedUrl };
}
