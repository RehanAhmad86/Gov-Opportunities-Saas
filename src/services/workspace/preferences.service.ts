import { randomUUID } from "node:crypto";
import type { DigestCadence } from "@/config/billing/plan-entitlements";
import { generateSecureToken, sha256Hex } from "@/lib/auth/crypto";
import { getUserEntitlementSummary } from "@/lib/auth/entitlements";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type {
  CreateFinderPresetInput,
  UpdatePreferenceInput,
} from "@/lib/validation/workspace-schemas";
import type { FinderGoalKey } from "@/lib/validation/platform-query-params";
import { UserModel } from "@/models/User";
import {
  UserPreferenceModel,
  type ApplicantTrack,
  type DigestFrequency,
} from "@/models/UserPreference";
import type { AuthUserDTO } from "@/types/auth";
import type { AudienceType, GovLevel } from "@/types/ingestion";
import type { SavedFinderPresetDTO, UserPreferenceDTO } from "@/types/preferences";

const ALLOWED_FREQUENCIES_BY_CADENCE: Record<DigestCadence, Set<DigestFrequency>> = {
  none: new Set(["paused"]),
  monthly: new Set(["monthly", "paused"]),
  weekly: new Set(["weekly", "monthly", "paused"]),
  daily: new Set(["daily", "weekly", "monthly", "paused"]),
  realtime: new Set(["realtime", "daily", "weekly", "monthly", "paused"]),
};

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

export function serializePreference(
  doc: Record<string, unknown>
): UserPreferenceDTO {
  const rawPresets = Array.isArray(doc.savedFinderPresets)
    ? (doc.savedFinderPresets as Array<Record<string, unknown>>)
    : [];

  return {
    userId: String(doc.userId),
    primaryState: String(doc.primaryState ?? ""),
    additionalStates: Array.isArray(doc.additionalStates)
      ? doc.additionalStates.map(String)
      : [],
    county: String(doc.county ?? ""),
    zip: String(doc.zip ?? ""),
    includeNationalFederal: Boolean(doc.includeNationalFederal ?? true),
    categoryCodes: Array.isArray(doc.categoryCodes)
      ? doc.categoryCodes.map(String)
      : [],
    entityTypes: Array.isArray(doc.entityTypes)
      ? (doc.entityTypes.map(String) as AudienceType[])
      : [],
    applicantTrack: (doc.applicantTrack as ApplicantTrack) ?? "",
    grantsOnly: Boolean(doc.grantsOnly),
    govOnly: Boolean(doc.govOnly),
    minAwardUsd:
      typeof doc.minAwardUsd === "number" ? doc.minAwardUsd : null,
    savedFinderPresets: rawPresets.map(serializePreset),
    emailEnabled: Boolean(doc.emailEnabled),
    digestFrequency: (doc.digestFrequency as DigestFrequency) ?? "monthly",
    preferredSendHourLocal: Number(doc.preferredSendHourLocal ?? 9),
    notifyNewMatchingGrants: Boolean(doc.notifyNewMatchingGrants ?? true),
    notifyDeadlineDaysBefore: Array.isArray(doc.notifyDeadlineDaysBefore)
      ? doc.notifyDeadlineDaysBefore.map(Number)
      : [14, 3],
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

  const uniqueCategories = Array.from(new Set(input.categoryCodes));
  if (uniqueCategories.length > entitlements.preferenceCategoriesMax) {
    throw new AuthError(
      `Your ${tier.toUpperCase()} tier supports up to ${entitlements.preferenceCategoriesMax} alert categories (selected ${uniqueCategories.length}). Upgrade on /grants/pricing to follow more categories.`,
      403
    );
  }

  const allowedCadences =
    ALLOWED_FREQUENCIES_BY_CADENCE[entitlements.emailDigestCadence];
  if (!allowedCadences.has(input.digestFrequency)) {
    throw new AuthError(
      `"${input.digestFrequency}" alert frequency requires a higher membership tier (your ${tier.toUpperCase()} plan supports: ${Array.from(allowedCadences).join(", ")}).`,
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
        categoryCodes: uniqueCategories,
        entityTypes: uniqueEntities,
        applicantTrack: input.applicantTrack,
        grantsOnly: input.grantsOnly,
        govOnly: input.govOnly,
        minAwardUsd: input.minAwardUsd,
        emailEnabled: input.emailEnabled,
        digestFrequency: input.digestFrequency,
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
  await connectToDatabase();
  const rawToken = generateSecureToken(24);
  await UserPreferenceModel.updateOne(
    { userId },
    { $set: { unsubscribeTokenHash: sha256Hex(rawToken) } }
  );
  return rawToken;
}

export async function processOneClickUnsubscribe(
  rawToken: string
): Promise<{ unsubscribed: boolean }> {
  if (!rawToken || rawToken.length < 20) {
    throw new AuthError("Invalid unsubscribe link.", 400);
  }
  await connectToDatabase();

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
