"use client";

import { useAccessGate } from "@/components/auth/AccessGateContext";
import { ArrowRightIcon, ShieldCheckIcon } from "@/components/ui/Icons";

interface GuestPreviewBannerProps {
  shownCount: number;
  totalMatched: number;
  resourceLabel: string;
  currentPath: string;
}

export default function GuestPreviewBanner({
  shownCount,
  totalMatched,
  resourceLabel,
}: GuestPreviewBannerProps) {
  const { isGuest, openUnlockModal } = useAccessGate();
  const hiddenCount = Math.max(0, totalMatched - shownCount);

  return (
    <div
      data-nosnippet=""
      className="rounded-3xl border border-[#e4d2bc] bg-gradient-to-br from-[#2b1d14] to-[#422b1c] p-6 text-[#fbf7f2] shadow-sm"
    >
      <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#6e4b33] bg-[#362418] px-3 py-1 text-[11px] font-semibold text-[#f3cfa4]">
            <ShieldCheckIcon size={12} />
            Showing {shownCount} of {totalMatched} {resourceLabel}
          </span>
          <h3 className="mt-3 text-lg font-semibold text-[#fbf7f2]">
            {hiddenCount > 0
              ? `${hiddenCount.toLocaleString()} more verified ${resourceLabel} are waiting`
              : `Unlock full rules, checklists & direct application links`}
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[#e6d6c3]">
            {isGuest
              ? "Free previews only show a 5-item sample with official apply links and eligibility rules hidden. Create a free account to see plans and unlock everything."
              : "Your current free account is limited to 5 preview results per category. Upgrade your plan for unlimited searches, full state filters, and direct portal links."}
          </p>
        </div>

        <button
          type="button"
          onClick={() =>
            openUnlockModal({
              headline: isGuest
                ? `Unlock all ${totalMatched.toLocaleString()} ${resourceLabel}`
                : `Upgrade to browse all ${totalMatched.toLocaleString()} ${resourceLabel}`,
            })
          }
          className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#f3cfa4] px-5 py-3 text-sm font-semibold text-[#241811] transition-colors hover:bg-[#fbdcb8]"
        >
          <span>{isGuest ? "Sign Up to Unlock All" : "Unlock Full Access"}</span>
          <ArrowRightIcon size={15} />
        </button>
      </div>
    </div>
  );
}
