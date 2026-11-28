import Link from "next/link";
import { ArrowRightIcon, CheckCircleIcon } from "@/components/ui/Icons";
import { LIVE_CATEGORY_CODES } from "@/config/categories/category-registry";
import type { HomeCategoryItem } from "@/config/categories/home-categories";

interface CategoryInspectorPanelProps {
  category: HomeCategoryItem;
}

export default function CategoryInspectorPanel({
  category,
}: CategoryInspectorPanelProps) {
  const isLiveCategory = LIVE_CATEGORY_CODES.has(category.code);

  return (
    <div
      id="category-inspector"
      className="scroll-mt-24 mt-8 overflow-hidden rounded-2xl border border-[#d4c1aa] bg-[#ffffff] shadow-sm"
    >
      <div className="border-b border-[#e4d8c8] bg-[#f3ece2] px-5 py-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex min-w-0 items-center gap-3">
            <span className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-[#5c371d] font-mono text-sm font-bold text-[#ffffff]">
              {category.code}
            </span>
            <div className="min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
                Active Category Breakdown
              </p>
              <h3 className="truncate text-lg font-semibold text-[#1f140e] sm:text-xl">
                {category.title}
              </h3>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {category.sources.map((src) => (
              <span
                key={src}
                className="rounded-md border border-[#cbb8a0] bg-[#ffffff] px-2.5 py-1 text-xs font-semibold text-[#3f2d22]"
              >
                {src}
              </span>
            ))}
            {isLiveCategory ? (
              <Link
                href={`/categories/${category.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-[#5c371d] px-4 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                <span>Open Live Directory</span>
                <ArrowRightIcon size={13} />
              </Link>
            ) : (
              <Link
                href={`/categories/${category.slug}`}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5c371d] bg-[#ffffff] px-3.5 py-1.5 text-xs font-semibold text-[#5c371d] transition-colors hover:bg-[#faf6f0]"
              >
                <span>Open Cat. {category.code} Workspace</span>
                <ArrowRightIcon size={13} />
              </Link>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 p-5 sm:p-6 lg:grid-cols-12">
        <div className="min-w-0 lg:col-span-5">
          <p className="text-xs font-semibold uppercase tracking-wider text-[#764827]">
            Included Subsections ({category.subsections.length})
          </p>
          <p className="mt-1.5 text-sm leading-relaxed text-[#594436]">
            {category.shortDesc}
          </p>
          <ul className="mt-4 flex flex-wrap gap-2">
            {category.subsections.map((sub) => (
              <li
                key={sub}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1.5 text-xs font-medium text-[#1f140e]"
              >
                <CheckCircleIcon
                  size={13}
                  className="shrink-0 text-[#764827]"
                />
                <span className="break-words">{sub}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-3 lg:col-span-7">
          <div className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
            <span className="inline-block rounded bg-[#5c371d] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
              Level 1 · Federal
            </span>
            <p className="mt-2.5 break-words text-sm leading-relaxed text-[#1f140e]">
              {category.levels.federal}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
            <span className="inline-block rounded bg-[#764827] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
              Level 2 · State (50 + DC)
            </span>
            <p className="mt-2.5 break-words text-sm leading-relaxed text-[#1f140e]">
              {category.levels.state}
            </p>
          </div>

          <div className="min-w-0 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
            <span className="inline-block rounded bg-[#b3743c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
              Level 3 · County &amp; City
            </span>
            <p className="mt-2.5 break-words text-sm leading-relaxed text-[#1f140e]">
              {category.levels.local}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
