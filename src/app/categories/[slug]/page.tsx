import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import SiteFooter from "@/components/layout/SiteFooter";
import SiteHeader from "@/components/layout/SiteHeader";
import {
  ArrowRightIcon,
  BuildingIcon,
  CheckCircleIcon,
  ChevronLeftIcon,
  LayersIcon,
} from "@/components/ui/Icons";
import {
  CATEGORY_REGISTRY,
  getRegisteredCategoryBySlug,
} from "@/config/categories/category-registry";

export async function generateStaticParams() {
  return CATEGORY_REGISTRY.filter((c) => !c.isLive).map((c) => ({
    slug: c.slug,
  }));
}

export async function generateMetadata(
  props: PageProps<"/categories/[slug]">
): Promise<Metadata> {
  const { slug } = await props.params;
  const cat = getRegisteredCategoryBySlug(slug);
  if (!cat) {
    return { title: "Category Not Found — FindGovAid" };
  }
  return {
    title: `${cat.title} (Category ${cat.code}) — FindGovAid`,
    description: cat.shortDesc,
  };
}

export default async function IsolatedCategoryPreviewPage(
  props: PageProps<"/categories/[slug]">
) {
  const { slug } = await props.params;
  const cat = getRegisteredCategoryBySlug(slug);
  if (!cat) {
    notFound();
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#faf6f0] text-[#1f140e]">
      <SiteHeader />
      <main className="flex-1">
        <section className="border-b border-[#4c3525] bg-gradient-to-br from-[#231710] via-[#2b1d14] to-[#3a2518] px-4 py-10 text-[#fbf7f2] sm:px-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Link
                href="/#categories"
                className="inline-flex items-center gap-1.5 rounded-full border border-[#5c3e2a] bg-[#2f2016] px-3 py-1 text-xs font-medium text-[#decbb7] transition-colors hover:bg-[#3c291d] hover:text-[#fbf7f2]"
              >
                <ChevronLeftIcon size={14} />
                <span>All 17 Categories</span>
              </Link>

              <span className="rounded-full border border-[#d1975e]/40 bg-[#2f2016] px-3 py-1 font-mono text-[11px] font-semibold text-[#e7ba8c]">
                Isolated Module: {cat.moduleId} · Ingestion Queued
              </span>
            </div>

            <div className="mt-5 max-w-3xl">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#5c3e2a] bg-[#332217] px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#e7ba8c]">
                <LayersIcon size={13} />
                <span>Category {cat.code} · Dedicated Isolated Workspace</span>
              </div>
              <h1 className="mt-3 text-3xl font-semibold tracking-tight text-[#fbf7f2] sm:text-4xl">
                {cat.title}
              </h1>
              <p className="mt-2.5 text-sm leading-relaxed text-[#decbb7] sm:text-base">
                {cat.shortDesc}
              </p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 lg:px-8">
          <div className="rounded-2xl border border-[#cbb8a0] bg-[#ffffff] p-5 sm:p-6">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0 max-w-2xl">
                <h2 className="text-lg font-semibold text-[#1f140e]">
                  Dedicated Category {cat.code} Workspace Architecture
                </h2>
                <p className="mt-1.5 text-sm leading-relaxed text-[#594436]">
                  This category runs in complete isolation under{" "}
                  <span className="font-mono font-semibold text-[#5c371d]">
                    primaryCategory: &quot;{cat.code}&quot;
                  </span>{" "}
                  with its own subsections, filters, and data connectors so records
                  never mix across the 17 categories.
                </p>
              </div>
              <Link
                href="/categories/financial-assistance"
                className="inline-flex shrink-0 items-center gap-2 rounded-full bg-[#5c371d] px-4 py-2 text-xs font-semibold text-[#ffffff] transition-colors hover:bg-[#462915]"
              >
                <span>Explore Live Example (Cat. 01)</span>
                <ArrowRightIcon size={14} />
              </Link>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6 lg:col-span-5">
              <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
                Category {cat.code} Subsections ({cat.subsections.length})
              </h2>
              <ul className="mt-4 space-y-2.5">
                {cat.subsections.map((sub) => (
                  <li
                    key={sub}
                    className="flex items-center gap-2.5 rounded-xl border border-[#e4d8c8] bg-[#faf6f0] px-3.5 py-2.5 text-sm font-medium text-[#1f140e]"
                  >
                    <CheckCircleIcon
                      size={15}
                      className="shrink-0 text-[#5c371d]"
                    />
                    <span className="break-words">{sub}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="space-y-4 lg:col-span-7">
              <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
                <div className="flex items-center gap-2">
                  <BuildingIcon size={17} className="text-[#5c371d]" />
                  <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
                    3-Level Government Coverage
                  </h2>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">
                  <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
                    <span className="inline-block rounded bg-[#5c371d] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                      Level 1 · Federal
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-[#1f140e]">
                      {cat.levels.federal}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
                    <span className="inline-block rounded bg-[#764827] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                      Level 2 · State
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-[#1f140e]">
                      {cat.levels.state}
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#e4d8c8] bg-[#faf6f0] p-4">
                    <span className="inline-block rounded bg-[#b3743c] px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider text-[#ffffff]">
                      Level 3 · Local
                    </span>
                    <p className="mt-2 text-sm leading-relaxed text-[#1f140e]">
                      {cat.levels.local}
                    </p>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5 sm:p-6">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-[#764827]">
                  Verified Free Sources Mapped for Category {cat.code}
                </h2>
                <div className="mt-3 flex flex-wrap gap-2">
                  {cat.sources.map((src) => (
                    <span
                      key={src}
                      className="rounded-lg border border-[#cbb8a0] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#3f2d22]"
                    >
                      {src}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
