import Link from "next/link";
import { ArrowRightIcon, CategoryIcon, CheckCircleIcon } from "@/components/ui/Icons";
import type { HomeCategoryItem } from "@/config/categories/home-categories";

interface CategoryInspectorPanelProps {
  category: HomeCategoryItem;
}

export default function CategoryInspectorPanel({
  category,
}: CategoryInspectorPanelProps) {
  return (
    <div
      id="category-inspector"
      className="anim-fade-up hidden overflow-hidden rounded-2xl border border-[#d6c5af] bg-[#ffffff] shadow-sm md:block"
    >
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#e4d8c8] bg-[#291b12] px-5 py-3.5 text-[#fbf7f2]">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-[#5c3e2a] bg-[#3c291d] text-[#e7ba8c]">
            <CategoryIcon code={category.code} size={20} />
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="inline-flex h-2 w-2 rounded-full bg-emerald-400" />
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                Live Category Spotlight
              </p>
            </div>
            <h3 className="mt-0.5 truncate text-lg font-semibold text-[#fbf7f2]">
              {category.title}
            </h3>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {category.sources.slice(0, 3).map((src) => (
            <span
              key={src}
              className="rounded-full border border-[#563d2b] bg-[#3c291d] px-2.5 py-0.5 text-[11px] font-medium text-[#decbb7]"
            >
              {src}
            </span>
          ))}
          <Link
            href={`/grants/categories/${category.slug}`}
            className="inline-flex items-center gap-1.5 rounded-full bg-[#b3743c] px-4 py-1.5 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#9c612e]"
          >
            <span>Open {category.title}</span>
            <ArrowRightIcon size={13} />
          </Link>
        </div>
      </div>

      {/* Balanced 2-Column Content (Zero Empty Voids) */}
      <div className="grid grid-cols-1 gap-5 p-5 lg:grid-cols-12 lg:items-center">
        <div className="min-w-0 lg:col-span-6">
          <p className="text-sm leading-relaxed text-[#594436]">
            {category.shortDesc}
          </p>

          <p className="mt-3 text-[11px] font-semibold uppercase tracking-wider text-[#764827]">
            Included Program Tracks ({category.subsections.length})
          </p>
          <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
            {category.subsections.map((sub) => (
              <li key={sub}>
                <Link
                  href={`/grants/categories/${category.slug}`}
                  className="flex items-center gap-2 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3 py-2 text-xs font-medium text-[#1f140e] transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
                >
                  <CheckCircleIcon
                    size={13}
                    className="shrink-0 text-[#764827]"
                  />
                  <span className="truncate">{sub}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>

        {/* Stacked Horizontal Government Level Rows */}
        <div className="space-y-2 lg:col-span-6">
          <Link
            href={`/grants/categories/${category.slug}?level=federal`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2.5 transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
          >
            <div className="min-w-0">
              <span className="inline-block rounded bg-[#5c371d] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                Federal
              </span>
              <p className="mt-1 text-xs leading-snug text-[#1f140e]">
                {category.levels.federal}
              </p>
            </div>
            <ArrowRightIcon
              size={13}
              className="mt-1 shrink-0 text-[#764827] transition-transform group-hover:translate-x-0.5"
            />
          </Link>

          <Link
            href={`/grants/categories/${category.slug}?level=state`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2.5 transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
          >
            <div className="min-w-0">
              <span className="inline-block rounded bg-[#764827] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                State (50 + DC)
              </span>
              <p className="mt-1 text-xs leading-snug text-[#1f140e]">
                {category.levels.state}
              </p>
            </div>
            <ArrowRightIcon
              size={13}
              className="mt-1 shrink-0 text-[#764827] transition-transform group-hover:translate-x-0.5"
            />
          </Link>

          <Link
            href={`/grants/categories/${category.slug}?level=county`}
            className="group flex items-start justify-between gap-3 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2.5 transition-colors hover:border-[#b3743c] hover:bg-[#f3ece2]"
          >
            <div className="min-w-0">
              <span className="inline-block rounded bg-[#b3743c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                County &amp; City
              </span>
              <p className="mt-1 text-xs leading-snug text-[#1f140e]">
                {category.levels.local}
              </p>
            </div>
            <ArrowRightIcon
              size={13}
              className="mt-1 shrink-0 text-[#764827] transition-transform group-hover:translate-x-0.5"
            />
          </Link>
        </div>
      </div>
    </div>
  );
}
