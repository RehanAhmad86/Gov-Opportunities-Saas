"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import CategoryInspectorPanel from "@/components/home/CategoryInspectorPanel";
import {
  ArrowRightIcon,
  CategoryIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import {
  AUDIENCE_OPTIONS,
  HOME_CATEGORIES,
  type AudienceId,
  type HomeCategoryItem,
} from "@/config/categories/home-categories";

const SHORT_AUDIENCE_LABELS: Record<AudienceId, string> = {
  all: "All Domains",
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

function CategoryMarqueeCard({
  cat,
  isSelected,
  onPreview,
  isClone = false,
}: {
  cat: HomeCategoryItem;
  isSelected: boolean;
  onPreview: (code: string) => void;
  isClone?: boolean;
}) {
  const firstTrack = cat.subsections[0];
  return (
    <Link
      href={`/categories/${cat.slug}`}
      tabIndex={isClone ? -1 : undefined}
      onMouseEnter={() => onPreview(cat.code)}
      onFocus={() => onPreview(cat.code)}
      className={`group flex w-[265px] shrink-0 flex-col rounded-2xl border bg-[#ffffff] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b3743c] hover:shadow-md sm:w-[295px] ${
        isSelected
          ? "border-[#b3743c] ring-2 ring-[#b3743c]/15"
          : "border-[#e4d8c8]"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f3ece2] text-[#5c371d] transition-colors duration-200 group-hover:bg-[#5c371d] group-hover:text-[#fbf7f2]">
            <CategoryIcon code={cat.code} size={16} />
          </span>
          <span className="inline-flex items-center gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[10.5px] font-medium text-[#594436]">
            {cat.subsections.length} tracks
          </span>
        </div>
        <span className="truncate text-[10.5px] font-semibold uppercase tracking-wide text-[#764827]">
          {cat.sources[0]}
        </span>
      </div>

      <h3 className="mt-2.5 line-clamp-1 text-sm font-semibold text-[#1f140e] group-hover:text-[#5c371d] sm:text-base">
        {cat.title}
      </h3>

      <p className="mt-1 line-clamp-2 min-h-[2.25rem] text-xs leading-relaxed text-[#594436]">
        {cat.shortDesc}
      </p>

      <div className="mt-3 flex items-center justify-between gap-2 border-t border-[#f0e7da] pt-2.5">
        <span className="truncate rounded-md bg-[#faf6f0] px-2 py-0.5 text-[10.5px] font-medium text-[#3f2d22]">
          {firstTrack}
        </span>
        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-[#5c371d]">
          <span>Open</span>
          <ArrowRightIcon
            size={13}
            className="transition-transform duration-150 group-hover:translate-x-0.5"
          />
        </span>
      </div>
    </Link>
  );
}

export default function CategoryExplorerSection() {
  const [selectedAudience, setSelectedAudience] = useState<AudienceId>("all");
  const [activeCode, setActiveCode] = useState<string>("01");
  const [viewMode, setViewMode] = useState<"carousel" | "grid">("carousel");

  const visibleCategories = useMemo(() => {
    if (selectedAudience === "all") return HOME_CATEGORIES;
    return HOME_CATEGORIES.filter((cat) =>
      cat.audiences.includes(selectedAudience)
    );
  }, [selectedAudience]);

  const activeCategory = useMemo(() => {
    return (
      visibleCategories.find((c) => c.code === activeCode) ??
      visibleCategories[0] ??
      HOME_CATEGORIES[0]
    );
  }, [visibleCategories, activeCode]);

  const rowOne = useMemo(() => HOME_CATEGORIES.slice(0, 9), []);
  const rowTwo = useMemo(() => HOME_CATEGORIES.slice(9, 17), []);

  const showSlidingShowcase =
    viewMode === "carousel" && selectedAudience === "all";

  const handleAudienceChange = (id: AudienceId) => {
    setSelectedAudience(id);
    const matching =
      id === "all"
        ? HOME_CATEGORIES
        : HOME_CATEGORIES.filter((c) => c.audiences.includes(id));
    if (matching.length > 0 && !matching.some((c) => c.code === activeCode)) {
      setActiveCode(matching[0].code);
    }
  };

  return (
    <section
      id="categories"
      className="scroll-mt-16 border-b border-[#e4d8c8] bg-[#faf6f0] py-8 sm:py-11 lg:py-12"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Clean Aligned Section Header */}
        <div className="flex flex-col justify-between gap-3 md:flex-row md:items-end">
          <div className="min-w-0 max-w-2xl">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#d6c5af] bg-[#f3ece2] px-2.5 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#5c371d]">
              <LayersIcon size={12} className="shrink-0" />
              <span>17 Verified Public Support Domains</span>
            </div>
            <h2 className="mt-2 text-xl font-semibold tracking-tight text-[#1f140e] sm:text-3xl">
              Explore live programs, grants &amp; calculators.
            </h2>
          </div>

          {/* Right View Switcher */}
          <div className="flex shrink-0 items-center gap-2 self-start md:self-auto">
            <div
              role="group"
              aria-label="Category layout mode"
              className="inline-flex rounded-full border border-[#d6c5af] bg-[#ffffff] p-1"
            >
              <button
                type="button"
                onClick={() => {
                  setSelectedAudience("all");
                  setViewMode("carousel");
                }}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  showSlidingShowcase
                    ? "bg-[#231710] text-[#fbf7f2]"
                    : "text-[#594436] hover:text-[#1f140e]"
                }`}
              >
                Auto Slider
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition-colors ${
                  !showSlidingShowcase
                    ? "bg-[#231710] text-[#fbf7f2]"
                    : "text-[#594436] hover:text-[#1f140e]"
                }`}
              >
                All {visibleCategories.length} Grid
              </button>
            </div>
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
                onClick={() => handleAudienceChange(aud.id)}
                className={`min-h-[34px] shrink-0 rounded-full border px-3.5 py-1 text-xs font-semibold transition-all duration-150 ${
                  isSelected
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff] shadow-xs"
                    : "border-[#d8c7b2] bg-[#ffffff] text-[#3f2d22] hover:border-[#b3743c] hover:bg-[#f3ece2]"
                }`}
              >
                {SHORT_AUDIENCE_LABELS[aud.id]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Mode 1: Dual Infinite Circular Sliding Showcase (Default when All Domains selected) */}
      {showSlidingShowcase ? (
        <div className="mt-5 space-y-3">
          <div className="marquee-wrapper relative overflow-hidden">
            {/* Soft Side Fade Edges */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 bg-gradient-to-r from-[#faf6f0] to-transparent sm:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 bg-gradient-to-l from-[#faf6f0] to-transparent sm:block"
            />

            {/* Track 1: Smooth Right-to-Left Circular Loop */}
            <div className="marquee-track-left flex w-max py-1">
              <div className="flex shrink-0 gap-3 pr-3">
                {rowOne.map((cat) => (
                  <CategoryMarqueeCard
                    key={`r1a-${cat.code}`}
                    cat={cat}
                    isSelected={cat.code === activeCategory.code}
                    onPreview={setActiveCode}
                  />
                ))}
              </div>
              <div aria-hidden="true" className="flex shrink-0 gap-3 pr-3">
                {rowOne.map((cat) => (
                  <CategoryMarqueeCard
                    key={`r1b-${cat.code}`}
                    cat={cat}
                    isSelected={cat.code === activeCategory.code}
                    onPreview={setActiveCode}
                    isClone
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="marquee-wrapper relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 left-0 z-10 hidden w-12 bg-gradient-to-r from-[#faf6f0] to-transparent sm:block"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-0 z-10 hidden w-12 bg-gradient-to-l from-[#faf6f0] to-transparent sm:block"
            />

            {/* Track 2: Smooth Left-to-Right Circular Loop */}
            <div className="marquee-track-right flex w-max py-1">
              <div className="flex shrink-0 gap-3 pr-3">
                {rowTwo.map((cat) => (
                  <CategoryMarqueeCard
                    key={`r2a-${cat.code}`}
                    cat={cat}
                    isSelected={cat.code === activeCategory.code}
                    onPreview={setActiveCode}
                  />
                ))}
              </div>
              <div aria-hidden="true" className="flex shrink-0 gap-3 pr-3">
                {rowTwo.map((cat) => (
                  <CategoryMarqueeCard
                    key={`r2b-${cat.code}`}
                    cat={cat}
                    isSelected={cat.code === activeCategory.code}
                    onPreview={setActiveCode}
                    isClone
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="mx-auto max-w-7xl px-4 pt-2 sm:px-6 lg:px-8">
            <CategoryInspectorPanel category={activeCategory} />
          </div>
        </div>
      ) : (
        /* Mode 2: Clean Filtered Grid (When an Audience Pill or Grid View is Active) */
        <div className="mx-auto mt-5 max-w-7xl space-y-5 px-4 sm:px-6 lg:px-8">
          <div className="grid auto-rows-fr grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {visibleCategories.map((cat) => {
              const isSelected = cat.code === activeCategory.code;
              const firstTwo = cat.subsections.slice(0, 2);
              const extra = Math.max(0, cat.subsections.length - 2);

              return (
                <Link
                  key={cat.code}
                  href={`/categories/${cat.slug}`}
                  onMouseEnter={() => setActiveCode(cat.code)}
                  className={`group flex h-full min-w-0 flex-col rounded-2xl border bg-[#ffffff] p-4 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#b3743c] hover:shadow-md ${
                    isSelected ? "border-[#b3743c]" : "border-[#e4d8c8]"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#f3ece2] text-[#5c371d] transition-colors duration-200 group-hover:bg-[#5c371d] group-hover:text-[#fbf7f2]">
                        <CategoryIcon code={cat.code} size={16} />
                      </span>
                      <span className="inline-flex items-center rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[10.5px] font-medium text-[#594436]">
                        {cat.subsections.length} tracks
                      </span>
                    </div>
                    <span className="truncate text-[10.5px] font-semibold text-[#764827]">
                      {cat.sources[0]}
                    </span>
                  </div>

                  <h3 className="mt-2.5 line-clamp-2 text-sm font-semibold text-[#1f140e] group-hover:text-[#5c371d] sm:text-base">
                    {cat.title}
                  </h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-[#594436]">
                    {cat.shortDesc}
                  </p>

                  <div className="mt-3 hidden flex-wrap gap-1 sm:flex">
                    {firstTwo.map((sub) => (
                      <span
                        key={sub}
                        className="max-w-full truncate rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[10.5px] font-medium text-[#3f2d22]"
                      >
                        {sub}
                      </span>
                    ))}
                    {extra > 0 && (
                      <span className="rounded-md bg-[#f3ece2] px-2 py-0.5 text-[10.5px] font-semibold text-[#764827]">
                        +{extra}
                      </span>
                    )}
                  </div>

                  <div className="mt-auto flex items-center justify-between border-t border-[#f0e7da] pt-2.5 text-xs font-semibold text-[#5c371d]">
                    <span>Explore programs</span>
                    <ArrowRightIcon
                      size={14}
                      className="shrink-0 transition-transform duration-150 group-hover:translate-x-0.5"
                    />
                  </div>
                </Link>
              );
            })}
          </div>

          <CategoryInspectorPanel category={activeCategory} />
        </div>
      )}
    </section>
  );
}
