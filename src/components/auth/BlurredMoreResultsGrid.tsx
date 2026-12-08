"use client";

import { useAccessGate } from "@/components/auth/AccessGateContext";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";

interface BlurredMoreResultsGridProps {
  hiddenCount: number;
  resourceLabel?: string;
}

const TEASER_CARDS = [
  {
    badge: "State & Federal Grant",
    title: "Additional Verified Household & Community Aid Program",
    note: "Official income limits, verification documents, and direct application site included.",
  },
  {
    badge: "Direct Assistance",
    title: "Matched Local & State Relief Allocation Program",
    note: "Active portal link, deadline window, and step-by-step intake checklist ready.",
  },
  {
    badge: "Verified Support",
    title: "Extended Cross-Category Support & Fee Waiver Benefit",
    note: "Stackable program guidance, required proof list, and agency office contacts.",
  },
];

export default function BlurredMoreResultsGrid({
  hiddenCount,
  resourceLabel = "matching grants & programs",
}: BlurredMoreResultsGridProps) {
  const { isGuest, openUnlockModal } = useAccessGate();

  if (hiddenCount <= 0) return null;

  return (
    <div className="relative overflow-hidden rounded-3xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
      <div
        aria-hidden="true"
        className="grid select-none grid-cols-1 gap-4 blur-[5px] opacity-60 pointer-events-none md:grid-cols-3"
      >
        {TEASER_CARDS.map((card, idx) => (
          <div
            key={idx}
            className="rounded-2xl border border-[#e4d8c8] bg-[#faf6f0] p-4"
          >
            <span className="inline-block rounded-full bg-[#e8dccb] px-2.5 py-0.5 text-[11px] font-semibold text-[#5c371d]">
              {card.badge}
            </span>
            <p className="mt-2 text-sm font-semibold text-[#241811]">
              {card.title}
            </p>
            <p className="mt-1.5 text-xs text-[#594436]">{card.note}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 flex flex-col items-start justify-between gap-4 rounded-2xl border border-[#e4d2bc] bg-gradient-to-br from-[#2b1d14] to-[#422b1c] p-5 text-[#fbf7f2] sm:flex-row sm:items-center">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6e4b33] bg-[#362418] px-3 py-1 text-[11px] font-semibold text-[#f3cfa4]">
            <ShieldCheckIcon size={12} />
            +{hiddenCount.toLocaleString()} More Locked
          </span>
          <h3 className="mt-2 text-base font-semibold text-[#fbf7f2]">
            {hiddenCount.toLocaleString()} more {resourceLabel} hidden below
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-[#e6d6c3]">
            {isGuest
              ? "Free previews cap results at 5 items. Create your free account to unlock every program and official apply link."
              : "Your current free tier is capped at 5 preview results. Upgrade to browse every match and apply link."}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openUnlockModal({
              headline: `Unlock ${hiddenCount.toLocaleString()} more ${resourceLabel}`,
            })
          }
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#f3cfa4] px-5 py-2.5 text-xs font-semibold text-[#241811] transition-colors hover:bg-[#fbdcb8]"
        >
          <span>{isGuest ? "Sign Up to View All" : "Unlock All Results"}</span>
          <ArrowRightIcon size={14} />
        </button>
      </div>
    </div>
  );
}
