import { normalizePhoneToE164 } from "@/lib/auth/identifiers";
import { serializeAuthUser } from "@/lib/auth/serialize-user";
import { AuthError } from "@/lib/auth/session";
import { connectToDatabase } from "@/lib/db/mongodb";
import type { UpdateProfileInput } from "@/lib/validation/account-profile-schema";
import { SecurityAuditLogModel } from "@/models/SecurityAuditLog";
import { UserModel } from "@/models/User";
import type { AuthRequestContext } from "@/services/auth/auth.service";
import type { AuthUserDTO } from "@/types/auth";

export async function updateUserProfile(
  userId: string,
  input: UpdateProfileInput,
  ctx: AuthRequestContext
): Promise<AuthUserDTO> {
  await connectToDatabase();

  const existing = await UserModel.findById(userId).lean();
  if (!existing) {
    throw new AuthError("Account not found.", 404);
  }

  const trimmedName = (input.fullName ?? "").trim();
  const emailAlias = existing.email
    ? existing.email.split("@")[0]?.slice(0, 40)
    : "";
  const nextDisplayName =
    trimmedName.split(/\s+/)[0] || trimmedName || emailAlias || "Member";

  const setUpdate: Record<string, unknown> = {
    fullName: trimmedName,
    displayName: nextDisplayName,
    homeState: (input.homeState ?? "").toUpperCase(),
  };

  if (input.timezone?.trim()) {
    setUpdate.timezone = input.timezone.trim();
  }

  const unsetUpdate: Record<string, 1> = {};
  if (input.phone !== undefined) {
    const rawPhone = input.phone.trim();
    if (rawPhone) {
      const normalizedPhone = normalizePhoneToE164(rawPhone);
      if (!normalizedPhone) {
        throw new AuthError(
          "Enter a valid US phone number (10 digits) or +E.164 format.",
          400
        );
      }
      const phoneConflict = await UserModel.findOne({
        _id: { $ne: existing._id },
        phoneE164: normalizedPhone,
      })
        .select("_id")
        .lean();
      if (phoneConflict) {
        throw new AuthError(
          "That phone number is already associated with another account.",
          409
        );
      }
      setUpdate.phoneE164 = normalizedPhone;
      if (existing.phoneE164 !== normalizedPhone) {
        setUpdate.phoneVerifiedAt = null;
      }
    } else if (existing.email) {
      unsetUpdate.phoneE164 = 1;
      setUpdate.phoneVerifiedAt = null;
    } else {
      throw new AuthError(
        "Phone number cannot be removed when no email address is linked.",
        400
      );
    }
  }

  const updateOp: Record<string, unknown> = { $set: setUpdate };
  if (Object.keys(unsetUpdate).length > 0) {
    updateOp.$unset = unsetUpdate;
  }

  const updated = await UserModel.findByIdAndUpdate(existing._id, updateOp, {
    returnDocument: "after",
  }).lean();

  if (!updated) {
    throw new AuthError("Unable to save profile updates.", 500);
  }

  try {
    await SecurityAuditLogModel.create({
      userId: existing._id,
      actorId: existing._id,
      eventType: "PROFILE_UPDATED",
      resourceType: "user",
      resourceId: String(existing._id),
      ipHash: ctx.ipHash,
      userAgentSummary: ctx.userAgentSummary,
    });
  } catch {
    // Non-fatal in long-lived dev HMR sessions if enum cache predates PROFILE_UPDATED
  }

  return serializeAuthUser(updated as unknown as Record<string, unknown>);
}
