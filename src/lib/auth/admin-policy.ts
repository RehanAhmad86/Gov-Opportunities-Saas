import type { AuthUserDTO } from "@/types/auth";

export const ADMIN_ALLOWED_EMAIL_DOMAIN = "@grabgrant.com";

/**
 * Checks whether an email address belongs strictly to the @grabgrant.com domain.
 */
export function isGrabGrantDomainEmail(
  email: string | null | undefined
): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  if (!normalized.endsWith(ADMIN_ALLOWED_EMAIL_DOMAIN)) {
    return false;
  }
  const atIdx = normalized.indexOf("@");
  return atIdx > 0 && normalized.slice(atIdx) === ADMIN_ALLOWED_EMAIL_DOMAIN;
}

/**
 * Client-safe UI visibility check for admin navigation items.
 * All privileged enforcement happens server-side in requireAdmin().
 */
export function hasAdminUiAccess(
  user: Pick<AuthUserDTO, "role" | "email"> | null | undefined
): boolean {
  if (!user) return false;
  return user.role === "admin" && isGrabGrantDomainEmail(user.email);
}
