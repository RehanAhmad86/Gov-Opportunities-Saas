import Link from "next/link";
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
  currentPath,
}: GuestPreviewBannerProps) {
  const encodedNext = encodeURIComponent(currentPath);

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-[#b3743c]/50 bg-[#2b1d14] p-5 text-[#fbf7f2] sm:flex-row sm:items-center sm:p-6">
      <div className="min-w-0">
        <div className="inline-flex items-center gap-1.5 rounded-full border border-[#563d2b] bg-[#231710] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
          <ShieldCheckIcon size={12} />
          <span>Guest Preview Cap</span>
        </div>
        <h3 className="mt-2 text-base font-semibold text-[#fbf7f2] sm:text-lg">
          Showing {shownCount} of {totalMatched.toLocaleString("en-US")}{" "}
          {resourceLabel}
        </h3>
        <p className="mt-1 max-w-2xl text-xs leading-relaxed text-[#decbb7] sm:text-sm">
          Create a free FindGovAid account (takes 20 seconds, no payment card
          needed) to unlock all pages of search results, save grants, and set
          alert preferences.
        </p>
      </div>

      <div className="flex shrink-0 flex-wrap items-center gap-2.5">
        <Link
          href={`/register?next=${encodedNext}`}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-full bg-[#b3743c] px-5 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
        >
          <span>Create Free Account</span>
          <ArrowRightIcon size={14} />
        </Link>
        <Link
          href={`/login?next=${encodedNext}`}
          className="inline-flex min-h-[40px] items-center rounded-full border border-[#6e4b31] px-4 py-2 text-xs font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d]"
        >
          Sign In
        </Link>
      </div>
    </div>
  );
}
