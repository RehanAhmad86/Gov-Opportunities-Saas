import type { AuthUserDTO } from "@/types/auth";

export function isAuthUserPaid(user: AuthUserDTO | null): boolean {
  if (!user) return false;
  const { tier, status, currentPeriodEnd } = user.planSnapshot;
  if (tier === "free") return false;

  const now = Date.now();
  const periodEndMs = currentPeriodEnd ? new Date(currentPeriodEnd).getTime() : 0;

  if (status === "active" || status === "trialing") {
    return !periodEndMs || periodEndMs > now;
  }

  if (status === "canceled" || status === "past_due") {
    return periodEndMs > now;
  }

  return false;
}

export function appendReturnToQuery(
  path: string,
  returnTo: string | null | undefined
): string {
  if (!returnTo || !returnTo.startsWith("/") || returnTo.startsWith("//")) {
    return path;
  }
  if (path.includes("returnTo=")) return path;
  const sep = path.includes("?") ? "&" : "?";
  return `${path}${sep}returnTo=${encodeURIComponent(returnTo)}`;
}
