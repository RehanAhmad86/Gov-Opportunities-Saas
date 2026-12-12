export function normalizeEmail(raw: string | undefined | null): string | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim().toLowerCase();
  return trimmed.length > 0 ? trimmed : undefined;
}

/**
 * Normalizes a US/North American or explicit +E.164 phone number cleanly.
 * Returns undefined if blank, or null if non-empty but malformed.
 */
export function normalizePhoneToE164(
  raw: string | undefined | null
): string | null | undefined {
  if (!raw) return undefined;
  const trimmed = raw.trim();
  if (!trimmed) return undefined;

  const hasLeadingPlus = trimmed.startsWith("+");
  const digits = trimmed.replace(/\D/g, "");

  if (hasLeadingPlus) {
    if (digits.length < 10 || digits.length > 15) return null;
    return `+${digits}`;
  }

  // Default 10-digit US/Canada numbers to +1
  if (digits.length === 10) {
    return `+1${digits}`;
  }
  if (digits.length === 11 && digits.startsWith("1")) {
    return `+${digits}`;
  }
  return null;
}

export function parseLoginIdentifier(raw: string): {
  kind: "email" | "phone" | "invalid";
  normalized?: string;
} {
  const trimmed = raw.trim();
  if (!trimmed) return { kind: "invalid" };

  if (trimmed.includes("@")) {
    const email = normalizeEmail(trimmed);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) {
      return { kind: "invalid" };
    }
    return { kind: "email", normalized: email };
  }

  const phone = normalizePhoneToE164(trimmed);
  if (!phone) return { kind: "invalid" };
  return { kind: "phone", normalized: phone };
}

export function maskEmail(email?: string | null): string | null {
  if (!email) return null;
  const [local, domain] = email.split("@");
  if (!local || !domain) return null;
  const visible = local.slice(0, 2);
  return `${visible}${"*".repeat(Math.max(2, local.length - 2))}@${domain}`;
}

export function maskPhone(phone?: string | null): string | null {
  if (!phone) return null;
  if (phone.length < 6) return "****";
  return `${phone.slice(0, 3)}***${phone.slice(-4)}`;
}
