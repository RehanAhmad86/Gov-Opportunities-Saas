"use client";

import { useAccessGate } from "@/components/auth/AccessGateContext";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";

interface LockedDetailBlurCardProps {
  title: string;
  teaserLabel: string;
  previewRows?: string[];
  headline?: string;
  subline?: string;
  compact?: boolean;
}

const DEFAULT_PLACEHOLDER_ROWS = [
  "Household income must stay within state program limits for your family size",
  "Valid government-issued photo ID, proof of residence, and recent income statement",
  "Official online submission link and step-by-step intake verification instructions",
];

export default function LockedDetailBlurCard({
  title,
  teaserLabel,
  previewRows = DEFAULT_PLACEHOLDER_ROWS,
  headline,
  subline,
  compact = false,
}: LockedDetailBlurCardProps) {
  const { isGuest, openUnlockModal } = useAccessGate();

  return (
    <div
      data-nosnippet=""
      className={`relative overflow-hidden rounded-2xl border border-[#e4d8c8] bg-[#ffffff] ${
        compact ? "p-4" : "p-5"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[#241811]">{title}</h2>
        <span className="inline-flex items-center gap-1 rounded-full border border-[#e7d4ba] bg-[#fbf5ec] px-2.5 py-0.5 text-[11px] font-semibold text-[#8a572a]">
          <ShieldCheckIcon size={11} />
          Locked
        </span>
      </div>

      {/* Visually blurred non-sensitive placeholder lines — zero actual data in DOM */}
      <div
        aria-hidden="true"
        className="mt-3 select-none space-y-2 blur-[5px] opacity-65 pointer-events-none"
      >
        {previewRows.map((row, idx) => (
          <div
            key={idx}
            className="rounded-lg border border-[#efe5d7] bg-[#faf6f0] px-3 py-2 text-xs text-[#3b291e]"
          >
            {row}
          </div>
        ))}
      </div>

      <div className="mt-3 flex flex-col gap-2 rounded-xl border border-[#eadcc8] bg-[#faf5ec] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold text-[#241811]">{teaserLabel}</p>
          <p className="mt-0.5 text-[11px] text-[#6e5a49]">
            {isGuest
              ? "Create a free account to see plans and unlock full checklists & links."
              : "Upgrade your plan to unlock complete rules, documents, and official links."}
          </p>
        </div>
        <button
          type="button"
          onClick={() =>
            openUnlockModal({
              headline:
                headline ||
                `Unlock ${title} & Official Application Details`,
              subline,
            })
          }
          className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full bg-[#241811] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
        >
          <span>{isGuest ? "Sign Up to Unlock" : "Unlock Details"}</span>
          <ArrowRightIcon size={13} />
        </button>
      </div>
    </div>
  );
}
