"use client";

import { useMemo, useState } from "react";
import CategoryInspectorPanel from "@/components/home/CategoryInspectorPanel";
import {
  ArrowRightIcon,
  BuildingIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import {
  AUDIENCE_OPTIONS,
  HOME_CATEGORIES,
  type AudienceId,
} from "@/config/categories/home-categories";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";

export default function CategoryExplorerSection() {
  const [selectedAudience, setSelectedAudience] = useState<AudienceId>("all");
  const [activeCode, setActiveCode] = useState<string>("01");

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
      className="scroll-mt-20 border-b border-[#e4d8c8] bg-[#faf6f0] px-4 py-14 sm:px-6 sm:py-16 lg:px-8 lg:py-20"
    >
      <div className="mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
          <div className="min-w-0 max-w-3xl">
            <div className="inline-flex items-center gap-2 rounded-full border border-[#d6c5af] bg-[#f3ece2] px-3 py-1 text-xs font-semibold uppercase tracking-wider text-[#5c371d]">
              <LayersIcon size={14} className="shrink-0" />
              <span>Full Spectrum Coverage</span>
            </div>
            <h2 className="mt-3 text-2xl font-semibold tracking-tight text-[#1f140e] sm:text-4xl">
              We cover everything across every public support track.
            </h2>
            <p className="mt-2 text-base leading-relaxed text-[#594436]">
              Filter by who needs assistance or select any domain below to
              inspect all covered subsections, Federal-to-Local tiers, and
              verified official data sources.
            </p>
          </div>

          <div className="shrink-0 rounded-full border border-[#e4d8c8] bg-[#ffffff] px-4 py-2 text-sm font-medium text-[#3f2d22]">
            Showing{" "}
            <span className="font-bold text-[#764827]">
              {visibleCategories.length}
            </span>{" "}
            matching domains
          </div>
        </div>

        {/* 9-Audience Interactive Filter Pills */}
        <div
          role="tablist"
          aria-label="Filter categories by audience"
          className="mt-7 flex flex-wrap gap-2"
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
                className={`min-h-[40px] rounded-full border px-4 py-2 text-xs font-semibold transition-colors sm:text-sm ${
                  isSelected
                    ? "border-[#5c371d] bg-[#5c371d] text-[#ffffff]"
                    : "border-[#d8c7b2] bg-[#ffffff] text-[#3f2d22] hover:border-[#b3743c] hover:bg-[#f3ece2]"
                }`}
              >
                {aud.label}
              </button>
            );
          })}
        </div>

        {/* Active Category & Subsection Inspector Panel */}
        <CategoryInspectorPanel category={activeCategory} />

        {/* Equal-Height 17-Category Grid */}
        <div className="mt-8 grid auto-rows-fr grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {visibleCategories.map((cat) => {
            const isSelected = cat.code === activeCategory.code;
            const visibleSubs = cat.subsections.slice(0, 2);
            const remainingCount = Math.max(0, cat.subsections.length - 2);

            return (
              <button
                key={cat.code}
                type="button"
                onClick={() => setActiveCode(cat.code)}
                className={`flex h-full min-w-0 flex-col rounded-2xl border p-5 text-left transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#5c371d] ${
                  isSelected
                    ? "border-[#5c371d] bg-[#fdfaf5] ring-2 ring-[#5c371d]/20"
                    : "border-[#e4d8c8] bg-[#ffffff] hover:border-[#b3743c]"
                }`}
              >
                {/* Row 1: Category Number & Level Tag (Zero Absolute Positioning) */}
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-8 min-w-[2.25rem] items-center justify-center rounded-lg px-2 font-mono text-xs font-bold ${
                      isSelected
                        ? "bg-[#5c371d] text-[#ffffff]"
                        : "bg-[#f3ece2] text-[#5c371d]"
                    }`}
                  >
                    {cat.code}
                  </span>
                  <div className="flex items-center gap-1.5">
                    {LIVE_CATEGORY_CODES.has(cat.code) && (
                      <span className="rounded-full border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-emerald-900">
                        Live
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-2.5 py-0.5 text-[11px] font-medium text-[#594436]">
                      <BuildingIcon size={11} className="shrink-0" />
                      <span>{cat.subsections.length} subsections</span>
                    </span>
                  </div>
                </div>

                {/* Row 2: Clamped Title & Short Scope */}
                <h3 className="mt-3.5 line-clamp-2 min-h-[2.75rem] w-full text-base font-semibold leading-snug text-[#1f140e]">
                  {cat.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 w-full text-sm leading-relaxed text-[#594436]">
                  {cat.shortDesc}
                </p>

                {/* Row 3: Compact Subsection Preview Chips (Capped at 2 + Overflow) */}
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {visibleSubs.map((sub) => (
                    <span
                      key={sub}
                      className="max-w-full truncate rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 text-[11px] font-medium text-[#3f2d22]"
                    >
                      {sub}
                    </span>
                  ))}
                  {remainingCount > 0 && (
                    <span className="rounded-md bg-[#f3ece2] px-2 py-0.5 text-[11px] font-semibold text-[#764827]">
                      +{remainingCount} more
                    </span>
                  )}
                </div>

                {/* Row 4: Pinned Footer */}
                <div className="mt-auto flex w-full items-center justify-between border-t border-[#f0e7da] pt-3.5 text-xs font-semibold text-[#5c371d]">
                  <span>
                    {isSelected ? "Inspecting above" : "Inspect subsections"}
                  </span>
                  <ArrowRightIcon size={14} className="shrink-0" />
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
