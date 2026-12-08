"use client";

import { useAccessGate } from "@/components/auth/AccessGateContext";
import { SearchIcon, ShieldCheckIcon } from "@/components/ui/Icons";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";

interface LockedSearchAndFilterBarProps {
  searchInput: string;
  onSearchInputChange: (val: string) => void;
  onSubmitSearch: () => void;
  loading?: boolean;
  placeholder?: string;
  searchTrial?: SearchTrialStatusDTO;
  lockedFilterChips?: string[];
  totalCount?: number;
  shownCount?: number;
}

const DEFAULT_FILTER_CHIPS = [
  "State / Region",
  "Audience",
  "Grants Only",
  "Official .gov Only",
  "Assistance Type",
  "Gov Level",
];

export default function LockedSearchAndFilterBar({
  searchInput,
  onSearchInputChange,
  onSubmitSearch,
  loading = false,
  placeholder = "Try 1 keyword search (e.g., rent, food, Pell, solar)...",
  searchTrial: propTrial,
  lockedFilterChips = DEFAULT_FILTER_CHIPS,
  totalCount,
  shownCount,
}: LockedSearchAndFilterBarProps) {
  const { isGuest, searchTrial: ctxTrial, openUnlockModal } = useAccessGate();
  const trial = propTrial ?? ctxTrial;
  const exhausted = !trial.isUnlimited && trial.remaining <= 0;

  return (
    <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-4 sm:p-5 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full border border-[#e7d4ba] bg-[#fbf5ec] px-3 py-1 text-[11px] font-semibold text-[#8a572a]">
            <ShieldCheckIcon size={12} />
            {exhausted
              ? "Free Search Used (0 of 1 left)"
              : "1 Free Trial Search Available"}
          </span>
          {typeof totalCount === "number" && typeof shownCount === "number" && (
            <span className="text-xs font-medium text-[#5c4a3d]">
              Showing <strong>{shownCount}</strong> of{" "}
              <strong>{totalCount.toLocaleString()}</strong> programs
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() =>
            openUnlockModal({
              headline: isGuest
                ? "Unlock comprehensive filters & unlimited search"
                : "Upgrade to unlock full filters & unlimited search",
            })
          }
          className="text-xs font-semibold text-[#8a572a] underline underline-offset-2 hover:text-[#241811]"
        >
          {isGuest ? "Create free account to unlock" : "Upgrade for unlimited searches"}
        </button>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (exhausted) {
            openUnlockModal({
              headline: "Your 1 free trial search has been used",
              subline:
                "Unlock unlimited keyword searches and all multi-category filters.",
            });
            return;
          }
          onSubmitSearch();
        }}
        className="flex flex-col gap-2.5 sm:flex-row"
      >
        <div className="relative flex-1">
          <SearchIcon
            size={16}
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8a705b]"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => onSearchInputChange(e.target.value)}
            onFocus={() => {
              if (exhausted) {
                openUnlockModal({
                  headline: "Your 1 free trial search has been used",
                  subline:
                    "Sign up and unlock a plan to run unlimited searches.",
                });
              }
            }}
            readOnly={exhausted}
            placeholder={
              exhausted
                ? "Free trial search used — unlock full search access"
                : placeholder
            }
            className={`w-full rounded-xl border border-[#d8c9b6] py-2.5 pl-10 pr-4 text-sm text-[#1f140e] focus:border-[#764827] focus:outline-none ${
              exhausted ? "cursor-pointer bg-[#f6efe5]" : "bg-[#faf6f0]"
            }`}
          />
        </div>
        <button
          type="submit"
          disabled={loading}
          className="inline-flex min-h-[42px] shrink-0 items-center justify-center rounded-xl bg-[#241811] px-5 py-2.5 text-sm font-semibold text-[#fbf7f2] transition-colors hover:bg-[#3c291d] disabled:opacity-50"
        >
          {exhausted
            ? "Unlock Search"
            : loading
              ? "Searching..."
              : "Run Free Search"}
        </button>
      </form>

      <div className="border-t border-[#efe5d7] pt-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            Comprehensive Search Filters (Paid Members)
          </span>
          {/* <span className="text-[11px] text-[#6e5a49]">
            Click any filter to see plans
          </span> */}
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {lockedFilterChips.map((chip) => (
            <button
              key={chip}
              type="button"
              onClick={() =>
                openUnlockModal({
                  headline: "Unlock comprehensive state & program filters",
                  subline:
                    "Filter all categories by state, household group, grant vs loan, and government level.",
                })
              }
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1.5 text-xs font-medium text-[#6e5a49] transition-colors hover:border-[#b3743c] hover:text-[#241811]"
            >
              <ShieldCheckIcon size={11} className="text-[#8a572a]" />
              <span>{chip}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
