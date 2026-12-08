"use client";

import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import BlurredMoreResultsGrid from "@/components/auth/BlurredMoreResultsGrid";
import GuestPreviewBanner from "@/components/auth/GuestPreviewBanner";
import LockedSearchAndFilterBar from "@/components/auth/LockedSearchAndFilterBar";
import CrawlablePaginationBar from "@/components/categories/CrawlablePaginationBar";
import OpportunityCard from "@/components/opportunities/OpportunityCard";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import type { OpportunityListItemDTO, PaginationMeta } from "@/types/cat01-discovery";

interface GatedCategoryPreviewBrowserProps {
  endpoint: string;
  currentPath: string;
  resourceLabel: string;
  searchPlaceholder?: string;
  lockedFilterChips?: string[];
  initialItems: OpportunityListItemDTO[];
  initialPagination: PaginationMeta;
  initialQuery?: string;
}

export default function GatedCategoryPreviewBrowser({
  endpoint,
  currentPath,
  resourceLabel,
  searchPlaceholder,
  lockedFilterChips,
  initialItems,
  initialPagination,
  initialQuery = "",
}: GatedCategoryPreviewBrowserProps) {
  const { syncAccessState, openUnlockModal } = useAccessGate();
  const [searchInput, setSearchInput] = useState(initialQuery);
  const [items, setItems] = useState<OpportunityListItemDTO[]>(initialItems);
  const [pagination, setPagination] = useState<PaginationMeta>(initialPagination);
  const [loading, setLoading] = useState(false);

  const runTrialSearch = async () => {
    const trimmed = searchInput.trim();
    if (!trimmed) return;
    setLoading(true);
    try {
      const qs = new URLSearchParams({ q: trimmed, page: "1", limit: "5" });
      const res = await fetch(`${endpoint}?${qs.toString()}`);
      const json = (await res.json()) as {
        ok: boolean;
        code?: string;
        error?: string;
        items?: OpportunityListItemDTO[];
        pagination?: PaginationMeta;
        searchTrial?: SearchTrialStatusDTO;
      };
      if (json.searchTrial) {
        syncAccessState({ searchTrial: json.searchTrial });
      }
      if (res.status === 403 && json.code === "SEARCH_TRIAL_USED") {
        openUnlockModal({
          headline: "Your 1 free trial search has been used",
          subline:
            json.error ||
            "Sign up and unlock a plan to run unlimited searches across all categories.",
        });
        return;
      }
      if (res.ok && json.ok && json.items && json.pagination) {
        setItems(json.items);
        setPagination(json.pagination);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-5">
      <LockedSearchAndFilterBar
        searchInput={searchInput}
        onSearchInputChange={setSearchInput}
        onSubmitSearch={() => {
          void runTrialSearch();
        }}
        loading={loading}
        placeholder={searchPlaceholder}
        lockedFilterChips={lockedFilterChips}
        totalCount={pagination.total}
        shownCount={items.length}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-56 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : items.length === 0 ? (
        <div className="rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-8 text-center">
          <p className="text-base font-semibold text-[#1f140e]">
            No matching {resourceLabel} found in preview
          </p>
          <p className="mt-1 text-sm text-[#594436]">
            Unlock full multi-state filters to explore all matching programs.
          </p>
        </div>
      ) : (
        <div className="grid auto-rows-fr grid-cols-1 gap-4 md:grid-cols-2">
          {items.map((item) => (
            <OpportunityCard key={item.id} item={item} />
          ))}
        </div>
      )}

      {!loading && (
        <>
          <CrawlablePaginationBar
            pagination={pagination}
            basePath={currentPath}
            queryParams={
              searchInput.trim() ? { q: searchInput.trim() } : undefined
            }
          />
          <BlurredMoreResultsGrid
            hiddenCount={Math.max(0, pagination.total - items.length)}
            resourceLabel={resourceLabel}
          />
          <GuestPreviewBanner
            shownCount={items.length}
            totalMatched={pagination.total}
            resourceLabel={resourceLabel}
            currentPath={currentPath}
          />
        </>
      )}
    </div>
  );
}
