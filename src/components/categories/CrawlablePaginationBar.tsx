"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronLeftIcon, ChevronRightIcon } from "@/components/ui/Icons";
import { scrollToPageTop } from "@/lib/ui/scroll";
import type { PaginationMeta } from "@/types/cat01-discovery";

interface CrawlablePaginationBarProps {
  pagination: PaginationMeta;
  basePath?: string;
  queryParams?: Record<string, string | undefined>;
  onPageSelect?: (page: number) => void;
  ariaLabel?: string;
}

function buildPageNumbers(current: number, total: number): Array<number | "ellipsis"> {
  if (total <= 7) {
    return Array.from({ length: total }, (_, idx) => idx + 1);
  }
  const pages: Array<number | "ellipsis"> = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push("ellipsis");
  for (let p = start; p <= end; p++) pages.push(p);
  if (end < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

export default function CrawlablePaginationBar({
  pagination,
  basePath,
  queryParams,
  onPageSelect,
  ariaLabel = "Pagination",
}: CrawlablePaginationBarProps) {
  const pathname = usePathname();
  const targetPath = basePath || pathname || "/";

  if (pagination.totalPages <= 1) {
    return null;
  }

  const buildHref = (targetPage: number) => {
    const params = new URLSearchParams();
    if (queryParams) {
      for (const [k, v] of Object.entries(queryParams)) {
        if (v && v.trim()) {
          params.set(k, v.trim());
        }
      }
    }
    if (targetPage > 1) {
      params.set("page", String(targetPage));
    } else {
      params.delete("page");
    }
    const qs = params.toString();
    return qs ? `${targetPath}?${qs}` : targetPath;
  };

  const handleNavClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    targetPage: number
  ) => {
    if (!onPageSelect) {
      if (targetPage === pagination.page) {
        scrollToPageTop();
      }
      return;
    }
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) {
      return;
    }
    e.preventDefault();
    onPageSelect(targetPage);
    scrollToPageTop();
  };

  const pageNumbers = buildPageNumbers(pagination.page, pagination.totalPages);

  return (
    <nav
      aria-label={ariaLabel}
      className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#e4d8c8] bg-[#ffffff] px-4 py-3"
    >
      <span className="text-xs font-medium text-[#594436]">
        Page <strong className="text-[#1f140e]">{pagination.page}</strong> of{" "}
        <strong className="text-[#1f140e]">{pagination.totalPages}</strong> (
        {pagination.total.toLocaleString()} total)
      </span>

      <div className="flex flex-wrap items-center gap-1.5">
        {pagination.hasPrevPage ? (
          <Link
            href={buildHref(pagination.page - 1)}
            onClick={(e) => handleNavClick(e, pagination.page - 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:bg-[#faf6f0]"
          >
            <ChevronLeftIcon size={14} />
            <span>Previous</span>
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#9a8675] opacity-60"
          >
            <ChevronLeftIcon size={14} />
            <span>Previous</span>
          </span>
        )}

        {pageNumbers.map((entry, idx) =>
          entry === "ellipsis" ? (
            <span
              key={`ellipsis-${idx}`}
              className="px-1.5 text-xs text-[#7a6352]"
              aria-hidden="true"
            >
              …
            </span>
          ) : entry === pagination.page ? (
            <Link
              key={entry}
              href={buildHref(entry)}
              onClick={(e) => handleNavClick(e, entry)}
              aria-current="page"
              className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-full bg-[#5c371d] px-2.5 text-xs font-semibold text-[#ffffff]"
            >
              {entry}
            </Link>
          ) : (
            <Link
              key={entry}
              href={buildHref(entry)}
              onClick={(e) => handleNavClick(e, entry)}
              className="inline-flex h-9 min-w-[36px] items-center justify-center rounded-full border border-[#e4d8c8] bg-[#ffffff] px-2.5 text-xs font-medium text-[#3f2d22] transition-colors hover:border-[#b3743c] hover:bg-[#faf6f0]"
            >
              {entry}
            </Link>
          )
        )}

        {pagination.hasNextPage ? (
          <Link
            href={buildHref(pagination.page + 1)}
            onClick={(e) => handleNavClick(e, pagination.page + 1)}
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#d4c1aa] bg-[#ffffff] px-3 py-1.5 text-xs font-semibold text-[#3f2d22] transition-colors hover:bg-[#faf6f0]"
          >
            <span>Next</span>
            <ChevronRightIcon size={14} />
          </Link>
        ) : (
          <span
            aria-disabled="true"
            className="inline-flex min-h-[36px] items-center gap-1 rounded-full border border-[#e4d8c8] bg-[#faf6f0] px-3 py-1.5 text-xs font-semibold text-[#9a8675] opacity-60"
          >
            <span>Next</span>
            <ChevronRightIcon size={14} />
          </span>
        )}
      </div>
    </nav>
  );
}
