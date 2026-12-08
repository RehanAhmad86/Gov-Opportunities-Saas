"use client";

import { useState } from "react";
import { useAccessGate } from "@/components/auth/AccessGateContext";
import BlurredMoreResultsGrid from "@/components/auth/BlurredMoreResultsGrid";
import GuestPreviewBanner from "@/components/auth/GuestPreviewBanner";
import LockedSearchAndFilterBar from "@/components/auth/LockedSearchAndFilterBar";
import UnlockTriggerButton from "@/components/auth/UnlockTriggerButton";
import { BuildingIcon } from "@/components/ui/Icons";
import type { SearchTrialStatusDTO } from "@/lib/auth/search-gate";
import type { PaginationMeta, ServiceProviderDTO } from "@/types/cat01-discovery";

interface GatedCategoryProvidersPreviewProps {
  endpoint: string;
  currentPath: string;
  resourceLabel: string;
  initialItems: ServiceProviderDTO[];
  initialPagination: PaginationMeta;
}

export default function GatedCategoryProvidersPreview({
  endpoint,
  currentPath,
  resourceLabel,
  initialItems,
  initialPagination,
}: GatedCategoryProvidersPreviewProps) {
  const { syncAccessState, openUnlockModal } = useAccessGate();
  const [searchInput, setSearchInput] = useState("");
  const [items, setItems] = useState<ServiceProviderDTO[]>(initialItems);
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
        items?: ServiceProviderDTO[];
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
            "Unlock unlimited local provider lookups and contact links.",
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
        placeholder="Try 1 free search for local offices or providers by city or state..."
        lockedFilterChips={["State", "Office Type", "Direct Contact", "Official Portal"]}
        totalCount={pagination.total}
        shownCount={items.length}
      />

      {loading ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-44 animate-pulse rounded-2xl border border-[#e4d8c8] bg-[#ffffff]"
            />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => (
            <article
              key={p.id}
              className="flex h-full flex-col justify-between rounded-2xl border border-[#e4d8c8] bg-[#ffffff] p-5"
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1 rounded-md bg-[#f3ece2] px-2 py-0.5 text-[11px] font-semibold text-[#5c371d]">
                    <BuildingIcon size={12} />
                    {p.providerType.replace(/_/g, " ")}
                  </span>
                  <span className="rounded-md border border-[#e4d8c8] bg-[#faf6f0] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#3f2d22]">
                    {p.geography.state}
                  </span>
                </div>
                <h3 className="mt-2.5 text-base font-semibold leading-snug text-[#1f140e]">
                  {p.name}
                </h3>
                <p
                  aria-hidden="true"
                  className="mt-2 select-none text-xs text-[#594436] blur-[4px] opacity-70 pointer-events-none"
                >
                  Verified office street address, direct phone line, and official site link.
                </p>
              </div>
              <div className="mt-4 pt-3 border-t border-[#f0e7da]">
                <UnlockTriggerButton
                  label="Unlock Contact & Website"
                  headline={`Unlock local office details for ${p.name}`}
                  compact
                  fullWidth
                />
              </div>
            </article>
          ))}
        </div>
      )}

      {!loading && (
        <>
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
