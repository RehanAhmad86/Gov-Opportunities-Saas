"use client";

import { useAccessGate } from "@/components/auth/AccessGateContext";
import { ShieldCheckIcon } from "@/components/ui/Icons";

interface UnlockTriggerButtonProps {
  label?: string;
  headline?: string;
  subline?: string;
  compact?: boolean;
  fullWidth?: boolean;
  variant?: "dark" | "outline";
}

export default function UnlockTriggerButton({
  label,
  headline,
  subline,
  compact = false,
  fullWidth = false,
  variant = "outline",
}: UnlockTriggerButtonProps) {
  const { isGuest, openUnlockModal } = useAccessGate();
  const displayLabel =
    label || (isGuest ? "Sign Up to Unlock" : "Unlock Details");

  const baseClass = compact
    ? "inline-flex min-h-[38px] items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors"
    : "inline-flex min-h-[44px] items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-semibold transition-colors";

  const colorClass =
    variant === "dark"
      ? "bg-[#241811] text-[#fbf7f2] hover:bg-[#3c291d]"
      : "border border-[#d4c1aa] bg-[#faf6f0] text-[#5c371d] hover:border-[#b3743c] hover:bg-[#f3ece2]";

  return (
    <button
      type="button"
      onClick={() => openUnlockModal({ headline, subline })}
      className={`${baseClass} ${colorClass} ${fullWidth ? "w-full" : ""}`}
    >
      <ShieldCheckIcon size={compact ? 12 : 15} className="shrink-0" />
      <span>{displayLabel}</span>
    </button>
  );
}
