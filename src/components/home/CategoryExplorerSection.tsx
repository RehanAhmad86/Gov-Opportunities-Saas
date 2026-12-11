"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import {
  ArrowRightIcon,
  CategoryIcon,
  LayersIcon,
  SearchIcon,
} from "@/components/ui/Icons";
import {
  AUDIENCE_OPTIONS,
  HOME_CATEGORIES,
  type AudienceId,
} from "@/config/categories/home-categories";

const SHORT_AUDIENCE_LABELS: Record<AudienceId, string> = {
  all: "All Categories",
  individual: "Individuals",
  family: "Families",
  homeowner: "Housing",
  student: "Students",
  business: "Businesses",
  nonprofit: "Nonprofits",
  senior: "Seniors",
  veteran_disability: "Veterans & Disability",
  farmer_rural: "Rural & Farms",
};

export default function CategoryExplorerSection() {
  const [selectedAudience, setSelectedAudience] = useState<AudienceId>("all");

  const visibleCategories = useMemo(() => {
    if (selectedAudience === "all") return HOME_CATEGORIES;
    return HOME_CATEGORIES.filter((cat) =>
      cat.audiences.includes(selectedAudience)
    );
  }, [selectedAudience]);

  return (
    <section
      id="categories"
      aria-labelledby="categories-heading"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mx-auto max-w-7xl">
        {/* Clean Section Header */}
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
              <LayersIcon size={12} className="shrink-0" />
              <span>All Aid &amp; Grant Categories</span>
            </div>
            <h2
              id="categories-heading"
              className="mt-2 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-2xl"
            >
              Browse by Category
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-4 self-start sm:self-auto">
            <Link
              href="/grants/states"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#5c371d] hover:underline sm:text-sm"
            >
              <span>Browse by US State</span>
              <ArrowRightIcon size={14} />
            </Link>
            <Link
              href="/grants/finder"
              className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold text-[#5c371d] hover:underline sm:text-sm"
            >
              <span>Open Aid Matcher</span>
              <ArrowRightIcon size={14} />
            </Link>
          </div>
        </div>

        {/* Single-Row Audience Filter Bar */}
        <div
          role="tablist"
          aria-label="Filter categories by audience"
          className="no-scrollbar mt-4 flex items-center gap-1.5 overflow-x-auto pb-1"
        >
          {AUDIENCE_OPTIONS.map((aud) => {
            const isSelected = selectedAudience === aud.id;
            return (
              <button
                key={aud.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedAudience(aud.id)}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-full border px-3.5 py-1 text-xs font-semibold transition-colors ${
                  isSelected
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                    : "border-[#d8c7b2] bg-[#ffffff] text-[#3f2d22] hover:border-[#b3743c] hover:bg-[#f3ece2]"
                }`}
              >
                {SHORT_AUDIENCE_LABELS[aud.id]}
              </button>
            );
          })}
        </div>

        {/* Static, Aligned Name-Only Category Tile Grid */}
        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {visibleCategories.map((cat) => (
            <Link
              key={cat.code}
              href={`/grants/categories/${cat.slug}`}
              className="group flex min-h-[60px] min-w-0 items-center gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3 transition-colors hover:border-[#b3743c] hover:bg-[#fdfaf5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#f3ece2] text-[#5c371d] transition-colors group-hover:bg-[#5c371d] group-hover:text-[#fbf7f2]">
                <CategoryIcon code={cat.code} size={17} />
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-[#1f140e] group-hover:text-[#5c371d]">
                {cat.title}
              </span>
              <ArrowRightIcon
                size={15}
                className="shrink-0 text-[#764827] transition-transform duration-150 group-hover:translate-x-0.5 group-hover:text-[#5c371d]"
              />
            </Link>
          ))}

          {selectedAudience === "all" && (
            <Link
              href="/grants/finder"
              className="group flex min-h-[60px] min-w-0 items-center gap-3 rounded-2xl border border-[#4c3525] bg-[#231710] px-4 py-3 text-[#fbf7f2] transition-colors hover:bg-[#332217] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7ba8c]"
            >
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-[#b3743c] text-[#ffffff]">
                <SearchIcon size={17} />
              </span>
              <span className="min-w-0 flex-1 text-sm font-semibold leading-snug text-[#fbf7f2]">
                Search All Programs
              </span>
              <ArrowRightIcon
                size={15}
                className="shrink-0 text-[#e7ba8c] transition-transform duration-150 group-hover:translate-x-0.5"
              />
            </Link>
          )}
        </div>
      </div>
    </section>
  );
}
